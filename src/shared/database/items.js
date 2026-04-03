import { db } from "./core";
import { generateId } from "@shared/utils/idGen";
import { createManualLink } from "../../engines/graph/linkCrud";

export const insertItem = async (categoryId, item) => {
  const finalCategoryId = item.categoryId !== undefined ? item.categoryId : categoryId;

  // 1. Get Max Order in this category (handle null for uncategorized)
  const maxOrderResult = finalCategoryId
    ? await db.getFirstAsync(
        "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
        finalCategoryId,
      )
    : await db.getFirstAsync(
        "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id IS NULL",
      );
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

  const id = item.id || generateId();
  const isStack = item.isStack ? 1 : 0;

  // Process Biography -> Thoughts + Links
  // Instead of saving as BLOB, we convert to Thoughts
  const bioList = item.biography || [];
  for (const note of bioList) {
    if (note.content) {
      const thoughtId = await insertThought(
        note.title || "实体小记",
        note.content,
        note.date || new Date().toISOString().split("T")[0],
        note.images,
      );
      await createManualLink(thoughtId, "thought", id, "item");
    }
  }
  // Clear biography column to avoid duplication (now they are linked thoughts)
  const bio = "[]";

  await db.runAsync(
    `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    finalCategoryId,
    null,
    item.title,
    item.subtitle || "",
    item.image,
    item.date,
    item.price,
    item.status,
    isStack,
    bio,
    Date.now(),
    item.dustyDate || null,
    nextOrder,
    item.purchaseReason || "",
    item.expectedValue || "",
    JSON.stringify(item.purchaseTags || []),
    JSON.stringify(item.expectedTags || []),
    JSON.stringify(item.customFields || []),
    JSON.stringify(item.basicProperties || []),
  );
};

export const updateItem = async (item) => {
  // ⚠️ 不在此处处理 biography 列表！
  // biography → Thought 的迁移仅在 insertItem 时发生一次。
  // 运行时新增/编辑小记由 goToAddBio / goToEditBio 通过 insertThought+createLink 单独管理。
  // 若在此处再次遍历 biography，则每次 updateItem 都会重复插入 Thought → "1条变4条"。
  const bio = "[]";

  await db.runAsync(
    `UPDATE items SET title = ?, subtitle = ?, image = ?, date = ?, price = ?, status = ?, biography = ?, dusty_date = ?, purchase_reason = ?, expected_value = ?, purchase_tags = ?, expected_tags = ?, custom_fields = ?, basic_properties = ?, category_id = COALESCE(?, category_id), updated_at = ? WHERE id = ?`,
    item.title,
    item.subtitle || "",
    item.image,
    item.date,
    item.price,
    item.status,
    bio,
    item.dustyDate || null,
    item.purchaseReason || "",
    item.expectedValue || "",
    JSON.stringify(item.purchaseTags || []),
    JSON.stringify(item.expectedTags || []),
    JSON.stringify(item.customFields || []),
    JSON.stringify(item.basicProperties || []),
    item.categoryId || null,
    Date.now(),
    item.id,
  );
};




export const deleteItem = async (id) => {
  try {
    const now = Date.now();
    // ★ 不包事务：调用方可能已处于事务内，包装嵌套事务会报 "cannot start a transaction within a transaction"
    await db.runAsync("UPDATE items SET deleted_at = ? WHERE parent_id = ?", now, id);
    await db.runAsync("UPDATE items SET deleted_at = ? WHERE id = ?", now, id);
    return true;
  } catch (e) {
    console.error("deleteItem failed:", e);
    return false;
  }
};

// ★ 批量删除工具：内部统一包装一个事务，避免多次切换 IO
export const deleteItems = async (ids) => {
  if (!ids || ids.length === 0) return true;
  try {
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      for (const id of ids) {
        await db.runAsync("UPDATE items SET deleted_at = ? WHERE parent_id = ?", now, id);
        await db.runAsync("UPDATE items SET deleted_at = ? WHERE id = ?", now, id);
      }
    });
    return true;
  } catch (e) {
    console.error("deleteItems failed:", e);
    return false;
  }
};

export const toggleItemsPin = async (itemIds, isPinned) => {
  if (!itemIds || itemIds.length === 0) return;
  const pinValue = isPinned ? 1 : 0;
  try {
    const placeholders = itemIds.map(() => '?').join(',');
    await db.runAsync(
      `UPDATE items SET is_pinned = ?, updated_at = ? WHERE id IN (${placeholders})`,
      pinValue, Date.now(), ...itemIds
    );
  } catch (e) {
    console.error("toggleItemsPin failed:", e);
  }
};


// 一次性清理：删除无名/空标题的实体（先清 links 避免孤儿记录）
export const cleanupUnnamedItems = async () => {
  try {
    // 先找出需要删除的 ID
    const targets = await db.getAllAsync(
      `SELECT id FROM items WHERE title IS NULL OR title = '' OR title = '无名实体' OR title = '名实体'`
    );
    if (targets.length === 0) return;

    const ids = targets.map(r => r.id);
    const placeholders = ids.map(() => '?').join(',');

    // ① 先删关联 links（避免孤儿记录）
    await db.runAsync(
      `DELETE FROM links WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})`,
      ...ids, ...ids
    );

    // ② 再硬删除实体本身
    await db.runAsync(
      `DELETE FROM items WHERE id IN (${placeholders})`,
      ...ids
    );
  } catch (e) {
    console.error('cleanupUnnamedItems failed:', e);
  }
};

export const searchItems = async (query) => {
  // If query is empty, return recent items (or all)
  // We limit to 50 to avoid performance issues in the popup
  if (!query || query.trim() === "") {
    const result = await db.getAllAsync(
      "SELECT id, title, image FROM items WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 50",
    );
    return result;
  }

  // Simple LIKE search
  const result = await db.getAllAsync(
    "SELECT id, title, image FROM items WHERE title LIKE ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 20",
    `%${query}%`,
  );
  return result;
};

export const getItem = async (id) => {
  try {
    const item = await db.getFirstAsync("SELECT * FROM items WHERE id = ? AND deleted_at IS NULL", id);
    if (item) {
      // 解析自定义字段，如果没有则从旧字段迁移
      let customFields = [];
      if (item.custom_fields) {
        try {
          customFields = JSON.parse(item.custom_fields);
        } catch (e) {
          customFields = [];
        }
      }
      // 向后兼容：如果 customFields 为空但旧字段有数据，自动迁移
      if (
        customFields.length === 0 &&
        (item.purchase_reason ||
          (item.purchase_tags && item.purchase_tags !== "[]"))
      ) {
        customFields = [
          {
            id: "field_migrated_purchase",
            title: "购买动机",
            content: item.purchase_reason || "",
            tags: item.purchase_tags ? JSON.parse(item.purchase_tags) : [],
          },
        ];
      }

      // 解析基础属性 (Basic Properties for Grid UI)
      let basicProperties = [];
      if (item.basic_properties) {
        try {
          basicProperties = JSON.parse(item.basic_properties);
        } catch (e) {
          basicProperties = [];
        }
      }

      return {
        ...item,
        isStack: !!item.is_stack,
        biography: item.biography ? JSON.parse(item.biography) : [],
        statusHistory: [],
        purchaseReason: item.purchase_reason || "",
        expectedValue: item.expected_value || "",
        purchaseTags: item.purchase_tags ? JSON.parse(item.purchase_tags) : [],
        expectedTags: item.expected_tags ? JSON.parse(item.expected_tags) : [],
        customFields: customFields,
        basicProperties: basicProperties,
      };
    }
    return null;
  } catch (e) {
    console.error("Error getting item:", e);
    return null;
  }
};

// --- 自定义字段模板 CRUD ---
export const getFieldTemplates = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM field_templates ORDER BY created_at ASC",
    );
    return result.map((t) => ({
      ...t,
      presetTags: t.preset_tags ? JSON.parse(t.preset_tags) : [],
    }));
  } catch (e) {
    console.error("getFieldTemplates failed:", e);
    return [];
  }
};

export const insertFieldTemplate = async (title, presetTags = []) => {
  const id =
    "tpl_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  await db.runAsync(
    "INSERT INTO field_templates (id, title, preset_tags, created_at) VALUES (?, ?, ?, ?)",
    id,
    title,
    JSON.stringify(presetTags),
    Date.now(),
  );
  return id;
};

export const updateFieldTemplate = async (id, title, presetTags = []) => {
  await db.runAsync(
    "UPDATE field_templates SET title = ?, preset_tags = ? WHERE id = ?",
    title,
    JSON.stringify(presetTags),
    id,
  );
};



// --- 详情模板 CRUD (Detail Templates) ---
// 获取所有详情模板
export const getDetailTemplates = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM detail_templates ORDER BY created_at ASC",
    );
    return result.map((t) => ({
      ...t,
      infoFields: t.info_fields ? JSON.parse(t.info_fields) : [],
      customBlocks: t.custom_blocks ? JSON.parse(t.custom_blocks) : [],
    }));
  } catch (e) {
    console.error("getDetailTemplates failed:", e);
    return [];
  }
};

// 新增详情模板（用户把当前配置存为模板）
export const insertDetailTemplate = async (
  name,
  infoFields = [],
  customBlocks = [],
) => {
  const id =
    "dt_" +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 6);
  await db.runAsync(
    "INSERT INTO detail_templates (id, name, info_fields, custom_blocks, created_at) VALUES (?, ?, ?, ?, ?)",
    id,
    name,
    JSON.stringify(infoFields),
    JSON.stringify(customBlocks),
    Date.now(),
  );
  return id;
};

// 删除详情模板
export const deleteDetailTemplate = async (id) => {
  await db.runAsync("DELETE FROM detail_templates WHERE id = ?", id);
};

export const getStatisticsData = async () => {
  try {
    // 1. Basic Counts — 排除软删除
    const totalItemsResult = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM items WHERE deleted_at IS NULL",
    );
    const totalDiariesResult = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM diaries",
    );

    // 2. Status Distribution — 排除软删除
    const statusResult = await db.getAllAsync(`
            SELECT status, COUNT(*) as count 
            FROM items 
            WHERE status IS NOT NULL AND deleted_at IS NULL
            GROUP BY status
        `);

    // 3. Category Breakdown — 排除软删除
    const categoryResult = await db.getAllAsync(`
            SELECT c.title, COUNT(i.id) as count
            FROM items i
            JOIN categories c ON i.category_id = c.id
            WHERE i.deleted_at IS NULL
            GROUP BY c.title
            ORDER BY count DESC
        `);

    // 4. Top Mentions in Diaries — 排除软删除实体
    const mentionsResult = await db.getAllAsync(`
            SELECT i.title, COUNT(dm.diary_id) as count
            FROM diary_mentions dm
            JOIN items i ON dm.item_id = i.id
            WHERE i.deleted_at IS NULL
            GROUP BY i.title
            ORDER BY count DESC
            LIMIT 5
        `);

    // 5. Total Asset Value — 排除软删除
    const items = await db.getAllAsync(
      "SELECT price FROM items WHERE price IS NOT NULL AND deleted_at IS NULL",
    );
    let totalValue = 0;
    items.forEach((i) => {
      const num = parseFloat(i.price.replace(/[^0-9.]/g, ""));
      if (!isNaN(num)) totalValue += num;
    });

    return {
      totalItems: totalItemsResult?.count || 0,
      totalDiaries: totalDiariesResult?.count || 0,
      totalValue: totalValue,
      statusDistribution: statusResult,
      categoryBreakdown: categoryResult,
      topMentions: mentionsResult,
    };
  } catch (e) {
    console.error("Error getting stats:", e);
    return null;
  }
};

export const getMentionsByItemId = async (itemId) => {
  try {
    const result = await db.getAllAsync(
      `
            SELECT d.id, d.content, d.date, d.images 
            FROM diaries d 
            JOIN diary_mentions dm ON d.id = dm.diary_id 
            WHERE dm.item_id = ? 
            ORDER BY d.date DESC
        `,
      itemId,
    );

    return result.map((diary) => ({
      ...diary,
      images: diary.images ? JSON.parse(diary.images) : [],
      type: "diary_mention", // Tag to distinguish source
    }));
  } catch (e) {
    console.error("Error getting mentions by item:", e);
    return [];
  }
};

export const addItemLog = async (
  itemId,
  actionType,
  relatedId,
  content,
  date,
  images = null,
) => {
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
  await db.runAsync(
    "INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, created_at, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    itemId,
    actionType,
    relatedId,
    content,
    date,
    Date.now(),
    images ? JSON.stringify(images) : null,
  );
};

export const getItemLogs = async (itemId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM item_logs WHERE item_id = ? AND (action_type IS NULL OR action_type NOT IN ('use', 'action_checkin')) ORDER BY date DESC, created_at DESC",
      itemId,
    );
  } catch (e) {
    console.error("Error getItemLogs:", e);
    return [];
  }
};

export const updateItemLog = async (id, content, date) => {
  await db.runAsync(
    "UPDATE item_logs SET content = ?, date = ? WHERE id = ?",
    content,
    date,
    id,
  );
};

export const deleteItemLog = async (id) => {
  await db.runAsync("DELETE FROM item_logs WHERE id = ?", id);
};

// --- 实体迭代 (Entity Iteration) ---
// 告别旧实体，创建继任实体，建立图谱链接
// 参照 iterateAction 模式：old → new 链接用于图谱展示迭代链
export const iterateItem = async (itemId, categoryId, newTitle) => {
  try {
    // 1. 获取原实体
    const original = await db.getFirstAsync(
      "SELECT * FROM items WHERE id = ?",
      itemId,
    );
    if (!original) {
      console.error("[iterateItem] Original item not found:", itemId);
      return null;
    }

    // 2. 标记原实体为告别状态
    const today = new Date().toISOString().split("T")[0];
    await db.runAsync(
      "UPDATE items SET status = ? WHERE id = ?",
      "告别",
      itemId,
    );

    // 3. 获取同分类中的最大排序
    const targetCategory = categoryId || original.category_id;
    const maxOrderResult = await db.getFirstAsync(
      "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
      targetCategory,
    );
    const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

    // 4. 创建继任实体（继承分类和自定义字段模板结构）
    const newId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    const now = Date.now();

    // 继承 customFields 的模板结构（保留标题和标签，清空内容）
    let inheritedFields = [];
    try {
      const originalFields = original.custom_fields ? JSON.parse(original.custom_fields) : [];
      inheritedFields = originalFields.map(f => ({
        ...f,
        id: "field_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        content: "", // 清空内容，只保留结构
      }));
    } catch (e) {
      inheritedFields = [];
    }

    // 新建实体的默认 basicProperties（开始使用日期 = 今天）
    const newBasicProperties = [
      { id: "prop_date_default", label: "开始使用", value: today, type: "date" },
      { id: "prop_price_default", label: "价格", value: "", type: "price" },
    ];

    await db.runAsync(
      `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      newId,
      targetCategory,
      original.parent_id, // 继承组合位置
      newTitle || original.title + " (继任)",
      "", // 副标题留空
      null, // 图片留空
      today,
      "",
      "正在使用",
      0,
      "[]",
      now,
      null,
      nextOrder,
      "",
      "",
      "[]",
      "[]",
      JSON.stringify(inheritedFields),
      JSON.stringify(newBasicProperties),
    );

    // 5. 创建链接：原实体 → 继任实体（用于图谱展示迭代链）
    const linkId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      linkId,
      itemId,
      "item",
      newId,
      "item",
      "system",
      now,
    );

    return newId;
  } catch (e) {
    console.error("[iterateItem] Error:", e);
    return null;
  }
};

