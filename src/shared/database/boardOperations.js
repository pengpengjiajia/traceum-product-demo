/**
 * boardOperations.js — 白板/册 数据库操作
 * 
 * 从 thoughts.js 提取，包含：
 * - 册（Book）功能：升级/降级、重排、章节
 * - 白板（Board）功能：坐标、分组、便签、链接
 * - 长期目标规划白板
 */

import { db } from "./core";

// ==============================
// 册（Book）功能
// ==============================

export const upgradePileToBook = async (pileId) => {
  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE thoughts SET type = 'book', updated_at = ? WHERE id = ?",
        Date.now(), pileId
      );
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

export const downgradeBookToPile = async (bookId) => {
  try {
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        "UPDATE thoughts SET type = 'pile', updated_at = ? WHERE id = ?",
        Date.now(), bookId
      );
      await db.runAsync(
        "UPDATE thoughts SET sort_order = NULL, chapter_id = NULL WHERE parent_id = ?",
        bookId
      );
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




// ==============================
// 白板（Board）功能
// ==============================

export const ensureBoardPositions = async (pileId) => {
  try {
    const children = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE parent_id = ? AND type = 'thought' AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC",
      pileId
    );
    if (children.length === 0) return true;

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

export const getBoardLinks = async (boardId) => {
  try {
    // 收集该白板上的所有卡片 ID（各种类型）
    // 1. 想法卡片
    const thoughts = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE parent_id = ?", boardId
    );
    // 2. 实体卡片：通过 categories.board_id 找到 categoryId，再查 items
    const catRow = await db.getFirstAsync(
      "SELECT id FROM categories WHERE board_id = ?", boardId
    );
    let items = [];
    if (catRow) {
      items = await db.getAllAsync(
        "SELECT id FROM items WHERE category_id = ? AND board_x IS NOT NULL", catRow.id
      );
    }
    // 3. 规划卡片
    const plans = await db.getAllAsync(
      "SELECT id FROM plans WHERE board_parent_id = ?", boardId
    );

    // 构建卡片 ID 集合（带前缀，与 cardPosMap 一致）
    const boardCardIds = [];
    thoughts.forEach(t => boardCardIds.push(String(t.id)));
    items.forEach(i => boardCardIds.push(`entity_${i.id}`));
    plans.forEach(p => boardCardIds.push(`plan_${p.id}`));

    if (boardCardIds.length === 0) return [];

    // 使用 SQL IN 子句过滤，避免全表扫描
    const placeholders = boardCardIds.map(() => '?').join(',');
    return await db.getAllAsync(
      `SELECT source_id, target_id, label, source_port, target_port FROM links
       WHERE source_id IN (${placeholders}) AND target_id IN (${placeholders})`,
      ...boardCardIds, ...boardCardIds
    );
  } catch (e) {
    console.error("getBoardLinks failed:", e);
    return [];
  }
};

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

export const updateBoardGroupSize = async (groupId, width, height) => {
  try {
    await db.runAsync("UPDATE board_groups SET width = ?, height = ? WHERE id = ?", width, height, groupId);
    return true;
  } catch (e) {
    console.error("updateBoardGroupSize failed:", e);
    return false;
  }
};

export const updateBoardGroupTitle = async (groupId, title) => {
  try {
    await db.runAsync("UPDATE board_groups SET title = ? WHERE id = ?", title, groupId);
    return true;
  } catch (e) {
    console.error("updateBoardGroupTitle failed:", e);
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
    if (cardIds.length === 0) return true;
    // 使用 IN 子句一次性更新，避免串行循环
    const placeholders = cardIds.map(() => '?').join(',');
    await db.runAsync(
      `UPDATE thoughts SET board_group_id = ? WHERE id IN (${placeholders})`,
      groupId, ...cardIds
    );
    return true;
  } catch (e) {
    console.error("assignCardsToGroup failed:", e);
    return false;
  }
};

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

// ========== 规划卡片（目标/项目/行动）白板操作 ==========

/**
 * 将规划卡片导入白板
 */
export const importPlanToBoard = async (planId, boardId, x, y) => {
    try {
        await db.runAsync(
            "UPDATE plans SET board_parent_id = ?, board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
            boardId, x, y, Date.now(), planId
        );
        return true;
    } catch (e) {
        console.error("importPlanToBoard failed:", e);
        return false;
    }
};

/**
 * 获取某白板上的所有规划卡片
 */
export const getBoardPlans = async (boardId) => {
    try {
        return await db.getAllAsync(
            "SELECT * FROM plans WHERE board_parent_id = ? ORDER BY updated_at DESC",
            boardId
        );
    } catch (e) {
        console.error("getBoardPlans failed:", e);
        return [];
    }
};

/**
 * 更新规划卡片在白板上的位置
 */
export const updatePlanBoardPosition = async (planId, x, y) => {
    try {
        await db.runAsync(
            "UPDATE plans SET board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
            x, y, Date.now(), planId
        );
    } catch (e) {
        console.error("updatePlanBoardPosition failed:", e);
    }
};

/**
 * 从白板移除规划卡片（不删除规划本身）
 */
export const removePlanFromBoard = async (planId) => {
    try {
        await db.runAsync(
            "UPDATE plans SET board_parent_id = NULL, board_x = NULL, board_y = NULL, updated_at = ? WHERE id = ?",
            Date.now(), planId
        );
    } catch (e) {
        console.error("removePlanFromBoard failed:", e);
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

export const getAllGoalBoardIds = async () => {
  try {
    const rows = await db.getAllAsync("SELECT board_id FROM plans WHERE type = 'goal' AND board_id IS NOT NULL");
    return rows.map(r => r.board_id);
  } catch (e) {
    console.error("getAllGoalBoardIds failed:", e);
    return [];
  }
};

/**
 * 获取或创建「统一规划白板」单例
 * 用 status='__planning_board__' 作为永久标识（同 __diary_pile__ 模式）
 */
export const getOrCreatePlanningBoard = async () => {
  try {
    const existing = await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE type = 'board' AND status = '__planning_board__' AND deleted_at IS NULL"
    );
    if (existing) return existing;

    const boardId = 'whole-plan';
    const now = Date.now();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, status, created_at, updated_at) VALUES (?, ?, 'board', '__planning_board__', ?, ?)",
      boardId, '规划空间', now, now
    );
    return { id: boardId, title: '规划空间', type: 'board' };
  } catch (e) {
    console.error("getOrCreatePlanningBoard failed:", e);
    return null;
  }
};

