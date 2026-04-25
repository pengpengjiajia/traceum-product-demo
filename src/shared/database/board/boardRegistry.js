import { db } from "../core";
import { DEFAULT_PLANNING_BOARD_ID } from "../planningProjectionConfig";

const hardDeleteBoardOwnedThoughts = async (boardId) => {
  const children = await db.getAllAsync(
    "SELECT id FROM thoughts WHERE parent_id = ?",
    boardId,
  );
  for (const child of children) {
    await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", child.id);
    await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", child.id);
    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? OR target_id = ?",
      child.id,
      child.id,
    );
    await db.runAsync("DELETE FROM board_thought_items WHERE thought_id = ?", child.id);
  }
  await db.runAsync("DELETE FROM thoughts WHERE parent_id = ?", boardId);
};

export const getOrCreatePlanningBoard = async () => {
  try {
    const existing = await db.getFirstAsync(
      "SELECT id, title, type FROM thoughts WHERE type = 'board' AND status = '__planning_board__' AND deleted_at IS NULL",
    );
    if (existing) return existing;

    const boardId = DEFAULT_PLANNING_BOARD_ID;
    const now = Date.now();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, status, created_at, updated_at) VALUES (?, ?, 'board', '__planning_board__', ?, ?)",
      boardId,
      "规划空间",
      now,
      now,
    );
    return { id: boardId, title: "规划空间", type: "board" };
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
      "SELECT id, title, type FROM thoughts WHERE id = '__uncategorized_board__' AND type = 'board'",
    );
    if (existing) return existing;

    const now = Date.now();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES ('__uncategorized_board__', '未分类', 'board', ?, ?)",
      now,
      now,
    );
    return { id: "__uncategorized_board__", title: "未分类", type: "board" };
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
    for (const subcategory of subcategories) {
      await hardDeleteBoardOwnedThoughts(subcategory.board_id);
      await db.runAsync(
        "DELETE FROM board_thought_items WHERE board_id = ?",
        subcategory.board_id,
      );
      await db.runAsync(
        "DELETE FROM thoughts WHERE id = ? AND type = 'board'",
        subcategory.board_id,
      );
      await db.runAsync(
        "UPDATE categories SET board_id = NULL WHERE id = ?",
        subcategory.id,
      );
    }

    const topCategories = await db.getAllAsync(
      "SELECT board_id FROM categories WHERE parent_id IS NULL AND board_id IS NOT NULL",
    );
    const legacyGoalBoards = await db.getAllAsync(
      "SELECT board_id FROM plans WHERE type = 'goal' AND board_id IS NOT NULL",
    );
    const validBoardIds = new Set([
      ...topCategories.map((category) => category.board_id),
      ...legacyGoalBoards.map((goal) => goal.board_id),
    ]);

    const allBoards = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE type = 'board'",
    );
    for (const board of allBoards) {
      if (!validBoardIds.has(board.id)) {
        await hardDeleteBoardOwnedThoughts(board.id);
        await db.runAsync("DELETE FROM board_thought_items WHERE board_id = ?", board.id);
        await db.runAsync("DELETE FROM thoughts WHERE id = ?", board.id);
      }
    }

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