// --- Plans System Functions ---

export const getAllItemsRaw = async () => {
  try {
    // Raw fetch without tree structure
    return await db.getAllAsync("SELECT * FROM items WHERE deleted_at IS NULL ORDER BY created_at DESC");
  } catch (e) {
    console.error("getAllItemsRaw failed:", e);
    return [];
  }
};

// --- 实体迭代关联查询 ---
// 获取一个实体的前任和继任（通过 links 表中 item→item 链接）
export const getItemIterationLinks = async (itemId) => {
  try {
    // 继任者：当前实体作为 source，target 是继任
    const successor = await db.getFirstAsync(
      `SELECT i.id, i.title, i.image, i.status
       FROM links l JOIN items i ON l.target_id = i.id
       WHERE l.source_id = ? AND l.source_type = 'item' AND l.target_type = 'item'`,
      itemId,
    );

    // 前任：当前实体作为 target，source 是前任
    const predecessor = await db.getFirstAsync(
      `SELECT i.id, i.title, i.image, i.status
       FROM links l JOIN items i ON l.source_id = i.id
       WHERE l.target_id = ? AND l.source_type = 'item' AND l.target_type = 'item'`,
      itemId,
    );

    return { predecessor: predecessor || null, successor: successor || null };
  } catch (e) {
    console.error("getItemIterationLinks error:", e);
    return { predecessor: null, successor: null };
  }
};






