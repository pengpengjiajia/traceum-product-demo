import { db } from "./core";
import { resolvePlanningBoardId } from "./planningProjectionConfig";

const normalizePositionArgs = (boardIdOrPlanId, planIdOrX, xOrY, yArg) => {
  if (typeof yArg === "undefined") {
    return {
      boardId: resolvePlanningBoardId(null),
      planId: boardIdOrPlanId,
      x: planIdOrX,
      y: xOrY,
    };
  }

  return {
    boardId: resolvePlanningBoardId(boardIdOrPlanId),
    planId: planIdOrX,
    x: xOrY,
    y: yArg,
  };
};

const normalizeClearArgs = (boardIdOrPlanId, planIdArg) => {
  if (typeof planIdArg === "undefined") {
    return {
      boardId: resolvePlanningBoardId(null),
      planId: boardIdOrPlanId,
    };
  }

  return {
    boardId: resolvePlanningBoardId(boardIdOrPlanId),
    planId: planIdArg,
  };
};

export const upsertPlanningCardProjection = async (boardId, planId, x, y) => {
  try {
    const resolvedBoardId = resolvePlanningBoardId(boardId);
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(board_id, plan_id) DO UPDATE SET
         x = excluded.x,
         y = excluded.y,
         updated_at = excluded.updated_at`,
      resolvedBoardId,
      planId,
      x,
      y,
      now,
      now,
    );
    return true;
  } catch (e) {
    console.error("upsertPlanningCardProjection failed:", e);
    return false;
  }
};

export const updatePlanningCardPosition = async (
  boardIdOrPlanId,
  planIdOrX,
  xOrY,
  yArg,
) => {
  try {
    const { boardId, planId, x, y } = normalizePositionArgs(
      boardIdOrPlanId,
      planIdOrX,
      xOrY,
      yArg,
    );
    return await upsertPlanningCardProjection(boardId, planId, x, y);
  } catch (e) {
    console.error("updatePlanningCardPosition failed:", e);
    return false;
  }
};

export const clearPlanningCardProjection = async (boardIdOrPlanId, planIdArg) => {
  try {
    const { boardId, planId } = normalizeClearArgs(boardIdOrPlanId, planIdArg);
    await db.runAsync(
      "DELETE FROM planning_board_items WHERE board_id = ? AND plan_id = ?",
      boardId,
      planId,
    );
    return true;
  } catch (e) {
    console.error("clearPlanningCardProjection failed:", e);
    return false;
  }
};
