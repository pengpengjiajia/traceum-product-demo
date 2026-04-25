import { db } from "../core";

export const importPlanToBoard = async (planId, boardId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE plans SET board_parent_id = ?, board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
      boardId,
      x,
      y,
      Date.now(),
      planId,
    );
    return true;
  } catch (e) {
    console.error("importPlanToBoard failed:", e);
    return false;
  }
};

export const getBoardPlans = async (boardId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM plans WHERE board_parent_id = ? ORDER BY updated_at DESC",
      boardId,
    );
  } catch (e) {
    console.error("getBoardPlans failed:", e);
    return [];
  }
};

export const updatePlanBoardPosition = async (planId, x, y) => {
  try {
    await db.runAsync(
      "UPDATE plans SET board_x = ?, board_y = ?, updated_at = ? WHERE id = ?",
      x,
      y,
      Date.now(),
      planId,
    );
  } catch (e) {
    console.error("updatePlanBoardPosition failed:", e);
  }
};

export const removePlanFromBoard = async (planId) => {
  try {
    await db.runAsync(
      "UPDATE plans SET board_parent_id = NULL, board_x = NULL, board_y = NULL, updated_at = ? WHERE id = ?",
      Date.now(),
      planId,
    );
  } catch (e) {
    console.error("removePlanFromBoard failed:", e);
  }
};
