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
            WHERE l.source_type = 'diary' AND l.target_type = 'item'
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

/**
 * 仅重命名想法/堆/册（不影响 content/images/date/color 等字段）
 */
export const renameThought = async (id, newTitle) => {
  const now = Date.now();
  await db.runAsync(
    "UPDATE thoughts SET title = ?, updated_at = ? WHERE id = ?",
    newTitle,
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
 * 递归找到日记本堆下最深层级的第一个子 pile（叶节点）
 * 如果没有子 pile，返回 pileId 本身
 */
const findDeepestFirstChildPile = async (pileId) => {
  const firstChild = await db.getFirstAsync(
    "SELECT id FROM thoughts WHERE parent_id = ? AND type = 'pile' ORDER BY created_at ASC LIMIT 1",
    pileId
  );
  if (!firstChild) return pileId; // 没有子 pile，当前就是叶节点
  return findDeepestFirstChildPile(firstChild.id);
};

/**
 * 保存日记条目到想法堆 —— 自动关联到"日记本"堆的最深子 pile
 * 如果 thoughtId 已存在则更新，否则插入新想法
 */
export const saveDiaryToThoughtsPile = async (diaryItem) => {
  try {
    const { id, title, content, date, images = [], color } = diaryItem;
    const hasContent = content && content.trim().length > 0;

    // ── 空内容守卫 ──
    // 已有记录但内容被清空 → 删除该日记
    if (!hasContent && id) {
      const existing = await db.getFirstAsync(
        "SELECT id FROM thoughts WHERE id = ?", id
      );
      if (existing) {
        await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
        await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", id, id);
      }
      return null;
    }
    // 新日记且无内容 → 直接跳过，不落库
    if (!hasContent) return null;

    const pileId = await getOrCreateDiaryPile();
    if (!pileId) throw new Error("无法创建日记本堆");

    // 找到最深层级的第一个子 pile，日记统一存储到这里
    const targetPileId = await findDeepestFirstChildPile(pileId);

    const imagesJson = JSON.stringify(images);
    const now = Date.now();

    if (id) {
      // 查找已存在的想法记录
      const existing = await db.getFirstAsync(
        "SELECT id FROM thoughts WHERE id = ?", id
      );
      if (existing) {
        // 更新已有想法（parent_id 指向最深子 pile）
        await db.runAsync(
          "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, color = ?, parent_id = ?, updated_at = ? WHERE id = ?",
          title, content, date, imagesJson, color || null, targetPileId, now, id
        );
        return id;
      }
    }

    // 插入新想法，关联到最深子 pile
    const newId = id || now.toString();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      newId, title || "无题", content, date, imagesJson,
      "seed", "thought", targetPileId, color || null, now, now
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
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      // 软删除子想法（堆/册/白板的子项）
      await db.runAsync("UPDATE thoughts SET deleted_at = ? WHERE parent_id = ?", now, id);
      // 软删除自身
      await db.runAsync("UPDATE thoughts SET deleted_at = ? WHERE id = ?", now, id);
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
      "SELECT * FROM thoughts WHERE id = ? AND deleted_at IS NULL",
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
      "SELECT * FROM thoughts WHERE deleted_at IS NULL ORDER BY created_at DESC",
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
      "SELECT * FROM thoughts WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 50",
    );
  }
  const result = await db.getAllAsync(
    "SELECT * FROM thoughts WHERE (title LIKE ? OR content LIKE ?) AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 30",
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
        AND pile.deleted_at IS NULL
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
 * 生命纹理（精确版） — 获取过去 N 天每一条想法/日记的精确时间戳
 * 用于 TimeRiver 上的精准寄生珠标记
 * 返回: [{ id, date, created_at, title, source: 'thought' | 'diary' }]
 */
export const getLifeTextureDetailedData = async (startDate, endDate) => {
  try {
    // 想法记录（排除日记堆子项）
    const thoughts = await db.getAllAsync(`
      SELECT id, date, created_at, title, content, 'thought' as source
      FROM thoughts
      WHERE date >= ? AND date <= ?
        AND type = 'thought'
        AND (status IS NULL OR status != '__diary_pile__')
        AND parent_id NOT IN (
          SELECT id FROM thoughts WHERE type = 'pile' AND status = '__diary_pile__'
        )
    `, startDate, endDate);

    // 日记记录（diaries表 + 日记堆子项）
    const diaries = await db.getAllAsync(`
      SELECT id, date, created_at, title, content, 'diary' as source FROM diaries
      WHERE date >= ? AND date <= ?
      UNION ALL
      SELECT t.id, t.date, t.created_at, t.title, t.content, 'diary' as source FROM thoughts t
      JOIN thoughts pile ON t.parent_id = pile.id
      WHERE pile.type = 'pile' AND pile.status = '__diary_pile__'
        AND t.date >= ? AND t.date <= ?
    `, startDate, endDate, startDate, endDate);

    const combined = [...thoughts, ...diaries];
    // 根据 created_at 排序
    combined.sort((a, b) => a.created_at - b.created_at);

    return combined.map(item => {
      // 正文摘要：取前 2 行，跳过标题行
      const lines = (item.content || '').split('\n').filter(l => l.trim());
      const bodyLines = item.title ? lines.filter(l => l.trim() !== item.title.trim()) : lines;
      const snippet = bodyLines.slice(0, 2).join('\n').slice(0, 80) || '';
      return {
        id: item.id,
        date: item.date,
        created_at: item.created_at,
        title: item.title || item.content?.split('\n')[0] || (item.source === 'diary' ? '日记' : '记事'),
        snippet,
        source: item.source,
      };
    });
  } catch (e) {
    console.error('getLifeTextureDetailedData failed:', e);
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
  getGoalBoard, getAllGoalBoardIds, getOrCreatePlanningBoard, getOrCreateGoalBoard, getOrCreateProjectBoard,
  getOrCreateCategoryBoard, getOrCreateUncategorizedBoard, getCategoryBoardItems,
  getCategoryIdByBoardId,
  updateItemBoardPosition, ensureItemBoardPositions,
  getAllCategoryBoards,
  ensureSubcategoryGroups, moveItemToCategory,
  importPlanToBoard, getBoardPlans, updatePlanBoardPosition, removePlanFromBoard,
  cleanupSubcategoryBoards,
} from './boardOperations';

