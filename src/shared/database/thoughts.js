import { db } from "./core";

export const getDiaries = async () => {
  try {
    // 1. Get Diaries
    const diaries = await db.getAllAsync(
      "SELECT * FROM diaries ORDER BY date DESC, created_at DESC",
    );

    // 2. Get Item Mentions (Legacy)
    const legacyItemMentions = await db.getAllAsync(`
            SELECT dm.diary_id, dm.item_id, i.title as item_title, i.image as item_image, 'item' as type
            FROM diary_mentions dm
            LEFT JOIN items i ON dm.item_id = i.id
        `);

    // 3. Get Linked Items (New System via links table)
    const linkedItemMentions = await db.getAllAsync(`
            SELECT l.source_id as diary_id, l.target_id as item_id, i.title as item_title, i.image as item_image, 'item' as type
            FROM links l
            JOIN items i ON l.target_id = i.id
            WHERE l.source_type = 'diary' AND l.target_type IN ('item', 'item_manual')
        `);

    // 4. Get Linked Thoughts (New System)
    const thoughtMentions = await db.getAllAsync(`
            SELECT l.source_id as diary_id, l.target_id as item_id, t.title as item_title, NULL as item_image, 'thought' as type
            FROM links l
            JOIN thoughts t ON l.target_id = t.id
            WHERE l.source_type = 'diary' AND l.target_type IN ('thought', 'node')
        `);

    const allMentionsRaw = [
      ...legacyItemMentions,
      ...linkedItemMentions,
      ...thoughtMentions,
    ];

    // 5. Attach mentions to diaries (with deduplication)
    const result = diaries.map((diary) => {
      const myMentions = allMentionsRaw.filter((m) => m.diary_id === diary.id);

      // Deduplicate by item_id and type
      const uniqueMentions = [];
      const seen = new Set();
      for (const m of myMentions) {
        const key = `${m.type}:${m.item_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueMentions.push(m);
        }
      }

      return {
        ...diary,
        images: diary.images ? JSON.parse(diary.images) : [],
        mentions: uniqueMentions,
      };
    });

    return result;
  } catch (e) {
    console.error("Error getting diaries:", e);
    return [];
  }
};

export const insertDiary = async (title, content, date, images = []) => {
  const id = Date.now().toString();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "INSERT INTO diaries (id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    id, title, content, date, imagesJson, Date.now(),
  );
  return id;
};

export const updateDiary = async (id, title, content, date, images = []) => {
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "UPDATE diaries SET title = ?, content = ?, date = ?, images = ? WHERE id = ?",
    title, content, date, imagesJson, id,
  );
};

export const deleteDiary = async (id) => {
  await db.runAsync("DELETE FROM diaries WHERE id = ?", [id]);
  await db.runAsync("DELETE FROM diary_mentions WHERE diary_id = ?", [id]);
  // 清理关联的链接
  await db.runAsync("DELETE FROM links WHERE source_id = ? AND source_type = 'diary'", [id]);
};

export const insertThought = async (
  title,
  content,
  date,
  images = [],
  status = "seed",
  type = "thought",
  parentId = null,
  color = null,
) => {
  const id = Date.now().toString();
  const now = Date.now();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    title,
    content,
    date,
    imagesJson,
    status,
    type,
    parentId,
    color,
    now,
    now,
  );
  return id;
};

export const updateThought = async (
  id,
  title,
  content,
  date,
  images = [],
  status = "seed",
  color = null,
) => {
  const now = Date.now();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, status = ?, color = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    date,
    imagesJson,
    status,
    color,
    now,
    id,
  );
};

export const updateThoughtStatus = async (id, status) => {
  const now = Date.now();
  await db.runAsync(
    "UPDATE thoughts SET status = ?, updated_at = ? WHERE id = ?",
    status,
    now,
    id,
  );
};

// 迭代归档：将当前版本的标题+内容存入 thought_logs（通用，支持 thoughts/plans/items/stages）
export const addThoughtLog = async (
  entityId,
  title,
  content,
  date,
  images = [],
) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);
    const imagesJson = JSON.stringify(images);
    const now = Date.now();

    await db.runAsync(
      "INSERT INTO thought_logs (id, thought_id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      entityId,
      title,
      content,
      date,
      imagesJson,
      now,
    );
    return {
      id,
      thought_id: entityId,
      title,
      content,
      date,
      images,
      created_at: now,
    };
  } catch (e) {
    console.error("addThoughtLog failed:", e);
    return null;
  }
};

export const getThoughts = async (parentId = null) => {
  try {
    let query = `SELECT t.*,
      (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = t.id) AS log_count,
      (SELECT COUNT(*) FROM links l WHERE l.target_id = t.id) AS backlink_count
    FROM thoughts t`;
    let params = [];

    if (parentId) {
      query += " WHERE t.parent_id = ?";
      params.push(parentId);

      // 如果父级是册，按 sort_order 排序；否则按时间排序
      const parent = await db.getFirstAsync("SELECT type FROM thoughts WHERE id = ?", parentId);
      if (parent && parent.type === 'book') {
        query += " ORDER BY t.sort_order ASC, t.created_at ASC";
      } else {
        query += " ORDER BY t.updated_at DESC";
      }
    } else {
      // For root, get items with no parent AND piles/books
      query += ' WHERE (t.parent_id IS NULL OR t.parent_id = "")';
      query += " ORDER BY t.updated_at DESC";
    }

    const result = await db.getAllAsync(query, params);
    return result;
  } catch (e) {
    console.error("Error getting thoughts:", e);
    return [];
  }
};

export const createThoughtPile = async (title) => {
  const id = Date.now().toString();
  const now = Date.now();
  await db.runAsync(
    "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    id,
    title,
    "pile",
    now,
    now,
  );
  return id;
};

/**
 * 获取或创建"日记本"堆 —— 用 status='__diary_pile__' 作为永久标识
 * 即使用户改名，也能通过此标识找到
 */
export const getOrCreateDiaryPile = async () => {
  try {
    // 尝试找到已存在的日记本堆
    const existing = await db.getFirstAsync(
      "SELECT id FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__'"
    );
    if (existing) return existing.id;

    // 不存在则创建
    const id = Date.now().toString();
    const now = Date.now();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      "日记本",
      "pile",
      "__diary_pile__",
      now,
      now,
    );
    return id;
  } catch (e) {
    console.error("getOrCreateDiaryPile failed:", e);
    return null;
  }
};

/**
 * 保存日记条目到想法堆 —— 自动关联到"日记本"堆
 * 如果 thoughtId 已存在则更新，否则插入新想法
 */
export const saveDiaryToThoughtsPile = async (diaryItem) => {
  try {
    const pileId = await getOrCreateDiaryPile();
    if (!pileId) throw new Error("无法创建日记本堆");

    const { id, title, content, date, images = [], color } = diaryItem;
    const imagesJson = JSON.stringify(images);
    const now = Date.now();

    if (id) {
      // 查找已存在的想法记录
      const existing = await db.getFirstAsync(
        "SELECT id FROM thoughts WHERE id = ?", id
      );
      if (existing) {
        // 更新已有想法
        await db.runAsync(
          "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, color = ?, parent_id = ?, updated_at = ? WHERE id = ?",
          title, content, date, imagesJson, color || null, pileId, now, id
        );
        return id;
      }
    }

    // 插入新想法，关联到日记本堆
    const newId = id || now.toString();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      newId, title || "无题", content, date, imagesJson,
      "seed", "thought", pileId, color || null, now, now
    );
    return newId;
  } catch (e) {
    console.error("saveDiaryToThoughtsPile failed:", e);
    return null;
  }
};

/**
 * 获取指定日期的日记（从想法堆中查找）
 */
export const getTodayDiaryFromPile = async (dateStr) => {
  try {
    const pile = await db.getFirstAsync(
      "SELECT id FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__'"
    );
    if (!pile) return null;

    const diary = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE parent_id = ? AND date = ? ORDER BY updated_at DESC",
      pile.id, dateStr
    );
    return diary || null;
  } catch (e) {
    console.error("getTodayDiaryFromPile failed:", e);
    return null;
  }
};

export const updateThoughtsParent = async (thoughtIds, parentId) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  // Simple loop is safer for variable length IN clause if needed, but parameter binding works too
  // For simplicity with expo-sqlite new runAsync:
  const placeholders = thoughtIds.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE thoughts SET parent_id = ?, updated_at = ? WHERE id IN (${placeholders})`,
    parentId,
    now,
    ...thoughtIds,
  );
};

export const toggleThoughtPin = async (thoughtIds, isPinned) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  const isPinnedInt = isPinned ? 1 : 0;
  const placeholders = thoughtIds.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE thoughts SET is_pinned = ?, updated_at = ? WHERE id IN (${placeholders})`,
    isPinnedInt,
    now,
    ...thoughtIds,
  );
};

export const getThoughtLogs = async (thoughtId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thought_logs WHERE thought_id = ? ORDER BY date DESC, created_at DESC",
      thoughtId,
    );
    return result.map((log) => ({
      ...log,
      images: log.images ? JSON.parse(log.images) : [],
    }));
  } catch (e) {
    console.error("Error getting thought logs:", e);
    return [];
  }
};

export const deleteThoughtLog = async (logId) => {
  try {
    await db.runAsync("DELETE FROM thought_logs WHERE id = ?", logId);
    return true;
  } catch (e) {
    console.error("Error deleting thought log:", e);
    return false;
  }
};

export const deleteThought = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
    await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);
  });
};

export const getThought = async (id) => {
  try {
    const thought = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE id = ?",
      id,
    );
    return thought;
  } catch (e) {
    console.error("Error getting thought:", e);
    return null;
  }
};

// --- Neural Link System Functions ---

export const migrateThoughtToDiary = async (
  id,
  title,
  content,
  date,
  images = [],
  mentionedItemIds = [],
  mentionsDetails = null,
) => {
  const imagesJson = JSON.stringify(images);
  try {
    await db.withTransactionAsync(async () => {
      // 1. Get Thought Creation Date
      const thought = await db.getFirstAsync(
        "SELECT created_at FROM thoughts WHERE id = ?",
        id,
      );
      const createdAt = thought ? thought.created_at : Date.now();

      // 2. Insert into Diaries (Preserve ID)
      await db.runAsync(
        "INSERT INTO diaries (id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        id,
        title,
        content,
        date,
        imagesJson,
        createdAt,
      );

      // 3. Insert Mentions
      for (const itemId of mentionedItemIds) {
        await db.runAsync(
          "INSERT INTO diary_mentions (diary_id, item_id) VALUES (?, ?)",
          id,
          itemId,
        );
      }

      // 4. Delete from Thoughts
      await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);

      // 5. Update Links (Type Migration & Sync)
      // First, migrate any links where this node was the TARGET
      await db.runAsync(
        "UPDATE links SET target_type = ? WHERE target_id = ?",
        "diary",
        id,
      );

      if (mentionsDetails !== null) {
        // If we have explicit new mentions, use them to RESET source links
        // Delete old source links (from Thought era)
        await db.runAsync("DELETE FROM links WHERE source_id = ?", id);

        // Insert new source links (as Diary)
        for (const m of mentionsDetails) {
          const linkId =
            Date.now().toString() + Math.random().toString(36).substring(2, 6);
          await db.runAsync(
            "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            linkId,
            id,
            "diary",
            m.id,
            m.type || "node",
            Date.now(),
          );
        }
      } else {
        // Fallback: Just migrate existing source links to 'diary' type if no new details provided
        await db.runAsync(
          "UPDATE links SET source_type = ? WHERE source_id = ?",
          "diary",
          id,
        );
      }
    });
    return true;
  } catch (e) {
    console.error("Error migrating thought to diary:", e);
    return false;
  }
};

export const getAllThoughts = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thoughts ORDER BY created_at DESC",
    );
    return result.map((r) => ({
      ...r,
      images: r.images ? JSON.parse(r.images) : [],
    }));
  } catch (e) {
    console.error("getAllThoughts failed:", e);
    return [];
  }
};

export const searchThoughts = async (query) => {
  if (!query || query.trim() === "") {
    return await db.getAllAsync(
      "SELECT * FROM thoughts ORDER BY updated_at DESC LIMIT 50",
    );
  }
  const result = await db.getAllAsync(
    "SELECT * FROM thoughts WHERE title LIKE ? OR content LIKE ? ORDER BY updated_at DESC LIMIT 30",
    `%${query}%`,
    `%${query}%`,
  );
  return result;
};

/**
 * 获取与规划有链接关系的想法（通过 links 表）
 * 返回按 plan 分组的想法列表
 */
export const getThoughtsLinkedToPlans = async () => {
  try {
    const rows = await db.getAllAsync(`
      SELECT t.id, t.title, t.content, t.updated_at,
             p.id AS plan_id, p.title AS plan_title, p.type AS plan_type
      FROM links l
      JOIN thoughts t ON l.source_id = t.id
      JOIN plans p ON l.target_id = p.id
      WHERE l.source_type = 'thought' AND l.target_type = 'plan'
        AND p.status != 'done' AND p.status != 'farewell'
      ORDER BY t.updated_at DESC
      LIMIT 15
    `);
    // Group by plan
    const grouped = {};
    for (const row of rows) {
      if (!grouped[row.plan_id]) {
        grouped[row.plan_id] = {
          planId: row.plan_id,
          planTitle: row.plan_title,
          planType: row.plan_type,
          thoughts: [],
        };
      }
      grouped[row.plan_id].thoughts.push({
        id: row.id,
        title: row.title,
        content: row.content,
        updated_at: row.updated_at,
      });
    }
    return Object.values(grouped);
  } catch (e) {
    console.error("getThoughtsLinkedToPlans failed:", e);
    return [];
  }
};

/**
 * 获取最活跃的非日记想法堆及其最近子想法
 */
export const getMostActivePile = async () => {
  try {
    const pile = await db.getFirstAsync(`
      SELECT pile.id, pile.title,
             COUNT(child.id) AS child_count,
             MAX(child.updated_at) AS latest_update
      FROM thoughts pile
      LEFT JOIN thoughts child ON child.parent_id = pile.id
      WHERE pile.type = 'pile'
        AND (pile.status IS NULL OR pile.status != '__diary_pile__')
      GROUP BY pile.id
      HAVING child_count > 0
      ORDER BY latest_update DESC
      LIMIT 1
    `);
    if (!pile) return null;

    const children = await db.getAllAsync(
      "SELECT id, title, content, updated_at FROM thoughts WHERE parent_id = ? ORDER BY updated_at DESC LIMIT 3",
      pile.id,
    );
    return { ...pile, recentChildren: children };
  } catch (e) {
    console.error("getMostActivePile failed:", e);
    return null;
  }
};

/**
 * 获取所有固定（is_pinned=1）的非日记想法堆及其最近子想法
 */
export const getPinnedPilesWithChildren = async () => {
  try {
    const piles = await db.getAllAsync(`
      SELECT pile.id, pile.title, pile.type, pile.is_pinned,
             COUNT(child.id) AS child_count,
             MAX(child.updated_at) AS latest_update
      FROM thoughts pile
      LEFT JOIN thoughts child ON child.parent_id = pile.id
      WHERE (pile.type = 'pile' OR pile.type = 'book' OR pile.type = 'board')
        AND pile.is_pinned = 1
        AND (pile.status IS NULL OR pile.status != '__diary_pile__')
      GROUP BY pile.id
      ORDER BY latest_update DESC
    `);
    if (!piles || piles.length === 0) return [];

    // 为每个堆加载子想法（包含白板坐标）
    const result = [];
    for (const pile of piles) {
      const children = await db.getAllAsync(
        "SELECT id, title, content, updated_at, board_x, board_y FROM thoughts WHERE parent_id = ? AND type = 'thought' ORDER BY updated_at DESC LIMIT 20",
        pile.id,
      );
      result.push({ ...pile, recentChildren: children });
    }
    return result;
  } catch (e) {
    console.error("getPinnedPilesWithChildren failed:", e);
    return [];
  }
};

/**
 * 获取所有非日记想法堆（用于选择器列表）
 */
export const getAllNonDiaryPiles = async () => {
  try {
    const piles = await db.getAllAsync(`
      SELECT pile.id, pile.title, pile.is_pinned,
             COUNT(child.id) AS child_count
      FROM thoughts pile
      LEFT JOIN thoughts child ON child.parent_id = pile.id
      WHERE (pile.type = 'pile' OR pile.type = 'book' OR pile.type = 'board')
        AND (pile.status IS NULL OR pile.status != '__diary_pile__')
      GROUP BY pile.id
      ORDER BY pile.is_pinned DESC, pile.updated_at DESC
    `);
    return piles || [];
  } catch (e) {
    console.error("getAllNonDiaryPiles failed:", e);
    return [];
  }
};

// ==============================
// 册（Book）功能
// ==============================

/**
 * 将堆升级为册：改 type 为 'book'，为现有子卡片按创建时间分配 sort_order
 */
export const upgradePileToBook = async (pileId) => {
  try {
    await db.withTransactionAsync(async () => {
      // 1. 改类型
      await db.runAsync(
        "UPDATE thoughts SET type = 'book', updated_at = ? WHERE id = ?",
        Date.now(), pileId
      );
      // 2. 为子卡片按创建时间分配 sort_order
      const children = await db.getAllAsync(
        "SELECT id FROM thoughts WHERE parent_id = ? AND type = 'thought' ORDER BY created_at ASC",
        pileId
      );
      for (let i = 0; i < children.length; i++) {
        await db.runAsync(
          "UPDATE thoughts SET sort_order = ? WHERE id = ?",
          (i + 1) * 100, children[i].id
        );
      }
    });
    return true;
  } catch (e) {
    console.error("upgradePileToBook failed:", e);
    return false;
  }
};

/**
 * 将册退化为堆：改 type 为 'pile'，清除 sort_order，删除章节卡
 */
export const downgradeBookToPile = async (bookId) => {
  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE thoughts SET type = 'pile', updated_at = ? WHERE id = ?",
        Date.now(), bookId
      );
      // 清除子卡排序
      await db.runAsync(
        "UPDATE thoughts SET sort_order = NULL, chapter_id = NULL WHERE parent_id = ?",
        bookId
      );
      // 删除章节卡
      await db.runAsync(
        "DELETE FROM thoughts WHERE parent_id = ? AND type = 'chapter'",
        bookId
      );
    });
    return true;
  } catch (e) {
    console.error("downgradeBookToPile failed:", e);
    return false;
  }
};

/**
 * 重排册内卡片顺序：接受有序 ID 数组，重新分配 sort_order
 */
export const reorderBookThoughts = async (bookId, orderedIds) => {
  try {
    await db.withTransactionAsync(async () => {
      for (let i = 0; i < orderedIds.length; i++) {
        await db.runAsync(
          "UPDATE thoughts SET sort_order = ? WHERE id = ? AND parent_id = ?",
          (i + 1) * 100, orderedIds[i], bookId
        );
      }
    });
    return true;
  } catch (e) {
    console.error("reorderBookThoughts failed:", e);
    return false;
  }
};

/**
 * 在册内指定位置插入章节标题
 */
export const addChapterToBook = async (bookId, title, sortOrder) => {
  try {
    const id = 'ch_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, parent_id, sort_order, created_at, updated_at) VALUES (?, ?, 'chapter', ?, ?, ?, ?)",
      id, title, bookId, sortOrder, now, now
    );
    return id;
  } catch (e) {
    console.error("addChapterToBook failed:", e);
    return null;
  }
};

// ==============================
// 白板（Board）功能
// ==============================

/**
 * 确保子卡片都有白板坐标 — 没有坐标的卡片分配网格位置，已有坐标的保留不动
 * 不改变父节点的 type，只补坐标
 */
export const ensureBoardPositions = async (pileId) => {
  try {
    // 只选出没有坐标的子卡片
    const children = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE parent_id = ? AND type = 'thought' AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC",
      pileId
    );
    if (children.length === 0) return true;

    // 找到已有坐标的卡片的最大位置，避免重叠
    const existing = await db.getFirstAsync(
      "SELECT MAX(board_y) as maxY FROM thoughts WHERE parent_id = ? AND type = 'thought' AND board_x IS NOT NULL",
      pileId
    );
    const cols = 3;
    const spacingX = 200;
    const spacingY = 180;
    const startX = 1000;
    const startY = existing?.maxY ? existing.maxY + spacingY : 1000;
    for (let i = 0; i < children.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      await db.runAsync(
        "UPDATE thoughts SET board_x = ?, board_y = ? WHERE id = ?",
        startX + col * spacingX,
        startY + row * spacingY,
        children[i].id
      );
    }
    return true;
  } catch (e) {
    console.error("ensureBoardPositions failed:", e);
    return false;
  }
};

/**
 * 将 board 类型降级为 pile — 仅改 type，保留 board_x/board_y 坐标
 * （向后兼容：旧 board 可退化为 pile 但不再丢失坐标）
 */
export const downgradeBoardToPile = async (boardId) => {
  try {
    await db.runAsync(
      "UPDATE thoughts SET type = 'pile', updated_at = ? WHERE id = ?",
      Date.now(), boardId
    );
    return true;
  } catch (e) {
    console.error("downgradeBoardToPile failed:", e);
    return false;
  }
};

// 向后兼容别名
export const upgradePileToBoard = ensureBoardPositions;

/**
 * 更新卡片在白板上的坐标
 */
export const updateBoardPosition = async (thoughtId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE thoughts SET board_x = ?, board_y = ? WHERE id = ?",
      x, y, thoughtId
    );
    return true;
  } catch (e) {
    console.error("updateBoardPosition failed:", e);
    return false;
  }
};

/**
 * 获取白板内部卡片之间的关联
 * 只返回 source 和 target 都属于同一个 board 的 links
 */
export const getBoardLinks = async (boardId) => {
  try {
    const rows = await db.getAllAsync(
      `SELECT l.source_id, l.target_id, l.label
       FROM links l
       JOIN thoughts t1 ON l.source_id = t1.id AND t1.parent_id = ?
       JOIN thoughts t2 ON l.target_id = t2.id AND t2.parent_id = ?`,
      boardId, boardId
    );
    return rows;
  } catch (e) {
    console.error("getBoardLinks failed:", e);
    return [];
  }
};

/**
 * 获取白板内所有卡片（包含坐标）
 */
export const getBoardChildren = async (boardId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thoughts WHERE parent_id = ? AND type = 'thought' ORDER BY created_at ASC",
      boardId
    );
    return result;
  } catch (e) {
    console.error("getBoardChildren failed:", e);
    return [];
  }
};

// ========== 白板分组 ==========

export const createBoardGroup = async (boardId, title, x, y, width, height) => {
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 4);
    await db.runAsync(
      "INSERT INTO board_groups (id, board_id, title, x, y, width, height, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      id, boardId, title, x, y, width, height, Date.now()
    );
    return id;
  } catch (e) {
    console.error("createBoardGroup failed:", e);
    return null;
  }
};

export const deleteBoardGroup = async (groupId) => {
  try {
    await db.runAsync("UPDATE thoughts SET board_group_id = NULL WHERE board_group_id = ?", groupId);
    await db.runAsync("DELETE FROM board_groups WHERE id = ?", groupId);
    return true;
  } catch (e) {
    console.error("deleteBoardGroup failed:", e);
    return false;
  }
};

export const updateBoardGroupPosition = async (groupId, x, y) => {
  try {
    await db.runAsync("UPDATE board_groups SET x = ?, y = ? WHERE id = ?", x, y, groupId);
    return true;
  } catch (e) {
    console.error("updateBoardGroupPosition failed:", e);
    return false;
  }
};

export const getBoardGroups = async (boardId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM board_groups WHERE board_id = ? ORDER BY created_at ASC",
      boardId
    );
  } catch (e) {
    console.error("getBoardGroups failed:", e);
    return [];
  }
};

export const assignCardsToGroup = async (cardIds, groupId) => {
  try {
    for (const id of cardIds) {
      await db.runAsync("UPDATE thoughts SET board_group_id = ? WHERE id = ?", groupId, id);
    }
    return true;
  } catch (e) {
    console.error("assignCardsToGroup failed:", e);
    return false;
  }
};

/**
 * 将单张卡片从分组中解除关联（拖出分组框时调用）
 */
export const unassignCardFromGroup = async (cardId) => {
  try {
    await db.runAsync("UPDATE thoughts SET board_group_id = NULL WHERE id = ?", cardId);
    return true;
  } catch (e) {
    console.error("unassignCardFromGroup failed:", e);
    return false;
  }
};

// ========== 导入卡片到白板 ==========

export const importCardToBoard = async (cardId, boardId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE thoughts SET parent_id = ?, board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
      boardId, x, y, Date.now(), cardId
    );
    return true;
  } catch (e) {
    console.error("importCardToBoard failed:", e);
    return false;
  }
};

// ========== 白板便签 ==========

export const createBoardNote = async (boardId, text, x, y, color = 'yellow') => {
  try {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 4);
    await db.runAsync(
      "INSERT INTO board_notes (id, board_id, text, x, y, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id, boardId, text, x, y, color, Date.now()
    );
    return id;
  } catch (e) {
    console.error("createBoardNote failed:", e);
    return null;
  }
};

export const getBoardNotes = async (boardId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM board_notes WHERE board_id = ? ORDER BY created_at ASC", boardId
    );
  } catch (e) {
    console.error("getBoardNotes failed:", e);
    return [];
  }
};

export const updateBoardNote = async (noteId, text, x, y) => {
  try {
    if (text === null || text === undefined) {
      // 只更新位置
      await db.runAsync("UPDATE board_notes SET x = ?, y = ? WHERE id = ?", x, y, noteId);
    } else {
      await db.runAsync("UPDATE board_notes SET text = ?, x = ?, y = ? WHERE id = ?", text, x, y, noteId);
    }
    return true;
  } catch (e) {
    console.error("updateBoardNote failed:", e);
    return false;
  }
};

export const deleteBoardNote = async (noteId) => {
  try {
    await db.runAsync("DELETE FROM board_notes WHERE id = ?", noteId);
    return true;
  } catch (e) {
    console.error("deleteBoardNote failed:", e);
    return false;
  }
};

// ==============================
// 长期目标 · 规划白板
// ==============================

/**
 * 只读：获取长期目标已关联的白板（不创建）
 * @returns {{ id: string, title: string, type: 'board' } | null}
 */
export const getGoalBoard = async (goalId) => {
  try {
    const goal = await db.getFirstAsync(
      "SELECT board_id FROM plans WHERE id = ?", goalId
    );
    if (!goal?.board_id) return null;
    const board = await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
      goal.board_id
    );
    return board || null;
  } catch (e) {
    console.error("getGoalBoard failed:", e);
    return null;
  }
};

/**
 * 获取或创建长期目标的专属白板
 * - 如果 plans.board_id 已存在且对应 board 未被删除 → 返回该 board
 * - 否则创建新 board → 写回 plans.board_id → 返回
 * @param {string} goalId - 长期目标 plan ID
 * @param {string} goalTitle - 目标标题（用于给白板命名）
 * @returns {{ id: string, title: string, type: 'board' } | null}
 */
export const getOrCreateGoalBoard = async (goalId, goalTitle) => {
  try {
    // 检查是否已有 board_id
    const goal = await db.getFirstAsync(
      "SELECT board_id FROM plans WHERE id = ?", goalId
    );
    if (goal?.board_id) {
      // 验证 board 存在
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
        goal.board_id
      );
      if (board) return board;
    }

    // 创建新白板
    const boardId = Date.now().toString();
    const now = Date.now();
    const boardTitle = (goalTitle || '规划') + ' · 规划空间';
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId, boardTitle, now, now
    );

    // 关联到目标
    await db.runAsync(
      "UPDATE plans SET board_id = ? WHERE id = ?",
      boardId, goalId
    );

    return { id: boardId, title: boardTitle, type: 'board' };
  } catch (e) {
    console.error("getOrCreateGoalBoard failed:", e);
    return null;
  }
};
