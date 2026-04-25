export const DEFAULT_PLANNING_BOARD_ID = "whole-plan";

export const resolvePlanningBoardId = (boardId) =>
  boardId || DEFAULT_PLANNING_BOARD_ID;
