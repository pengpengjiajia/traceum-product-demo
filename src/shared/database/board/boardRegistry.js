import { db } from "../core";
import { hardDeleteThoughtTree } from "../lifecycleCleanup";
import { DEFAULT_PLANNING_BOARD_ID } from "../planningProjectionConfig";

const PLANNING_BOARD_STATUS = "__planning_board__";
const PLANNING_BOARD_TITLE = "规划空间";
const UNCATEGORIZED_BOARD_ID = "__uncategorized_board__";
const PROTECTED_BOARD_IDS = new Set([
  DEFAULT_PLANNING_BOARD_ID,
  UNCATEGORIZED_BOARD_ID,
]);

const normalizeBoardId = (boardId) => String(boardId || "");

const mergePlanningBoardProjectionRows = async (table, idColumn, legacyBoardId, canonicalBoardId) => {
  await db.runAsync(
    `
      INSERT INTO ${table} (board_id, ${idColumn}, x, y, width, height, board_group_id, created_at, updated_at)
      SELECT ?, ${idColumn}, x, y, width, height, board_group_id, created_at, updated_at
        FROM ${table}
       WHERE board_id = ?
      ON CONFLICT(board_id, ${idColumn}) DO UPDATE SET
        x = excluded.x,
        y = excluded.y,
        width = excluded.width,
        height = excluded.height,
        board_group_id = excluded.board_group_id,
        updated_at = excluded.updated_at
    `,
    canonicalBoardId,
    legacyBoardId,
  );
  await db.runAsync(`DELETE FROM ${table} WHERE board_id = ?`, legacyBoardId);
};

const mergeLegacyPlanningBoard = async (legacyBoardId, canonicalBoardId) => {
  if (!legacyBoardId || legacyBoardId === canonicalBoardId) return;

  await db.runAsync(
    "UPDATE thoughts SET parent_id = ? WHERE parent_id = ?",
    canonicalBoardId,
    legacyBoardId,
  );
  await mergePlanningBoardProjectionRows(
    "board_thought_items",
    "thought_id",
    legacyBoardId,
    canonicalBoardId,
  );
  await mergePlanningBoardProjectionRows(
    "board_item_items",
    "item_id",
    legacyBoardId,
    canonicalBoardId,
  );
  await db.runAsync(
    `
      INSERT INTO planning_board_items (board_id, plan_id, x, y, width, height, created_at, updated_at)
      SELECT ?, plan_id, x, y, width, height, created_at, updated_at
        FROM planning_board_items
       WHERE board_id = ?
      ON CONFLICT(board_id, plan_id) DO UPDATE SET
        x = excluded.x,
        y = excluded.y,
        width = excluded.width,
        height = excluded.height,
        updated_at = excluded.updated_at
    `,
    canonicalBoardId,
    legacyBoardId,
  );
  await db.runAsync("DELETE FROM planning_board_items WHERE board_id = ?", legacyBoardId);
  await db.runAsync(
    "UPDATE board_notes SET board_id = ? WHERE board_id = ?",
    canonicalBoardId,
    legacyBoardId,
  );
  await db.runAsync(
    "UPDATE board_groups SET board_id = ? WHERE board_id = ?",
    canonicalBoardId,
    legacyBoardId,
  );
  await db.runAsync(
    "UPDATE thoughts SET status = '__legacy_planning_board__', updated_at = ? WHERE id = ?",
    Date.now(),
    legacyBoardId,
  );
};

export const getOrCreatePlanningBoard = async () => {
  try {
    const now = Date.now();
    const existingCanonical = await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE id = ?",
      DEFAULT_PLANNING_BOARD_ID,
    );

    if (!existingCanonical) {
      await db.runAsync(
        "INSERT INTO thoughts (id, title, type, status, created_at, updated_at) VALUES (?, ?, 'board', ?, ?, ?)",
        DEFAULT_PLANNING_BOARD_ID,
        PLANNING_BOARD_TITLE,
        PLANNING_BOARD_STATUS,
        now,
        now,
      );
    } else {
      await db.runAsync(
        "UPDATE thoughts SET title = ?, type = 'board', status = ?, deleted_at = NULL, updated_at = ? WHERE id = ?",
        existingCanonical.title || PLANNING_BOARD_TITLE,
        PLANNING_BOARD_STATUS,
        now,
        DEFAULT_PLANNING_BOARD_ID,
      );
    }

    const legacyBoards = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE type = 'board' AND status = ? AND deleted_at IS NULL AND id != ?",
      PLANNING_BOARD_STATUS,
      DEFAULT_PLANNING_BOARD_ID,
    );

    for (const legacyBoard of legacyBoards) {
      await mergeLegacyPlanningBoard(legacyBoard.id, DEFAULT_PLANNING_BOARD_ID);
    }

    return await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
      DEFAULT_PLANNING_BOARD_ID,
    );
  } catch (e) {
    console.error("getOrCreatePlanningBoard failed:", e);
    return null;
  }
};

