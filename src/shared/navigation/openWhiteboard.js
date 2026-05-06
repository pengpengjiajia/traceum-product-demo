export const WHITEBOARD_ROUTE_NAME = "Whiteboard";

const normalizeKeySegment = (value) =>
  String(value ?? "unknown").replace(/[^a-zA-Z0-9_-]/g, "_");

export const resolveWhiteboardRouteType = ({
  boardType,
  categoryId,
  goalId,
} = {}) => {
  if (boardType) {
    return boardType;
  }
  if (goalId) {
    return "legacy_goal";
  }
  if (categoryId != null) {
    return "warehouse";
  }
  return "thought";
};

export const getWhiteboardRouteKey = ({
  board,
  boardType,
  categoryId,
  goalId,
} = {}) => {
  const boardId = board?.id;
  const resolvedBoardType = resolveWhiteboardRouteType({
    boardType,
    categoryId,
    goalId,
  });

  if (resolvedBoardType === "panorama") {
    return `wb_panorama_${normalizeKeySegment(boardId)}`;
  }

  if (resolvedBoardType === "legacy_goal") {
    return `wb_legacy_goal_${normalizeKeySegment(goalId || boardId)}`;
  }

  if (resolvedBoardType === "warehouse") {
    return `wb_warehouse_${normalizeKeySegment(categoryId || boardId)}`;
  }

  return `wb_thought_${normalizeKeySegment(boardId)}`;
};

export const buildWhiteboardRouteParams = ({
  board,
  boardType,
  categoryId,
  goalId,
  ...extraParams
} = {}) => {
  const params = {
    ...extraParams,
    board,
    boardType: resolveWhiteboardRouteType({ boardType, categoryId, goalId }),
  };

  if (categoryId != null) {
    params.categoryId = categoryId;
  }

  if (goalId != null) {
    params.goalId = goalId;
  }

  return params;
};

export const openWhiteboard = (navigation, options = {}) => {
  const boardId = options?.board?.id;
  if (boardId == null || boardId === "") {
    return false;
  }

  const params = buildWhiteboardRouteParams(options);
  if (typeof navigation?.push === "function") {
    navigation.push(WHITEBOARD_ROUTE_NAME, params);
    return true;
  }

  if (typeof navigation?.navigate !== "function") {
    return false;
  }

  navigation.navigate({
    name: WHITEBOARD_ROUTE_NAME,
    params,
    key: `${getWhiteboardRouteKey(options)}_${Date.now()}`,
    merge: false,
  });
  return true;
};
