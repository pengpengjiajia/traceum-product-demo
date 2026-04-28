import { CARD_W } from "./cards/WhiteboardCard";
import { ENTITY_CARD_W } from "./cards/EntityWhiteboardCard";
import { PLAN_CARD_W } from "./cards/PlanWhiteboardCard";
import { WHITEBOARD_CANVAS_CENTER } from "./whiteboardCanvasConfig";

export const THOUGHT_CARD_HEIGHT = 90;
export const ENTITY_CARD_HEIGHT = 120;
export const PLAN_CARD_HEIGHT = 88;
export const WHITEBOARD_GROUP_NODE_PREFIX = "group_";
export const WHITEBOARD_GROUP_DEFAULT_WIDTH = 260;
export const WHITEBOARD_GROUP_DEFAULT_HEIGHT = 180;

export function getWhiteboardGroupNodeId(groupId) {
  const id = String(groupId);
  return id.startsWith(WHITEBOARD_GROUP_NODE_PREFIX)
    ? id
    : `${WHITEBOARD_GROUP_NODE_PREFIX}${id}`;
}

export function isWhiteboardGroupNodeId(cardId) {
  return String(cardId).startsWith(WHITEBOARD_GROUP_NODE_PREFIX);
}

export function getWhiteboardGroupIdFromNodeId(cardId) {
  const id = String(cardId);
  return isWhiteboardGroupNodeId(id)
    ? id.slice(WHITEBOARD_GROUP_NODE_PREFIX.length)
    : id;
}

export function getWhiteboardCardWidth(cardId) {
  const id = String(cardId);
  if (isWhiteboardGroupNodeId(id)) return WHITEBOARD_GROUP_DEFAULT_WIDTH;
  if (id.startsWith("entity_")) return ENTITY_CARD_W;
  if (id.startsWith("plan_")) return PLAN_CARD_W;
  return CARD_W;
}

export function getWhiteboardCardDefaultHeight(cardId) {
  const id = String(cardId);
  if (isWhiteboardGroupNodeId(id)) return WHITEBOARD_GROUP_DEFAULT_HEIGHT;
  if (id.startsWith("entity_")) return ENTITY_CARD_HEIGHT;
  if (id.startsWith("plan_")) return PLAN_CARD_HEIGHT;
  return THOUGHT_CARD_HEIGHT;
}

export function getWhiteboardCardHeight(cardId, cardHeightMap) {
  const height = cardHeightMap?.current?.[String(cardId)];
  return height || getWhiteboardCardDefaultHeight(cardId);
}

export function getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap) {
  const position = cardPosMap.current[String(cardId)];
  if (!position) {
    return null;
  }

  return {
    x: position.x,
    y: position.y,
    width: position.width || getWhiteboardCardWidth(cardId),
    height: position.height || getWhiteboardCardHeight(cardId, cardHeightMap),
  };
}

export function findWhiteboardCardAtPoint({
  x,
  y,
  cardPosMap,
  cardHeightMap,
  excludeId = null,
  padding = 25,
}) {
  const cardIds = Object.keys(cardPosMap.current).sort(
    (a, b) => Number(isWhiteboardGroupNodeId(a)) - Number(isWhiteboardGroupNodeId(b)),
  );

  for (const cardId of cardIds) {
    if (excludeId != null && String(cardId) === String(excludeId)) {
      continue;
    }

    const frame = getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap);
    if (!frame) {
      continue;
    }

    if (
      x >= frame.x - padding &&
      x <= frame.x + frame.width + padding &&
      y >= frame.y - padding &&
      y <= frame.y + frame.height + padding
    ) {
      return cardId;
    }
  }

  return null;
}

export function buildWhiteboardViewportPositions(cardPosMap, cardHeightMap) {
  return Object.keys(cardPosMap.current).map((cardId) => {
    const frame = getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap);
    return frame || null;
  }).filter(Boolean);
}

export function getWhiteboardBounds(positions, groups = []) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  positions.forEach((position) => {
    if (position.x < minX) minX = position.x;
    if (position.y < minY) minY = position.y;
    if (position.x + (position.width || 0) > maxX) maxX = position.x + (position.width || 0);
    if (position.y + (position.height || 0) > maxY) maxY = position.y + (position.height || 0);
  });

  groups.forEach((group) => {
    if (group.x < minX) minX = group.x;
    if (group.y < minY) minY = group.y;
    if (group.x + group.width > maxX) maxX = group.x + group.width;
    if (group.y + group.height > maxY) maxY = group.y + group.height;
  });

  if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
    return null;
  }

  return { minX, minY, maxX, maxY };
}

export function getWhiteboardViewportAnchor(bounds, mode = "edge") {
  if (!bounds) {
    return { x: WHITEBOARD_CANVAS_CENTER, y: WHITEBOARD_CANVAS_CENTER };
  }

  const { minX, minY, maxX, maxY } = bounds;

  if (mode === "center") {
    return {
      x: Math.max(0, (minX + maxX) / 2),
      y: Math.max(0, (minY + maxY) / 2),
    };
  }

  if (mode === "panorama") {
    return {
      x: Math.max(0, minX + (maxX - minX) * 0.28),
      y: Math.max(0, (minY + maxY) / 2),
    };
  }

  return {
    x: Math.max(0, minX - 40),
    y: Math.max(0, minY - 40),
  };
}
