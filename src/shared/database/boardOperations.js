/**
 * boardOperations.js — 白板/板 数据库操作
 *
 * 包含：
 * - 白板（Board）功能：坐标、分组、便签、链接、卡片导入
 * - 目标/项目白板：创建、查询
 * - 分类白板：创建、实体坐标分配、子分组生成
 */

import { db } from "./core";

// ==============================
// 白板（Board）基础功能
// ==============================

export const ensureBoardPositions = async (pileId) => {
  try {
    const children = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE parent_id = ? AND type = 'thought' AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC", pileId
    );
    if (children.length === 0) return true;
    const existing = await db.getFirstAsync(
      "SELECT MAX(board_y) as maxY FROM thoughts WHERE parent_id = ? AND type = 'thought' AND board_x IS NOT NULL", pileId
    );
    const cols = 3, spacingX = 200, spacingY = 180, startX = 1000;
    const startY = existing?.maxY ? existing.maxY + spacingY : 1000;
    for (let i = 0; i < children.length; i++) {
      await db.runAsync(
        "UPDATE thoughts SET board_x = ?, board_y = ? WHERE id = ?",
        startX + (i % cols) * spacingX, startY + Math.floor(i / cols) * spacingY, children[i].id
      );
    }
    return true;
  } catch (e) { console.error("ensureBoardPositions failed:", e); return false; }
};

export const updateBoardPosition = async (thoughtId, x, y) => {
  try {
    await db.runAsync("UPDATE thoughts SET board_x = ?, board_y = ? WHERE id = ?", x, y, thoughtId);
    return true;
  } catch (e) { console.error("updateBoardPosition failed:", e); return false; }
};

export const getBoardLinks = async (boardId) => {
  try {
    const thoughts = await db.getAllAsync("SELECT id FROM thoughts WHERE parent_id = ?", boardId);
    const catRow = await db.getFirstAsync("SELECT id FROM categories WHERE board_id = ?", boardId);
    let items = [];
    if (catRow) {
      items = await db.getAllAsync("SELECT id FROM items WHERE category_id = ? AND board_x IS NOT NULL", catRow.id);
    }
    const plans = await db.getAllAsync("SELECT id FROM plans WHERE board_parent_id = ?", boardId);
    const boardCardIds = [];
    thoughts.forEach(t => boardCardIds.push(String(t.id)));
    items.forEach(i => boardCardIds.push(`entity_${i.id}`));
    plans.forEach(p => boardCardIds.push(`plan_${p.id}`));
    if (boardCardIds.length === 0) return [];
    const placeholders = boardCardIds.map(() => '?').join(',');
    return await db.getAllAsync(
      `SELECT source_id, target_id, label, source_port, target_port FROM links
       WHERE source_id IN (${placeholders}) AND target_id IN (${placeholders})`,
      ...boardCardIds, ...boardCardIds
    );
  } catch (e) { console.error("getBoardLinks failed:", e); return []; }
};

export const getBoardChildren = async (boardId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM thoughts WHERE parent_id = ? AND type = 'thought' ORDER BY created_at ASC", boardId
    );
  } catch (e) { console.error("getBoardChildren failed:", e); return []; }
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
  } catch (e) { console.error("createBoardGroup failed:", e); return null; }
};

export const deleteBoardGroup = async (groupId) => {
  try {
    await db.runAsync("UPDATE thoughts SET board_group_id = NULL WHERE board_group_id = ?", groupId);
    await db.runAsync("DELETE FROM board_groups WHERE id = ?", groupId);
    return true;
  } catch (e) { console.error("deleteBoardGroup failed:", e); return false; }
};

export const updateBoardGroupPosition = async (groupId, x, y) => {
  try {
    await db.runAsync("UPDATE board_groups SET x = ?, y = ? WHERE id = ?", x, y, groupId);
    return true;
  } catch (e) { console.error("updateBoardGroupPosition failed:", e); return false; }
};

export const updateBoardGroupSize = async (groupId, width, height) => {
  try {
    await db.runAsync("UPDATE board_groups SET width = ?, height = ? WHERE id = ?", width, height, groupId);
    return true;
  } catch (e) { console.error("updateBoardGroupSize failed:", e); return false; }
};