export const getCategoryIdByBoardId = async (boardId) => {
  try {
    const row = await db.getFirstAsync(
      "SELECT id FROM categories WHERE board_id = ?",
      boardId,
    );
    return row?.id ?? null;
  } catch (e) {
    console.error("getCategoryIdByBoardId failed:", e);
    return null;
  }
};

export const getOrCreateUncategorizedBoard = async () => {
  try {
    const existing = await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
      UNCATEGORIZED_BOARD_ID,
    );
    if (existing) return existing;

    const now = Date.now();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, '未分类', 'board', ?, ?)",
      UNCATEGORIZED_BOARD_ID,
      now,
      now,
    );
    return { id: UNCATEGORIZED_BOARD_ID, title: "未分类", type: "board" };
  } catch (e) {
    console.error("getOrCreateUncategorizedBoard failed:", e);
    return null;
  }
};

export const getOrCreateCategoryBoard = async (categoryId, categoryTitle) => {
  try {
    const category = await db.getFirstAsync(
      "SELECT board_id, parent_id FROM categories WHERE id = ?",
      categoryId,
    );
    if (!category) return null;
    if (category.parent_id) {
      console.warn("getOrCreateCategoryBoard: 拒绝为二级标题创建白板", categoryId);
      return null;
    }
    if (category.board_id) {
      const board = await db.getFirstAsync(
        "SELECT id, title, type FROM thoughts WHERE id = ? AND type = 'board'",
        category.board_id,
      );
      if (board) return board;
    }

    const boardId =
      "cb_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();
    const boardTitle = categoryTitle || "白板";
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, 'board', ?, ?)",
      boardId,
      boardTitle,
      now,
      now,
    );
    await db.runAsync(
      "UPDATE categories SET board_id = ? WHERE id = ?",
      boardId,
      categoryId,
    );
    return { id: boardId, title: boardTitle, type: "board" };
  } catch (e) {
    console.error("getOrCreateCategoryBoard failed:", e);
    return null;
  }
};

export const cleanupSubcategoryBoards = async () => {
  try {
    const subcategories = await db.getAllAsync(
      "SELECT id, board_id FROM categories WHERE parent_id IS NOT NULL AND board_id IS NOT NULL",
    );
    const topCategories = await db.getAllAsync(
      "SELECT board_id FROM categories WHERE parent_id IS NULL AND board_id IS NOT NULL",
    );
    const legacyGoalBoards = await db.getAllAsync(
      "SELECT board_id FROM plans WHERE type = 'goal' AND board_id IS NOT NULL",
    );
    const reservedBoardIds = new Set([
      ...PROTECTED_BOARD_IDS,
      ...topCategories.map((category) => category.board_id),
      ...legacyGoalBoards.map((goal) => goal.board_id),
    ].map(normalizeBoardId));

    const subcategoryBoardIds = [
      ...new Set(subcategories.map((subcategory) => normalizeBoardId(subcategory.board_id))),
    ].filter(Boolean);
    for (const boardId of subcategoryBoardIds) {
      if (!reservedBoardIds.has(boardId)) {
        await hardDeleteThoughtTree(db, boardId);
      }
    }
    await db.runAsync(
      "UPDATE categories SET board_id = NULL WHERE parent_id IS NOT NULL AND board_id IS NOT NULL",
    );

    const boardsToFix = await db.getAllAsync(
      "SELECT id, title FROM thoughts WHERE type = 'board' AND title LIKE '% · 规划空间'",
    );
    for (const board of boardsToFix) {
      await db.runAsync(
        "UPDATE thoughts SET title = ? WHERE id = ?",
        board.title.replace(" · 规划空间", ""),
        board.id,
      );
    }
  } catch (e) {
    console.error("cleanupSubcategoryBoards failed:", e);
  }
};

export const getAllCategoryBoards = async () => {
  try {
    const columns = await db.getAllAsync("PRAGMA table_info(categories)");
    if (!columns.some((column) => column.name === "board_id")) return [];

    return (
      (await db.getAllAsync(`
        SELECT c.id AS categoryId, c.title AS categoryTitle,
               t.id AS boardId, t.title AS boardTitle,
               (SELECT COUNT(*) FROM items WHERE category_id = c.id
                OR category_id IN (SELECT id FROM categories WHERE parent_id = c.id)
               ) AS itemCount
        FROM categories c
        JOIN thoughts t ON c.board_id = t.id AND t.type = 'board'
        WHERE c.board_id IS NOT NULL AND c.parent_id IS NULL
        ORDER BY c.display_order ASC
      `)) || []
    );
  } catch (e) {
    console.error("getAllCategoryBoards failed:", e);
    return [];
  }
};
