import {
  ACTION_DOT_CENTER,
  toMins,
} from "../breathing-timeline/BreathingTimeline.constants";
import { dayTimeToY } from "../breathing-timeline/timeMapping";

export const PROJECTED_ACTION_LABEL_H = 44;
export const PROJECTED_ACTION_MIN_GAP = 58;
export const TIDAL_TIMELINE_MIN_HEIGHT = 360;
const PROJECTED_ACTION_TOP_LIMIT = 42;
const PROJECTED_ACTION_BOTTOM_PAD = 62;
const PROJECTED_ACTION_HEIGHT_STEP = 72;
export const CLUSTER_TIME_LABEL_GAP = 24;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function resolveTimelineHeight(actions, minHeight = TIDAL_TIMELINE_MIN_HEIGHT) {
  const actionCount = Array.isArray(actions) ? actions.length : 0;

  const readableHeight =
    PROJECTED_ACTION_TOP_LIMIT +
    PROJECTED_ACTION_BOTTOM_PAD +
    Math.max(0, actionCount - 1) * PROJECTED_ACTION_MIN_GAP;
  const countDrivenHeight =
    TIDAL_TIMELINE_MIN_HEIGHT +
    Math.max(0, actionCount - 1) * PROJECTED_ACTION_HEIGHT_STEP;

  return Math.max(
    TIDAL_TIMELINE_MIN_HEIGHT,
    minHeight,
    readableHeight,
    countDrivenHeight,
  );
}

// 真实点不动，文字层只负责避让行动簇；NowPointer 不得反向推动行动排版。
export function packProjectedActionRows(actions, height, timeRange) {
  const bottomLimit = Math.max(
    PROJECTED_ACTION_TOP_LIMIT,
    height - PROJECTED_ACTION_BOTTOM_PAD,
  );

  const rows = actions
    .map((action, originalIndex) => {
      const startMins = toMins(action.start_time);
      const dotY = dayTimeToY(startMins, height, timeRange);
      const idealTop = dotY - ACTION_DOT_CENTER;

      return {
        action,
        dotY,
        startMins,
        originalIndex,
        labelTop: clamp(idealTop, PROJECTED_ACTION_TOP_LIMIT, bottomLimit),
      };
    })
    .sort((a, b) => a.startMins - b.startMins || a.originalIndex - b.originalIndex);

  const readableGap =
    rows.length > 1
      ? Math.min(
          PROJECTED_ACTION_MIN_GAP,
          Math.max(
            PROJECTED_ACTION_LABEL_H,
            (bottomLimit - PROJECTED_ACTION_TOP_LIMIT) / (rows.length - 1),
          ),
        )
      : PROJECTED_ACTION_MIN_GAP;

  for (let i = 1; i < rows.length; i += 1) {
    rows[i].labelTop = Math.max(
      rows[i].labelTop,
      rows[i - 1].labelTop + readableGap,
    );
  }

  if (rows.length > 0 && rows[rows.length - 1].labelTop > bottomLimit) {
    rows[rows.length - 1].labelTop = bottomLimit;
    for (let i = rows.length - 2; i >= 0; i -= 1) {
      rows[i].labelTop = Math.min(
        rows[i].labelTop,
        rows[i + 1].labelTop - readableGap,
      );
    }
  }

  if (rows.length > 0 && rows[0].labelTop < PROJECTED_ACTION_TOP_LIMIT) {
    const delta = PROJECTED_ACTION_TOP_LIMIT - rows[0].labelTop;
    rows.forEach((row) => {
      row.labelTop = Math.min(row.labelTop + delta, bottomLimit);
    });
  }

  let previousDotY = -Infinity;
  return rows.map((row) => {
    const showTimeLabel = row.dotY - previousDotY >= CLUSTER_TIME_LABEL_GAP;
    previousDotY = row.dotY;
    return { ...row, showTimeLabel };
  });
}