export const getOrCreateGoalBoard = async (goalId, goalTitle) => {
  try {
    const goal = await db.getFirstAsync(
      "SELECT board_id FROM plans WHERE id = ?", goalId
    );
    if (goal?.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
        goal.board_id
      );
      if (board) return board;
    }

    // Re-use the existing board_id if the row was deleted, otherwise generate a unique new one
    const boardId = goal?.board_id || `board_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    const boardTitle = goalTitle || '规划空间';
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId, boardTitle, now, now
    );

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

/**
 * 独立项目白板 — 与 getOrCreateGoalBoard 同模式
 * 关联长期目标的项目使用父目标白板，独立项目使用自己的白板
 */
export const getOrCreateProjectBoard = async (projectId, projectTitle) => {
  try {
    const project = await db.getFirstAsync(
      "SELECT board_id FROM plans WHERE id = ?", projectId
    );
    if (project?.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
        project.board_id
      );
      if (board) return board;
    }

    const boardId = project?.board_id || `board_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    const boardTitle = projectTitle || '项目白板';
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId, boardTitle, now, now
    );

    await db.runAsync(
      "UPDATE plans SET board_id = ? WHERE id = ?",
      boardId, projectId
    );

    return { id: boardId, title: boardTitle, type: 'board' };
  } catch (e) {
    console.error("getOrCreateProjectBoard failed:", e);
    return null;
  }
};

// ==============================
// 分类白板（Category Whiteboard）
// ==============================

/**
 * 通过 board_id 反查对应的 categoryId
 * 用于 WhiteboardScreen 自动检测分类（当 categoryId 未从 params 传入时）
 */