export const updateBoardGroupTitle = async (groupId, title) => {
  try {
    await db.runAsync("UPDATE board_groups SET title = ? WHERE id = ?", title, groupId);
    return true;
  } catch (e) { console.error("updateBoardGroupTitle failed:", e); return false; }
};

export const getBoardGroups = async (boardId) => {
  try {
    return await db.getAllAsync("SELECT * FROM board_groups WHERE board_id = ? ORDER BY created_at ASC", boardId);
  } catch (e) { console.error("getBoardGroups failed:", e); return []; }
};

export const assignCardsToGroup = async (cardIds, groupId) => {
  try {
    if (cardIds.length === 0) return true;
    const placeholders = cardIds.map(() => '?').join(',');
    await db.runAsync(`UPDATE thoughts SET board_group_id = ? WHERE id IN (${placeholders})`, groupId, ...cardIds);
    return true;
  } catch (e) { console.error("assignCardsToGroup failed:", e); return false; }
};

export const unassignCardFromGroup = async (cardId) => {
  try {
    await db.runAsync("UPDATE thoughts SET board_group_id = NULL WHERE id = ?", cardId);
    return true;
  } catch (e) { console.error("unassignCardFromGroup failed:", e); return false; }
};

// ========== 卡片导入白板 ==========

export const importCardToBoard = async (cardId, boardId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE thoughts SET parent_id = ?, board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
      boardId, x, y, Date.now(), cardId
    );
    return true;
  } catch (e) { console.error("importCardToBoard failed:", e); return false; }
};

export const importPlanToBoard = async (planId, boardId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE plans SET board_parent_id = ?, board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
      boardId, x, y, Date.now(), planId
    );
    return true;
  } catch (e) { console.error("importPlanToBoard failed:", e); return false; }
};

export const getBoardPlans = async (boardId) => {
  try {
    return await db.getAllAsync("SELECT * FROM plans WHERE board_parent_id = ? ORDER BY updated_at DESC", boardId);
  } catch (e) { console.error("getBoardPlans failed:", e); return []; }
};

export const updatePlanBoardPosition = async (planId, x, y) => {
  try {
    await db.runAsync("UPDATE plans SET board_x = ?, board_y = ?, updated_at = ? WHERE id = ?", x, y, Date.now(), planId);
  } catch (e) { console.error("updatePlanBoardPosition failed:", e); }
};

export const removePlanFromBoard = async (planId) => {
  try {
    await db.runAsync(
      "UPDATE plans SET board_parent_id = NULL, board_x = NULL, board_y = NULL, updated_at = ? WHERE id = ?",
      Date.now(), planId
    );
  } catch (e) { console.error("removePlanFromBoard failed:", e); }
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
  } catch (e) { console.error("createBoardNote failed:", e); return null; }
};

export const getBoardNotes = async (boardId) => {
  try {
    return await db.getAllAsync("SELECT * FROM board_notes WHERE board_id = ? ORDER BY created_at ASC", boardId);
  } catch (e) { console.error("getBoardNotes failed:", e); return []; }
};

export const updateBoardNote = async (noteId, text, x, y) => {
  try {
    if (text === null || text === undefined) {
      await db.runAsync("UPDATE board_notes SET x = ?, y = ? WHERE id = ?", x, y, noteId);
    } else {
      await db.runAsync("UPDATE board_notes SET text = ?, x = ?, y = ? WHERE id = ?", text, x, y, noteId);
    }
    return true;
  } catch (e) { console.error("updateBoardNote failed:", e); return false; }
};

export const deleteBoardNote = async (noteId) => {
  try {
    await db.runAsync("DELETE FROM board_notes WHERE id = ?", noteId);
    return true;
  } catch (e) { console.error("deleteBoardNote failed:", e); return false; }
};

// ==============================
// 目标/项目白板
// ==============================

