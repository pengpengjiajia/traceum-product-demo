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

    const boardId = Date.now().toString();
    const now = Date.now();
    const boardTitle = (goalTitle || '规划') + ' · 规划空间';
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

// ==============================
// 分类白板（Category Whiteboard）
// ==============================

/**
 * 获取或创建分类关联的白板
 * 若 categories.board_id 已有 → 返回对应 board
 * 否则 → 自动新建 thoughts 记录(type='board')，写回 board_id
 */
export const getOrCreateCategoryBoard = async (categoryId, categoryTitle) => {
  try {
    const cat = await db.getFirstAsync(
      "SELECT board_id FROM categories WHERE id = ?", categoryId
    );
    if (cat?.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
        cat.board_id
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
      `SELECT * FROM items WHERE category_id IN (${placeholders}) ORDER BY created_at ASC`,
      ...allCatIds
    );
  } catch (e) {
    console.error("getCategoryBoardItems failed:", e);
    return [];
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
 * 为没有坐标的实体自动分配网格位置（递归包含后代子分类）
 */
export const ensureItemBoardPositions = async (categoryId) => {
  try {
    const descendantIds = await collectDescendantCategoryIds(categoryId);
    const allCatIds = [categoryId, ...descendantIds];
    const placeholders = allCatIds.map(() => '?').join(',');

    const items = await db.getAllAsync(
      `SELECT id FROM items WHERE category_id IN (${placeholders}) AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC`,
      ...allCatIds
    );
    if (items.length === 0) return true;

    const existing = await db.getFirstAsync(
      `SELECT MAX(board_y) as maxY FROM items WHERE category_id IN (${placeholders}) AND board_x IS NOT NULL`,
      ...allCatIds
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
    console.error("ensureItemBoardPositions failed:", e);
    return false;
  }
};

/**
 * 为二级分类自动创建白板分组框
 * 每个子分类对应一个 board_group，实体自动分配到对应分组框内
 */
export const ensureSubcategoryGroups = async (boardId, parentCategoryId) => {
  try {
    const subcategories = await db.getAllAsync(
      "SELECT id, title FROM categories WHERE parent_id = ? ORDER BY display_order ASC",
      parentCategoryId
    );
    if (subcategories.length === 0) return;

    // 分组框布局参数
    const GROUP_W = 520;
    const GROUP_H = 400;
    const GAP_X = 60;
    const GAP_Y = 60;
    const COLS = 2;
    const START_X = 900;
    const START_Y = 1300;
    // 卡片布局参数（框内）
    const CARD_COLS = 3;
    const CARD_GAP_X = 170;
    const CARD_GAP_Y = 200;
    const CARD_PADDING_X = 30;
    const CARD_PADDING_Y = 50;

    for (let i = 0; i < subcategories.length; i++) {
      const sub = subcategories[i];

      // 检查是否已有对应分组框
      const existingGroup = await db.getFirstAsync(
        "SELECT id FROM board_groups WHERE board_id = ? AND category_id = ?",
        boardId, sub.id
      );
      if (existingGroup) continue; // 已存在，跳过

      // 计算分组框位置
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const gx = START_X + col * (GROUP_W + GAP_X);
      const gy = START_Y + row * (GROUP_H + GAP_Y);

      // 创建分组框（带 category_id）
      const groupId = 'sg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      await db.runAsync(
        "INSERT INTO board_groups (id, board_id, title, x, y, width, height, category_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        groupId, boardId, sub.title, gx, gy, GROUP_W, GROUP_H, sub.id, Date.now()
      );

      // 将该子分类的实体卡片分配坐标到框内
      const items = await db.getAllAsync(
        "SELECT id FROM items WHERE category_id = ? ORDER BY created_at ASC",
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

      // 动态调整框高度以适应实体数量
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
    }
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
    const rows = await db.getAllAsync(`
      SELECT c.id AS categoryId, c.title AS categoryTitle,
             t.id AS boardId, t.title AS boardTitle,
             (SELECT COUNT(*) FROM items WHERE category_id = c.id) AS itemCount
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

