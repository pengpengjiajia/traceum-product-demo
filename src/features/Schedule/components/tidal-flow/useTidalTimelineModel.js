import { useMemo } from "react";

import getSunTimes from "@shared/utils/sunTimes";
import { getAwakeDayTimeRange } from "../breathing-timeline/timeMapping";
import {
  getEndMins,
  toMins,
} from "../breathing-timeline/BreathingTimeline.constants";
import { resolveTimelineHeight } from "./timelineLayout";

export default function useTidalTimelineModel({
  selectedActions,
  timedActions,
  selectedDate,
  todayStr,
  nowStr,
  isDaseinView,
  timelineMinHeight,
}) {
  const isToday = selectedDate === todayStr;

  const selectedMonth = useMemo(() => {
    const month = Number(selectedDate?.split("-")?.[1]);
    return Number.isFinite(month) ? month : undefined;
  }, [selectedDate]);

  const sunTimes = useMemo(() => getSunTimes(selectedMonth), [selectedMonth]);

  const timeRange = useMemo(
    () => getAwakeDayTimeRange(sunTimes.sunriseMins),
    [sunTimes.sunriseMins],
  );

  const timelineHeight = useMemo(
    () => resolveTimelineHeight(timedActions, timelineMinHeight),
    [timedActions, timelineMinHeight],
  );

  const currentIdx = useMemo(() => {
    if (!isToday) return -1;
    const nm = toMins(nowStr);
    return timedActions.findIndex((action) => {
      const start = toMins(action.start_time);
      const end = getEndMins(action);
      return nm >= start && nm < end;
    });
  }, [isToday, nowStr, timedActions]);

  const selectedDateLabel = useMemo(() => {
    if (isToday || !selectedDate) return null;
    const [, month, day] = selectedDate.split("-");
    return `${parseInt(month, 10)}月${parseInt(day, 10)}日`;
  }, [isToday, selectedDate]);

  const daseinGroups = useMemo(() => {
    if (!isDaseinView) return [];
    const groups = {};
    selectedActions.forEach((action) => {
      const key = action._visionId || "__none__";
      if (!groups[key]) {
        groups[key] = {
          id: key,
          title: action._visionTitle || null,
          soul: action._soul,
          actions: [],
        };
      }
      groups[key].actions.push(action);
    });
    return Object.values(groups).sort((a, b) =>
      a.id === "__none__" ? 1 : b.id === "__none__" ? -1 : 0,
    );
  }, [isDaseinView, selectedActions]);

  return {
    isToday,
    sunTimes,
    timeRange,
    timelineHeight,
    currentIdx,
    selectedDateLabel,
    daseinGroups,
    shouldHint: isToday && currentIdx >= 0,
  };
}
