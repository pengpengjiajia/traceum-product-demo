export const TIDAL_TIMELINE_MIN_HEIGHT = 360;
const ACTION_LIST_MIN_GAP = 58;
const ACTION_LIST_TOP_PAD = 42;
const ACTION_LIST_BOTTOM_PAD = 62;
const ACTION_LIST_HEIGHT_STEP = 72;

export function resolveTimelineHeight(actions, minHeight = TIDAL_TIMELINE_MIN_HEIGHT) {
  const actionCount = Array.isArray(actions) ? actions.length : 0;

  const readableHeight =
    ACTION_LIST_TOP_PAD +
    ACTION_LIST_BOTTOM_PAD +
    Math.max(0, actionCount - 1) * ACTION_LIST_MIN_GAP;
  const countDrivenHeight =
    TIDAL_TIMELINE_MIN_HEIGHT +
    Math.max(0, actionCount - 1) * ACTION_LIST_HEIGHT_STEP;

  return Math.max(
    TIDAL_TIMELINE_MIN_HEIGHT,
    minHeight,
    readableHeight,
    countDrivenHeight,
  );
}