export const getGoalBoard = async (goalId) => {
  try {
    const goal = await db.getFirstAsync("SELECT board_id FROM plans WHERE id = ?", goalId);
    if (!goal?.board_id) return null;
    const board = await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'", goal.board_id
    );
    return board || null;
  } catch (e) { console.error("getGoalBoard failed:", e); return null; }
};

export const getAllGoalBoardIds = async () => {
  try {
    const rows = await db.getAllAsync("SELECT board_id FROM plans WHERE type = 'goal' AND board_id IS NOT NULL");
    return rows.map(r => r.board_id);
  } catch (e) { console.error("getAllGoalBoardIds failed:", e); return []; }
};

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
  } catch (e) { console.error("getOrCreatePlanningBoard failed:", e); return null; }
};

export const getOrCreateGoalBoard = async (goalId, goalTitle) => {
  try {
    const goal = await db.getFirstAsync("SELECT board_id FROM plans WHERE id = ?", goalId);
    if (goal?.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'", goal.board_id
      );
      if (board) return board;
    }
    const boardId = goal?.board_id || `board_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = Date.now();
    const boardTitle = goalTitle || '规划空间';
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId, boardTitle, now, now
    );
    await db.runAsync("UPDATE plans SET board_id = ? WHERE id = ?", boardId, goalId);
    return { id: boardId, title: boardTitle, type: 'board' };
  } catch (e) { console.error("getOrCreateGoalBoard failed:", e); return null; }
};

export const getOrCreateProjectBoard = async (projectId, projectTitle) => {
  try {
    const project = await db.getFirstAsync("SELECT board_id FROM plans WHERE id = ?", projectId);
    if (project?.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'", project.board_id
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
    await db.runAsync("UPDATE plans SET board_id = ? WHERE id = ?", boardId, projectId);
    return { id: boardId, title: boardTitle, type: 'board' };
  } catch (e) { console.error("getOrCreateProjectBoard failed:", e); return null; }
};

// ==============================
// 分类白板
// ==============================

// ─── 辅助：递归收集分类及其所有后代分类 ID ───
const collectDescendantCategoryIds = async (parentId) => {
  const children = await db.getAllAsync("SELECT id FROM categories WHERE parent_id = ?", parentId);
  let ids = children.map(c => c.id);
  for (const childId of [...ids]) {
    const grandchildren = await collectDescendantCategoryIds(childId);
    ids = ids.concat(grandchildren);
  }
  return ids;
};

export const getCategoryIdByBoardId = async (boardId) => {
  try {
    const row = await db.getFirstAsync("SELECT id FROM categories WHERE board_id = ?", boardId);
    return row?.id ?? null;
  } catch (e) { console.error("getCategoryIdByBoardId failed:", e); return null; }
};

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
  } catch (e) { console.error("getOrCreateUncategorizedBoard failed:", e); return null; }
};

export const getOrCreateCategoryBoard = async (categoryId, categoryTitle) => {
  try {
    const catInfo = await db.getFirstAsync("SELECT board_id, parent_id FROM categories WHERE id = ?", categoryId);
    if (!catInfo) return null;
    if (catInfo.parent_id) {
      console.warn('getOrCreateCategoryBoard: 拒绝为二级标题创建白板', categoryId);
      return null;
    }
    if (catInfo.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'", catInfo.board_id
      );
      if (board) return board;
    }
    const boardId = 'cb_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const boardTitle = categoryTitle || '白板';
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId, boardTitle, now, now
    );
    await db.runAsync("UPDATE categories SET board_id = ? WHERE id = ?", boardId, categoryId);
    return { id: boardId, title: boardTitle, type: 'board' };
  } catch (e) { console.error("getOrCreateCategoryBoard failed:", e); return null; }
};

export const cleanupSubcategoryBoards = async () => {
  try {
    let cleaned = 0;
    const subcats = await db.getAllAsync(
      "SELECT id, board_id FROM categories WHERE parent_id IS NOT NULL AND board_id IS NOT NULL"
    );
    for (const sub of subcats) {
      await db.runAsync("DELETE FROM thoughts WHERE id = ? AND type = 'board'", sub.board_id);
      await db.runAsync("UPDATE categories SET board_id = NULL WHERE id = ?", sub.id);
      cleaned++;
    }
    const topCats = await db.getAllAsync("SELECT board_id FROM categories WHERE parent_id IS NULL AND board_id IS NOT NULL");
    const goalBoards = await db.getAllAsync("SELECT board_id FROM plans WHERE type = 'goal' AND board_id IS NOT NULL");
    const validBoardIds = new Set([...topCats.map(c => c.board_id), ...goalBoards.map(g => g.board_id)]);
    const allBoards = await db.getAllAsync("SELECT id FROM thoughts WHERE type = 'board'");
    for (const b of allBoards) {
      if (!validBoardIds.has(b.id)) {
        await db.runAsync("DELETE FROM thoughts WHERE id = ?", b.id);
        cleaned++;
      }
    }
    const boardsToFix = await db.getAllAsync(
      "SELECT id, title FROM thoughts WHERE type = 'board' AND title LIKE '% · 规划空间'"
    );
    for (const b of boardsToFix) {
      await db.runAsync("UPDATE thoughts SET title = ? WHERE id = ?", b.title.replace(' · 规划空间', ''), b.id);
    }
  } catch (e) { console.error("cleanupSubcategoryBoards failed:", e); }
};

export const getCategoryBoardItems = async (categoryId) => {
  try {
    const descendantIds = await collectDescendantCategoryIds(categoryId);
    const allCatIds = [categoryId, ...descendantIds];
    const placeholders = allCatIds.map(() => '?').join(',');
    return await db.getAllAsync(
      `SELECT * FROM items WHERE category_id IN (${placeholders}) AND (deleted_at IS NULL) ORDER BY created_at ASC`,
      ...allCatIds
    );
  } catch (e) { console.error("getCategoryBoardItems failed:", e); return []; }
};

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
  } catch (e) { console.error("getUncategorizedBoardItems failed:", e); return []; }
};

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
       WHERE (i.category_id IS NULL OR c.id IS NULL OR c.title = '未分类') AND i.board_x IS NOT NULL`
    );
    const cols = 3, spacingX = 200, spacingY = 180, startX = 1000;
    const startY = existing?.maxY ? existing.maxY + spacingY : 1400;
    for (let i = 0; i < items.length; i++) {
      await db.runAsync(
        "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
        startX + (i % cols) * spacingX, startY + Math.floor(i / cols) * spacingY, items[i].id
      );
    }
    return true;
  } catch (e) { console.error("ensureUncategorizedItemPositions failed:", e); return false; }
};

