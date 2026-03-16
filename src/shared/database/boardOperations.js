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

export const upgradePileToBoard = ensureBoardPositions;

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
