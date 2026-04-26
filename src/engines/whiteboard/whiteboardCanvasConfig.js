export const WHITEBOARD_CANVAS_SIZE = 12000;
export const WHITEBOARD_CANVAS_CENTER = WHITEBOARD_CANVAS_SIZE / 2;
export const WHITEBOARD_GRID_TILE_SIZE = 600;
export const WHITEBOARD_GRID_BUFFER_WORLD = 900;
export const WHITEBOARD_MIN_SCALE = 0.35;
export const WHITEBOARD_MAX_SCALE = 4;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const normalizeViewportMetric = (value) =>
  Number.isFinite(value) && value > 0 ? value : 0;

const clampCanvasValue = (value) =>
  clamp(Number.isFinite(value) ? value : 0, 0, WHITEBOARD_CANVAS_SIZE);

export const WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS = {
  minX: WHITEBOARD_CANVAS_CENTER - WHITEBOARD_GRID_BUFFER_WORLD,
  minY: WHITEBOARD_CANVAS_CENTER - WHITEBOARD_GRID_BUFFER_WORLD,
  maxX: WHITEBOARD_CANVAS_CENTER + WHITEBOARD_GRID_BUFFER_WORLD,
  maxY: WHITEBOARD_CANVAS_CENTER + WHITEBOARD_GRID_BUFFER_WORLD,
  scale: 1,
};

export function getWhiteboardTransformViewportBounds({
  translateX = 0,
  translateY = 0,
  scale = 1,
  viewportWidth = 0,
  viewportHeight = 0,
  buffer = WHITEBOARD_GRID_BUFFER_WORLD,
} = {}) {
  const safeScale = clamp(scale || 1, WHITEBOARD_MIN_SCALE, WHITEBOARD_MAX_SCALE);
  const width = normalizeViewportMetric(viewportWidth);
  const height = normalizeViewportMetric(viewportHeight);

  if (width <= 0 || height <= 0) {
    return WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS;
  }

  return {
    minX: clampCanvasValue((-translateX) / safeScale - buffer),
    minY: clampCanvasValue((-translateY) / safeScale - buffer),
    maxX: clampCanvasValue((width - translateX) / safeScale + buffer),
    maxY: clampCanvasValue((height - translateY) / safeScale + buffer),
    scale: safeScale,
  };
}

export function getWhiteboardScrollViewportBounds({
  offsetX = 0,
  offsetY = 0,
  scale = 1,
  viewportWidth = 0,
  viewportHeight = 0,
  buffer = WHITEBOARD_GRID_BUFFER_WORLD,
} = {}) {
  const safeScale = clamp(scale || 1, WHITEBOARD_MIN_SCALE, WHITEBOARD_MAX_SCALE);
  const width = normalizeViewportMetric(viewportWidth);
  const height = normalizeViewportMetric(viewportHeight);

  if (width <= 0 || height <= 0) {
    return WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS;
  }

  return {
    minX: clampCanvasValue(offsetX / safeScale - buffer),
    minY: clampCanvasValue(offsetY / safeScale - buffer),
    maxX: clampCanvasValue((offsetX + width) / safeScale + buffer),
    maxY: clampCanvasValue((offsetY + height) / safeScale + buffer),
    scale: safeScale,
  };
}

export function getWhiteboardViewportTileKey(
  bounds = WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS,
) {
  const startCol = Math.floor(bounds.minX / WHITEBOARD_GRID_TILE_SIZE);
  const startRow = Math.floor(bounds.minY / WHITEBOARD_GRID_TILE_SIZE);
  const endCol = Math.floor(Math.max(bounds.maxX - 1, 0) / WHITEBOARD_GRID_TILE_SIZE);
  const endRow = Math.floor(Math.max(bounds.maxY - 1, 0) / WHITEBOARD_GRID_TILE_SIZE);
  return `${startCol}:${startRow}:${endCol}:${endRow}`;
}
