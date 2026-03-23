import { db } from "./core";
import { generateId } from "@shared/utils/idGen";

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




export const deleteDiary = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM diaries WHERE id = ?", [id]);
    await db.runAsync("DELETE FROM diary_mentions WHERE diary_id = ?", [id]);
    // 清理关联的链接
    await db.runAsync("DELETE FROM links WHERE source_id = ? AND source_type = 'diary'", [id]);
  });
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
  const id = generateId();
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



export const createThoughtPile = async (title) => {
  const id = generateId();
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
 * 一步创建册（type='book'）— 带名称 + 封面图
 */
export const createThoughtBook = async (title, coverUri = null) => {
  const id = generateId();
  const now = Date.now();
  const images = coverUri ? JSON.stringify([coverUri]) : '[]';
  await db.runAsync(
    "INSERT INTO thoughts (id, title, type, images, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    id, title, "book", images, now, now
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
    const id = generateId();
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
  try {
    await db.withTransactionAsync(async () => {
      // 若是白板类型，清理白板子数据（分组、便签）
      await db.runAsync("DELETE FROM board_groups WHERE board_id = ?", id);
      await db.runAsync("DELETE FROM board_notes WHERE board_id = ?", id);
      // 递归删除子想法（堆/册/白板的子项）及其关联数据
      const children = await db.getAllAsync("SELECT id FROM thoughts WHERE parent_id = ?", id);
      for (const child of children) {
        await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", child.id);
        await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", child.id);
        await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", child.id, child.id);
        await db.runAsync("DELETE FROM nodes WHERE id = ?", child.id);
      }
      await db.runAsync("DELETE FROM thoughts WHERE parent_id = ?", id);
      // 清理自身关联数据
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);
      await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", id);
      await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", id, id);
      await db.runAsync("DELETE FROM nodes WHERE id = ?", id);
      // 最后删除自身
      await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
    });
    return true;
  } catch (e) {
    console.error("deleteThought failed:", e);
    return false;
  }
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
      WHERE l.source_type = 'thought' AND l.target_type IN ('goal','project','habit')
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
      WHERE (pile.type = 'pile' OR pile.type = 'book')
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

/**
 * 生命纹理 — 获取过去 N 天每天的想法数 + 日记数
 * 用于 TimeRiver 上的小光点标记
 * 返回: [{ date, thoughts, diaries }]
 */
export const getLifeTextureDailyData = async (startDate, endDate) => {
  try {
    // 想法：按 date 字段分组计数（排除日记堆子项）
    const thoughtRows = await db.getAllAsync(`
      SELECT date, COUNT(*) as cnt
      FROM thoughts
      WHERE date >= ? AND date <= ?
        AND type = 'thought'
        AND (status IS NULL OR status != '__diary_pile__')
        AND parent_id NOT IN (
          SELECT id FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__'
        )
      GROUP BY date
    `, startDate, endDate);

    // 日记：来自 diaries 表 + thoughts 表中的日记堆子项
    const diaryRows = await db.getAllAsync(`
      SELECT date, COUNT(*) as cnt FROM (
        SELECT date FROM diaries WHERE date >= ? AND date <= ?
        UNION ALL
        SELECT t.date FROM thoughts t
        JOIN thoughts pile ON t.parent_id = pile.id
        WHERE pile.type = 'pile' AND pile.status = '__diary_pile__'
          AND t.date >= ? AND t.date <= ?
      ) GROUP BY date
    `, startDate, endDate, startDate, endDate);

    // 合并为 map
    const map = {};
    thoughtRows.forEach(r => { map[r.date] = { ...(map[r.date] || {}), thoughts: r.cnt }; });
    diaryRows.forEach(r => { map[r.date] = { ...(map[r.date] || {}), diaries: r.cnt }; });

    return Object.entries(map).map(([date, v]) => ({
      date,
      thoughts: v.thoughts || 0,
      diaries: v.diaries || 0,
    }));
  } catch (e) {
    console.error('getLifeTextureDailyData failed:', e);
    return [];
  }
};

/**
 * 获取指定日期的想法和日记内容（用于悬浮预览卡片）
 * 返回: { thoughts: [...], diaries: [...] }
 */
export const getThoughtsAndDiariesByDate = async (dateStr) => {
  try {
    // 想法（排除日记堆子项）
    const thoughts = await db.getAllAsync(`
      SELECT id, title, content, date, images, color, created_at
      FROM thoughts
      WHERE date = ?
        AND type = 'thought'
        AND (status IS NULL OR status != '__diary_pile__')
        AND (parent_id IS NULL OR parent_id NOT IN (
          SELECT id FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__'
        ))
      ORDER BY created_at DESC
      LIMIT 5
    `, dateStr);

    // 日记（diaries 表 + 日记堆子项）
    const diaries = await db.getAllAsync(`
      SELECT id, title, content, date, images, 'diary_table' as source FROM diaries
      WHERE date = ?
      UNION ALL
      SELECT t.id, t.title, t.content, t.date, t.images, 'diary_pile' as source FROM thoughts t
      JOIN thoughts pile ON t.parent_id = pile.id
      WHERE pile.type = 'pile' AND pile.status = '__diary_pile__'
        AND t.date = ?
      ORDER BY date DESC
      LIMIT 5
    `, dateStr, dateStr);

    return {
      thoughts: thoughts.map(t => ({ ...t, images: t.images ? JSON.parse(t.images) : [] })),
      diaries: diaries.map(d => ({ ...d, images: d.images ? JSON.parse(d.images) : [] })),
    };
  } catch (e) {
    console.error('getThoughtsAndDiariesByDate failed:', e);
    return { thoughts: [], diaries: [] };
  }
};

/**
 * 获取指定日期所有行动关联的想法（用于行动行内联显示）
 * 返回: Map<actionId, thought[]>
 */
export const getActionLinkedThoughts = async (dateStr) => {
  try {
    const rows = await db.getAllAsync(`
      SELECT t.id, t.title, t.content, t.date, t.color, t.created_at,
             l.source_id as action_id
      FROM links l
      JOIN thoughts t ON l.target_id = t.id
      WHERE l.source_type = 'habit'
        AND l.target_type = 'thought'
        AND t.date = ?
      ORDER BY t.created_at ASC
    `, dateStr);

    const map = {};
    rows.forEach(r => {
      if (!map[r.action_id]) map[r.action_id] = [];
      map[r.action_id].push({
        id: r.id,
        title: r.title,
        content: r.content,
        date: r.date,
        color: r.color,
        created_at: r.created_at,
      });
    });
    return map;
  } catch (e) {
    console.error('getActionLinkedThoughts failed:', e);
    return {};
  }
};

/**
 * 创建行动关联的想法（事务：插入想法 + 创建链接）
 * 返回: 新创建的想法对象 { id, title, content, date, ... }
 */
export const createActionThought = async (actionId, dateStr) => {
  try {
    const thoughtId = generateId();
    const now = Date.now();
    const linkId = 'lnk_' + now.toString(36) + Math.random().toString(36).substring(2, 6);

    await db.withTransactionAsync(async () => {
      // 创建想法
      await db.runAsync(
        `INSERT INTO thoughts (id, title, content, date, status, type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        thoughtId, '', '', dateStr, 'seed', 'thought', now, now
      );

      // 创建链接: habit → thought
      await db.runAsync(
        `INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        linkId, actionId, 'habit', thoughtId, 'thought', 'system', now
      );
    });

    return {
      id: thoughtId,
      title: '',
      content: '',
      date: dateStr,
      status: 'seed',
      type: 'thought',
      created_at: now,
      updated_at: now,
      _linkedActionId: actionId,
    };
  } catch (e) {
    console.error('createActionThought failed:', e);
    return null;
  }
};

// ==============================
// 册/白板/规划白板功能 → 已提取到 boardOperations.js
// ==============================
export {
  downgradeBookToPile,
  ensureBoardPositions, downgradeBoardToPile,
  updateBoardPosition,
  getBoardLinks, getBoardChildren,
  createBoardGroup, deleteBoardGroup,
  updateBoardGroupPosition, updateBoardGroupSize, getBoardGroups,
  assignCardsToGroup, unassignCardFromGroup,
  importCardToBoard,
  createBoardNote, getBoardNotes,
  updateBoardNote, deleteBoardNote,
  getGoalBoard, getAllGoalBoardIds, getOrCreateGoalBoard, getOrCreateProjectBoard,
  getOrCreateCategoryBoard, getOrCreateUncategorizedBoard, getCategoryBoardItems,
  getCategoryIdByBoardId,
  updateItemBoardPosition, ensureItemBoardPositions,
  getAllCategoryBoards,
  ensureSubcategoryGroups, moveItemToCategory,
  importPlanToBoard, getBoardPlans, updatePlanBoardPosition, removePlanFromBoard,
  cleanupSubcategoryBoards,
} from './boardOperations';