export const updateItemBoardPosition = async (itemId, x, y) => {
  try {
    await db.runAsync("UPDATE items SET board_x = ?, board_y = ? WHERE id = ?", x, y, itemId);
    return true;
  } catch (e) { console.error("updateItemBoardPosition failed:", e); return false; }
};

export const removeItemFromBoard = async (itemId) => {
  try {
    await db.runAsync("UPDATE items SET board_x = NULL, board_y = NULL WHERE id = ?", itemId);
    return true;
  } catch (e) { console.error("removeItemFromBoard failed:", e); return false; }
};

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
    const CARD_COLS = 3, CARD_GAP_X = 170, CARD_GAP_Y = 200, CARD_PADDING_X = 30, CARD_PADDING_Y = 50;
    const byCat = {};
    items.forEach(it => {
      const cid = String(it.category_id);
      if (!byCat[cid]) byCat[cid] = [];
      byCat[cid].push(it);
    });
    for (const [catId, catItems] of Object.entries(byCat)) {
      const group = await db.getFirstAsync("SELECT id, x, y, width, height FROM board_groups WHERE category_id = ?", catId);
      if (group) {
        const existingCount = await db.getFirstAsync(
          "SELECT COUNT(*) as cnt FROM items WHERE category_id = ? AND board_x IS NOT NULL AND board_y IS NOT NULL", catId
        );
        let offset = existingCount?.cnt || 0;
        for (const item of catItems) {
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            group.x + CARD_PADDING_X + (offset % CARD_COLS) * CARD_GAP_X,
            group.y + CARD_PADDING_Y + Math.floor(offset / CARD_COLS) * CARD_GAP_Y,
            item.id
          );
          offset++;
        }
        const totalItems = (existingCount?.cnt || 0) + catItems.length;
        const neededH = CARD_PADDING_Y + Math.ceil(totalItems / CARD_COLS) * CARD_GAP_Y + 30;
        if (neededH > group.height) {
          await db.runAsync("UPDATE board_groups SET height = ? WHERE id = ?", neededH, group.id);
        }
      } else {
        const existing = await db.getFirstAsync(
          `SELECT MAX(board_y) as maxY FROM items WHERE category_id = ? AND board_x IS NOT NULL`, catId
        );
        const startX = 1000, startY = existing?.maxY ? existing.maxY + CARD_GAP_Y : 1400;
        for (let i = 0; i < catItems.length; i++) {
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            startX + (i % CARD_COLS) * CARD_GAP_X, startY + Math.floor(i / CARD_COLS) * CARD_GAP_Y, catItems[i].id
          );
        }
      }
    }
    return true;
  } catch (e) { console.error("ensureItemBoardPositions failed:", e); return false; }
};

