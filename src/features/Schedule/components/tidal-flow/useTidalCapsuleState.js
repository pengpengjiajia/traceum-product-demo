import { useCallback, useMemo } from "react";

import { toMins } from "../breathing-timeline/BreathingTimeline.constants";

export default function useTidalCapsuleState({
  dragTimeStr,
  nearMoment,
  isToday,
  selectedDate,
  todayStr,
  effectiveMins,
  nowStr,
  displayTime,
  onRecordThought,
  onViewMoment,
  onAdd,
}) {
  const capsuleState = useMemo(() => {
    const isDragging = dragTimeStr != null;

    if (!isDragging) {
      return { label: "记录想法", mode: "record", hasDot: false };
    }

    if (nearMoment) {
      return { label: nearMoment.title, mode: "viewMoment", hasDot: true };
    }

    if (!isToday) {
      const isPastDate = selectedDate < todayStr;
      return {
        label: isPastDate ? "记录行动" : "安排行动",
        mode: "addAction",
        hasDot: false,
      };
    }

    const nowMins = toMins(nowStr);
    return {
      label: effectiveMins < nowMins ? "记录行动" : "安排行动",
      mode: "addAction",
      hasDot: false,
    };
  }, [dragTimeStr, nearMoment, isToday, selectedDate, todayStr, effectiveMins, nowStr]);

  const handleCapsulePress = useCallback(() => {
    if (capsuleState.mode === "record") {
      onRecordThought?.();
    } else if (capsuleState.mode === "viewMoment" && nearMoment) {
      onViewMoment?.(nearMoment);
    } else if (capsuleState.mode === "addAction") {
      onAdd?.({ startTime: displayTime });
    }
  }, [
    capsuleState.mode,
    nearMoment,
    onRecordThought,
    onViewMoment,
    onAdd,
    displayTime,
  ]);

  return {
    capsuleState,
    handleCapsulePress,
  };
}