// --- 已沉淀实体 (Sedimented Items) ---
// 返回超过 maxAgeDays 天的未分类实体（即被沉淀隐藏的实体）
export const getSedimentedItems = async (maxAgeDays) => {
  try {
    if (!maxAgeDays || maxAgeDays <= 0) return [];
    const cutoff = Date.now() - maxAgeDays * 86400000;
    return await db.getAllAsync(
      `SELECT i.id, i.title, i.subtitle, i.image, i.status, i.category_id, i.date, i.price, i.created_at
       FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (
         i.category_id IS NULL 
         OR c.id IS NULL 
         OR c.title = '未分类'
       )
         AND i.parent_id IS NULL
         AND (i.status IS NULL OR i.status != '告别')
         AND (i.status IS NULL OR i.status != '待购买')
         AND i.created_at <= ?
       ORDER BY i.created_at DESC`,
      cutoff
    );
  } catch (e) {
    console.error("getSedimentedItems failed:", e);
    return [];
  }
};

// 恢复沉淀实体 — 刷新 created_at 使其重新出现在未分类列表
export const restoreSedimentedItem = async (itemId) => {
  await db.runAsync(
    'UPDATE items SET created_at = ?, board_x = NULL, board_y = NULL WHERE id = ?',
    Date.now(), itemId
  );
};