export const getCategoryIdByBoardId = async (boardId) => {
    try {
        const row = await db.getFirstAsync(
            "SELECT id FROM categories WHERE board_id = ?", boardId
        );
        return row?.id ?? null;
    } catch (e) {
        console.error("getCategoryIdByBoardId failed:", e);
        return null;
    }
};

/**
 * 获取或创建「未分类」白板
 * 使用固定 ID '__uncategorized_board__'，不依赖 categories 表
 */
export const getOrCreateUncategorizedBoard = async () => {
    try {
        const existing = await db.getFirstAsync(
            "SELECT id, title, type FROM thoughts WHERE id = '__uncategorized_board__' AND type = 'board'"
        );
        if (existing) return existing;

        const now = Date.now();
        await db.runAsync(
            "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES ('__uncategorized_board__', '未分类', 'board', ?, ?)",
            now, now
        );
        return { id: '__uncategorized_board__', title: '未分类', type: 'board' };
    } catch (e) {
        console.error("getOrCreateUncategorizedBoard failed:", e);
        return null;
    }
};

/**
 * 获取或创建分类关联的白板
 * 若 categories.board_id 已有 → 返回对应 board
 * 否则 → 自动新建 thoughts 记录(type='board')，写回 board_id
 */
export const getOrCreateCategoryBoard = async (categoryId, categoryTitle) => {
  try {
    // 只有一级标题（无 parent_id）才能产生白板
    const catInfo = await db.getFirstAsync(
      "SELECT board_id, parent_id FROM categories WHERE id = ?", categoryId
    );
    if (!catInfo) return null;
    if (catInfo.parent_id) {
      console.warn('getOrCreateCategoryBoard: 拒绝为二级标题创建白板', categoryId);
      return null;
    }

    if (catInfo.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
        catInfo.board_id
      );
      if (board) return board;
    }

    // 自动创建白板
    const boardId = 'cb_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const boardTitle = categoryTitle || '白板';
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId, boardTitle, now, now
    );
    await db.runAsync(
      "UPDATE categories SET board_id = ? WHERE id = ?",
      boardId, categoryId
    );

    return { id: boardId, title: boardTitle, type: 'board' };
  } catch (e) {
    console.error("getOrCreateCategoryBoard failed:", e);
    return null;
  }
};

/**
 * 清理二级标题的白板 + 孤立白板记录
 * Pass 1: 清空二级分类的 board_id
 * Pass 2: 删除 thoughts 中没有被任何一级分类 / 长期目标引用的 board 记录
 */
export const cleanupSubcategoryBoards = async () => {
  try {
    let cleaned = 0;

    // Pass 1: 二级分类的 board_id 清空 + 删对应 thoughts 记录
    const subcats = await db.getAllAsync(
      "SELECT id, board_id FROM categories WHERE parent_id IS NOT NULL AND board_id IS NOT NULL"
    );
    for (const sub of subcats) {
      await db.runAsync("DELETE FROM thoughts WHERE id = ? AND type = 'board'", sub.board_id);
      await db.runAsync("UPDATE categories SET board_id = NULL WHERE id = ?", sub.id);
      cleaned++;
    }

    // Pass 2: 清除孤立的白板记录（type='board' 但没有任何一级分类 / 目标引用它）
    // 收集所有被合法引用的 board ID
    const topCats = await db.getAllAsync(
      "SELECT board_id FROM categories WHERE parent_id IS NULL AND board_id IS NOT NULL"
    );
    const goalBoards = await db.getAllAsync(
      "SELECT board_id FROM plans WHERE type = 'goal' AND board_id IS NOT NULL"
    );
    const validBoardIds = new Set([
      ...topCats.map(c => c.board_id),
      ...goalBoards.map(g => g.board_id),
    ]);

    // 找出所有 type='board' 且不在合法集合中的 thoughts
    const allBoards = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE type = 'board'"
    );
    for (const b of allBoards) {
      if (!validBoardIds.has(b.id)) {
        await db.runAsync("DELETE FROM thoughts WHERE id = ?", b.id);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      // 清理完成，静默处理
    }

    // Pass 3: 修复已有的目标白板标题（去掉 ' · 规划空间' 后缀）
    const boardsToFix = await db.getAllAsync(
      "SELECT id, title FROM thoughts WHERE type = 'board' AND title LIKE '% · 规划空间'"
    );
    for (const b of boardsToFix) {
      const newTitle = b.title.replace(' · 规划空间', '');
      await db.runAsync("UPDATE thoughts SET title = ? WHERE id = ?", newTitle, b.id);
    }
  } catch (e) {
    console.error("cleanupSubcategoryBoards failed:", e);
  }
};

