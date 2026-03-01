import { db } from "./core";

export const insertItem = async (categoryId, item) => {
  // 1. Get Max Order in this category
  const maxOrderResult = await db.getFirstAsync(
    "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
    categoryId,
  );
  const nextOrder = (maxOrderResult?.maxOrder || 0) + 1;

  const id = item.id || Date.now().toString();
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
      await createLink(thoughtId, "thought", id, "item");
    }
  }
  // Clear biography column to avoid duplication (now they are linked thoughts)
  const bio = "[]";

  await db.runAsync(
    `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    categoryId,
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
  // Process Biography -> Thoughts + Links (Migration for Legacy/Draft)
  const bioList = item.biography || [];
  for (const note of bioList) {
    // Simple check to avoid duplicating if logic changes,
    // but typically 'biography' prop is only populated from the column or draft.
    // If it's already a thought, it wouldn't be in this list (it would be in mentions).
    if (note.content) {
      const thoughtId = await insertThought(
        note.title || "实体小记",
        note.content,
        note.date || new Date().toISOString().split("T")[0],
        note.images,
      );
      await createLink(thoughtId, "thought", item.id, "item");
    }
  }
  const bio = "[]";

  await db.runAsync(
    `UPDATE items SET title = ?, subtitle = ?, image = ?, date = ?, price = ?, status = ?, biography = ?, dusty_date = ?, purchase_reason = ?, expected_value = ?, purchase_tags = ?, expected_tags = ?, custom_fields = ?, basic_properties = ? WHERE id = ?`,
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
    item.id,
  );
};

export const deleteItem = async (id) => {
  await db.runAsync("DELETE FROM items WHERE id = ?", id);
  // Cascade delete for stack children
  await db.runAsync("DELETE FROM items WHERE parent_id = ?", id);
};

export const searchItems = async (query) => {
  // If query is empty, return recent items (or all)
  // We limit to 50 to avoid performance issues in the popup
  if (!query || query.trim() === "") {
    const result = await db.getAllAsync(
      "SELECT id, title, image FROM items ORDER BY created_at DESC LIMIT 50",
    );
    return result;
  }

  // Simple LIKE search
  const result = await db.getAllAsync(
    "SELECT id, title, image FROM items WHERE title LIKE ? ORDER BY created_at DESC LIMIT 20",
    `%${query}%`,
  );
  return result;
};

export const getItem = async (id) => {
  try {
    const item = await db.getFirstAsync("SELECT * FROM items WHERE id = ?", id);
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

export const deleteFieldTemplate = async (id) => {
  await db.runAsync("DELETE FROM field_templates WHERE id = ?", id);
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
    // 1. Basic Counts
    const totalItemsResult = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM items",
    );
    const totalDiariesResult = await db.getFirstAsync(
      "SELECT COUNT(*) as count FROM diaries",
    );

    // 2. Status Distribution
    const statusResult = await db.getAllAsync(`
            SELECT status, COUNT(*) as count 
            FROM items 
            WHERE status IS NOT NULL 
            GROUP BY status
        `);

    // 3. Category Breakdown (Root Categories)
    // We link items to root categories. If item has category_id, we need to find its root.
    // For simplicity, we just count by direct category assignment for now,
    // effectively counting items in sub-categories under their sub-category name
    // OR we can try to join. Let's stick to direct category_id grouping first for speed.
    const categoryResult = await db.getAllAsync(`
            SELECT c.title, COUNT(i.id) as count
            FROM items i
            JOIN categories c ON i.category_id = c.id
            GROUP BY c.title
            ORDER BY count DESC
        `);

    // 4. Top Mentions in Diaries
    const mentionsResult = await db.getAllAsync(`
            SELECT i.title, COUNT(dm.diary_id) as count
            FROM diary_mentions dm
            JOIN items i ON dm.item_id = i.id
            GROUP BY i.title
            ORDER BY count DESC
            LIMIT 5
        `);

    // 5. Total Asset Value (Sum of numeric price)
    // Price is stored as text "123", "¥123", "$123". We try to strip non-numeric.
    const items = await db.getAllAsync(
      "SELECT price FROM items WHERE price IS NOT NULL",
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
) => {
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
  await db.runAsync(
    "INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id,
    itemId,
    actionType,
    relatedId,
    content,
    date,
    Date.now(),
  );
};

export const getItemLogs = async (itemId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM item_logs WHERE item_id = ? ORDER BY date DESC, created_at DESC",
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

// --- Plans System Functions ---

export const getAllItemsRaw = async () => {
  try {
    // Raw fetch without tree structure
    return await db.getAllAsync("SELECT * FROM items ORDER BY created_at DESC");
  } catch (e) {
    console.error("getAllItemsRaw failed:", e);
    return [];
  }
};