// --- 月度新增趋势 (Monthly Item Trend, last 12 months) ---
export const getMonthlyItemTrend = async () => {
  try {
    const rows = await db.getAllAsync(`
      SELECT
        strftime('%Y-%m', datetime(created_at / 1000, 'unixepoch')) as month,
        COUNT(*) as count
      FROM items
      WHERE created_at > ?
      GROUP BY month
      ORDER BY month ASC`,
      Date.now() - 365 * 24 * 60 * 60 * 1000,
    );
    // Fill missing months with 0
    const result = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const found = rows.find(r => r.month === key);
      result.push({ month: key, label: `${d.getMonth() + 1}月`, count: found?.count || 0 });
    }
    return result;
  } catch (e) {
    console.error("getMonthlyItemTrend failed:", e);
    return [];
  }
};

// --- 分类消费分析 (Spending by Category) ---
export const getSpendingByCategory = async () => {
  try {
    const items = await db.getAllAsync(`
      SELECT c.title as category, i.price
      FROM items i
      JOIN categories c ON i.category_id = c.id
      WHERE i.price IS NOT NULL AND i.price != ''`
    );
    const map = {};
    let total = 0;
    items.forEach(item => {
      const num = parseFloat(item.price.replace(/[^0-9.]/g, ''));
      if (!isNaN(num) && num > 0) {
        map[item.category] = (map[item.category] || 0) + num;
        total += num;
      }
    });
    const result = Object.entries(map)
      .map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);
    return { categories: result, total: Math.round(total * 100) / 100 };
  } catch (e) {
    console.error("getSpendingByCategory failed:", e);
    return { categories: [], total: 0 };
  }
};