// ─── 辅助：递归收集分类及其所有后代分类 ID ───
const collectDescendantCategoryIds = async (parentId) => {
  const children = await db.getAllAsync(
    "SELECT id FROM categories WHERE parent_id = ?", parentId
  );
  let ids = children.map(c => c.id);
  for (const childId of [...ids]) {
    const grandchildren = await collectDescendantCategoryIds(childId);
    ids = ids.concat(grandchildren);
  }
  return ids;
};

/**
 * 查询分类下所有实体（含白板坐标）—— 递归包含所有后代子分类的实体
 */
export const getCategoryBoardItems = async (categoryId) => {
  try {
    const descendantIds = await collectDescendantCategoryIds(categoryId);
    const allCatIds = [categoryId, ...descendantIds];
    const placeholders = allCatIds.map(() => '?').join(',');
    return await db.getAllAsync(
      `SELECT * FROM items WHERE category_id IN (${placeholders}) AND (deleted_at IS NULL) ORDER BY created_at ASC`,
      ...allCatIds
    );
  } catch (e) {
    console.error("getCategoryBoardItems failed:", e);
    return [];
  }
};

/**
 * 查询未分类实体（含白板坐标）
 * 未分类 = category_id IS NULL 或所属分类已被删除 或分类名为'未分类'
 */
export const getUncategorizedBoardItems = async (maxAgeDays = null) => {
  try {
    const hasCutoff = maxAgeDays && maxAgeDays > 0;
    const sql = `SELECT i.* FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类')
         AND i.parent_id IS NULL
         AND (i.status IS NULL OR i.status != '告别')
         AND i.deleted_at IS NULL
         ${hasCutoff ? 'AND i.created_at > ?' : ''}
       ORDER BY i.created_at ASC`;
    return hasCutoff
      ? await db.getAllAsync(sql, Date.now() - maxAgeDays * 86400000)
      : await db.getAllAsync(sql);
  } catch (e) {
    console.error("getUncategorizedBoardItems failed:", e);
    return [];
  }
};

/**
 * 为未分类实体自动分配白板坐标
 */
export const ensureUncategorizedItemPositions = async () => {
  try {
    const items = await db.getAllAsync(
      `SELECT i.id FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类')
         AND i.parent_id IS NULL
         AND (i.status IS NULL OR i.status != '告别')
         AND (i.board_x IS NULL OR i.board_y IS NULL)
       ORDER BY i.created_at ASC`
    );
    if (items.length === 0) return true;

    const existing = await db.getFirstAsync(
      `SELECT MAX(i.board_y) as maxY FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类')
         AND i.board_x IS NOT NULL`
    );
    const cols = 3;
    const spacingX = 200;
    const spacingY = 180;
    const startX = 1000;
    const startY = existing?.maxY ? existing.maxY + spacingY : 1400;

    for (let i = 0; i < items.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      await db.runAsync(
        "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
        startX + col * spacingX,
        startY + row * spacingY,
        items[i].id
      );
    }
    return true;
  } catch (e) {
    console.error("ensureUncategorizedItemPositions failed:", e);
    return false;
  }
};

/**
 * 更新实体在白板上的坐标
 */
export const updateItemBoardPosition = async (itemId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
      x, y, itemId
    );
    return true;
  } catch (e) {
    console.error("updateItemBoardPosition failed:", e);
    return false;
  }
};

/**
 * 从白板移除实体（投影层操作）— 只清空坐标，不删除 items 表记录
 * 对应规划全景的 removePlanFromBoard，遵循「白板是投影，列表是真相」铁律
 */