export const ensureSubcategoryGroups = async (boardId, parentCategoryId) => {
  const GROUP_W = 520, GROUP_H = 400, GAP_X = 60, GAP_Y = 60, COLS = 2;
  const START_X = 900, START_Y = 1300;
  const CARD_COLS = 3, CARD_GAP_X = 170, CARD_GAP_Y = 200, CARD_PADDING_X = 30, CARD_PADDING_Y = 50;
  let groupIndex = 0;

  const processCategory = async (catId) => {
    const subcategories = await db.getAllAsync(
      "SELECT id, title FROM categories WHERE parent_id = ? ORDER BY display_order ASC", catId
    );
    for (const sub of subcategories) {
      const existingGroup = await db.getFirstAsync(
        "SELECT id FROM board_groups WHERE board_id = ? AND category_id = ?", boardId, sub.id
      );
      if (!existingGroup) {
        const col = groupIndex % COLS, row = Math.floor(groupIndex / COLS);
        const gx = START_X + col * (GROUP_W + GAP_X), gy = START_Y + row * (GROUP_H + GAP_Y);
        const groupId = 'sg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        await db.runAsync(
          "INSERT INTO board_groups (id, board_id, title, x, y, width, height, category_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          groupId, boardId, sub.title, gx, gy, GROUP_W, GROUP_H, sub.id, Date.now()
        );
        const items = await db.getAllAsync(
          "SELECT id FROM items WHERE category_id = ? AND deleted_at IS NULL ORDER BY created_at ASC", sub.id
        );
        for (let j = 0; j < items.length; j++) {
          await db.runAsync(
            "UPDATE items SET board_x = ?, board_y = ? WHERE id = ?",
            gx + CARD_PADDING_X + (j % CARD_COLS) * CARD_GAP_X,
            gy + CARD_PADDING_Y + Math.floor(j / CARD_COLS) * CARD_GAP_Y,
            items[j].id
          );
        }
        if (items.length > 0) {
          const neededH = CARD_PADDING_Y + Math.ceil(items.length / CARD_COLS) * CARD_GAP_Y + 30;
          if (neededH > GROUP_H) {
            await db.runAsync("UPDATE board_groups SET height = ? WHERE id = ?", neededH, groupId);
          }
        }
        groupIndex++;
      }
      await processCategory(sub.id);
    }
  };

  try {
    await processCategory(parentCategoryId);
  } catch (e) { console.error("ensureSubcategoryGroups failed:", e); }
};

export const moveItemToCategory = async (itemId, newCategoryId) => {
  try {
    await db.runAsync("UPDATE items SET category_id = ? WHERE id = ?", newCategoryId, itemId);
    return true;
  } catch (e) { console.error("moveItemToCategory failed:", e); return false; }
};

export const getAllCategoryBoards = async () => {
  try {
    const cols = await db.getAllAsync("PRAGMA table_info(categories)");
    if (!cols.some(c => c.name === 'board_id')) return [];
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
  } catch (e) { console.error("getAllCategoryBoards failed:", e); return []; }
};