/**
 * 批量获取实体最新小记
 * 通过 links 表 (target_type='item' AND link_origin='manual') 关联到 thoughts 表，
 * 每个实体取最新一条小记的内容和日期。
 * @param {string[]} itemIds - 实体 ID 列表
 * @returns {Object} { [itemId]: { content, created_at } }
 */
export const getLatestItemNotes = async (itemIds) => {
  if (!itemIds || itemIds.length === 0) return {};
  try {
    const placeholders = itemIds.map(() => '?').join(',');
    const rows = await db.getAllAsync(
      `SELECT l.target_id as item_id, t.title, t.content, t.created_at
       FROM links l
       JOIN thoughts t ON l.source_id = t.id
       WHERE l.target_type = 'item' AND l.link_origin = 'manual'
         AND l.target_id IN (${placeholders})
         AND t.deleted_at IS NULL
         AND t.content IS NOT NULL
         AND TRIM(t.content) != ''
       ORDER BY t.created_at DESC`,
      ...itemIds,
    );
    // 按 item_id 分组，取最新一条（SQL 已按 created_at DESC，第一条即最新）
    const map = {};
    for (const row of rows) {
      if (!map[row.item_id]) {
        map[row.item_id] = { title: row.title, content: row.content, created_at: row.created_at };
      }
    }
    return map;
  } catch (e) {
    console.error('getLatestItemNotes failed:', e);
    return {};
  }
};