export const removeItemFromBoard = async (itemId) => {
  try {
    await db.runAsync(
      "UPDATE items SET board_x = NULL, board_y = NULL WHERE id = ?",
      itemId
    );
    return true;
  } catch (e) {
    console.error("removeItemFromBoard failed:", e);
    return false;
  }
};

/**
 * 为没有坐标的实体自动分配网格位置 — 放入对应子分类的分组框内
 */
export const ensureItemBoardPositions = async (categoryId) => {
  try {
    const descendantIds = await collectDescendantCategoryIds(categoryId);
    const allCatIds = [categoryId, ...descendantIds];
    const placeholders = allCatIds.map(() => '?').join(',');

    const items = await db.getAllAsync(
      `SELECT id, category_id FROM items WHERE category_id IN (${placeholders}) AND (board_x IS NULL OR board_y IS NULL OR (board_x = 0 AND board_y = 0)) ORDER BY created_at ASC`,
      ...allCatIds
    );
    if (items.length === 0) return true;

    // 卡片布局参数（与 ensureSubcategoryGroups 一致）
    const CARD_COLS = 3;
    const CARD_GAP_X = 170;
    const CARD_GAP_Y = 200;
    const CARD_PADDING_X = 30;
    const CARD_PADDING_Y = 50;

    // 按 category_id 分组
    const byCat = {};
    items.forEach(it => {
      const cid = String(it.category_id);
      if (!byCat[cid]) byCat[cid] = [];
      byCat[cid].push(it);
    });

    for (const [catId, catItems] of Object.entries(byCat)) {
      // 查找对应的 board_group
      const group = await db.getFirstAsync(
        "SELECT id, x, y, width, height FROM board_groups WHERE category_id = ?",
        catId
      );

      if (group) {
        // 统计已有坐标的实体数量（已在组内的）
        const existingCount = await db.getFirstAsync(
          "SELECT COUNT(*) as cnt FROM items WHERE category_id = ? AND board_x IS NOT NULL AND board_y IS NOT NULL",
          catId
        );
        let offset = existingCount?.cnt || 0;

        for (const item of catItems) {
          const cx = group.x + CARD_PADDING_X + (offset % CARD_COLS) * CARD_GAP_X;
          const cy = group.y + CARD_PADDING_Y + Math.floor(offset / CARD_COLS) * CARD_GAP_Y;
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            cx, cy, item.id
          );
          offset++;
        }

        // 动态扩展分组框高度
        const totalItems = (existingCount?.cnt || 0) + catItems.length;
        const rowsNeeded = Math.ceil(totalItems / CARD_COLS);
        const neededH = CARD_PADDING_Y + rowsNeeded * CARD_GAP_Y + 30;
        if (neededH > group.height) {
          await db.runAsync(
            "UPDATE board_groups SET height = ? WHERE id = ?",
            neededH, group.id
          );
        }
      } else {
        // 无分组框 — 使用默认位置
        const existing = await db.getFirstAsync(
          `SELECT MAX(board_y) as maxY FROM items WHERE category_id = ? AND board_x IS NOT NULL`,
          catId
        );
        const startX = 1000;
        const startY = existing?.maxY ? existing.maxY + CARD_GAP_Y : 1400;

        for (let i = 0; i < catItems.length; i++) {
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            startX + (i % CARD_COLS) * CARD_GAP_X,
            startY + Math.floor(i / CARD_COLS) * CARD_GAP_Y,
            catItems[i].id
          );
        }
      }
    }
    return true;
  } catch (e) {
    console.error("ensureItemBoardPositions failed:", e);
    return false;
  }
};

/**
 * 递归为所有层级的子分类创建白板分组框
 * 每个子分类（无论几级）对应一个 board_group，实体分配到对应框内
 */
export const ensureSubcategoryGroups = async (boardId, parentCategoryId) => {
  // 布局参数
  const GROUP_W = 520;
  const GROUP_H = 400;
  const GAP_X = 60;
  const GAP_Y = 60;
  const COLS = 2;
  const START_X = 900;
  const START_Y = 1300;
  const CARD_COLS = 3;
  const CARD_GAP_X = 170;
  const CARD_GAP_Y = 200;
  const CARD_PADDING_X = 30;
  const CARD_PADDING_Y = 50;

  // 位置计数器 — 跨递归层级共享，保证每个框有独立位置
  let groupIndex = 0;

  // 递归处理子分类（DFS）
  const processCategory = async (catId) => {
    const subcategories = await db.getAllAsync(
      "SELECT id, title FROM categories WHERE parent_id = ? ORDER BY display_order ASC",
      catId
    );

    for (const sub of subcategories) {
      // 已存在分组框 → 跳过（幂等），但仍递归其子分类
      const existingGroup = await db.getFirstAsync(
        "SELECT id FROM board_groups WHERE board_id = ? AND category_id = ?",
        boardId, sub.id
      );

      if (!existingGroup) {
        // 计算该框的位置
        const col = groupIndex % COLS;
        const row = Math.floor(groupIndex / COLS);
        const gx = START_X + col * (GROUP_W + GAP_X);
        const gy = START_Y + row * (GROUP_H + GAP_Y);

        // 创建分组框
        const groupId = 'sg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        await db.runAsync(
          "INSERT INTO board_groups (id, board_id, title, x, y, width, height, category_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          groupId, boardId, sub.title, gx, gy, GROUP_W, GROUP_H, sub.id, Date.now()
        );

        // 分配该子分类实体坐标（排除软删除）
        const items = await db.getAllAsync(
          "SELECT id FROM items WHERE category_id = ? AND deleted_at IS NULL ORDER BY created_at ASC",
          sub.id
        );
        for (let j = 0; j < items.length; j++) {
          const cx = gx + CARD_PADDING_X + (j % CARD_COLS) * CARD_GAP_X;
          const cy = gy + CARD_PADDING_Y + Math.floor(j / CARD_COLS) * CARD_GAP_Y;
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            cx, cy, items[j].id
          );
        }

        // 动态调整框高度
        if (items.length > 0) {
          const rowsNeeded = Math.ceil(items.length / CARD_COLS);
          const neededH = CARD_PADDING_Y + rowsNeeded * CARD_GAP_Y + 30;
          if (neededH > GROUP_H) {
            await db.runAsync(
              "UPDATE board_groups SET height = ? WHERE id = ?",
              neededH, groupId
            );
          }
        }

        groupIndex++;
      }

      // ★ 递归：无论框是否新建，都继续处理其子分类 (N 级支持)
      await processCategory(sub.id);
    }
  };

  try {
    await processCategory(parentCategoryId);
  } catch (e) {
    console.error("ensureSubcategoryGroups failed:", e);
  }
};

/**
 * 移动实体到另一个分类（跨框拖拽时同步仓库）
 */
export const moveItemToCategory = async (itemId, newCategoryId) => {
  try {
    await db.runAsync(
      "UPDATE items SET category_id = ? WHERE id = ?",
      newCategoryId, itemId
    );
    return true;
  } catch (e) {
    console.error("moveItemToCategory failed:", e);
    return false;
  }
};

/**
 * 获取所有已关联白板的仓库分类
 * 返回 [{ categoryId, categoryTitle, boardId, boardTitle, itemCount }]
 */
export const getAllCategoryBoards = async () => {
  try {
    // 先检查 board_id 列是否存在（migration 可能尚未执行）
    const cols = await db.getAllAsync("PRAGMA table_info(categories)");
    const hasBoardId = cols.some(c => c.name === 'board_id');
    if (!hasBoardId) return [];

    const rows = await db.getAllAsync(`
      SELECT c.id AS categoryId, c.title AS categoryTitle,
             t.id AS boardId, t.title AS boardTitle,
             (SELECT COUNT(*) FROM items WHERE category_id = c.id
              OR category_id IN (SELECT id FROM categories WHERE parent_id = c.id)
             ) AS itemCount
      FROM categories c
      JOIN thoughts t ON c.board_id = t.id AND t.type = 'board'
      WHERE c.board_id IS NOT NULL AND c.parent_id IS NULL
      ORDER BY c.display_order ASC
    `);
    return rows || [];
  } catch (e) {
    console.error("getAllCategoryBoards failed:", e);
    return [];
  }
};

