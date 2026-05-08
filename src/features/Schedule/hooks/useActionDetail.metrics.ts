import { useCallback, useMemo } from "react";
import { getSoulAttribute } from "@shared/theme/constants";
import { calculateStreak as calculateStreakFn } from "../utils/actionHelpers";

import {
  buildDetailedFreqText,
  calculateDurationHours,
  calculateTotalTimesFromRange,
  getTodayDate,
} from "./useActionDetail.helpers";

import type {
  HabitLike,
  LogRow,
  ParentPlanLike,
} from "./useActionDetail.types";

type UseActionDetailMetricsParams = {
  t: (key: string, fallback?: string, params?: Record<string, unknown>) => string;
  isCreateMode: boolean;
  fullLogs: LogRow[] | null;
  habitLogs: Set<string> | null;
  createParent: ParentPlanLike | null;
  localParent: ParentPlanLike | null;
  createColorType: string;
  localHabit: HabitLike | null;
  habit: HabitLike | null;
  createStartDate: string;
  createEndDate: string;
  tempFreqType: string;
  tempFreqValue: string;
  tempStartHour: string;
  tempStartMinute: string;
  tempEndHour: string;
  tempEndMinute: string;
};

export const useActionDetailMetrics = ({
  t,
  isCreateMode,
  fullLogs,
  habitLogs,
  createParent,
  localParent,
  createColorType,
  localHabit,
  habit,
  createStartDate,
  createEndDate,
  tempFreqType,
  tempFreqValue,
  tempStartHour,
  tempStartMinute,
  tempEndHour,
  tempEndMinute,
}: UseActionDetailMetricsParams) => {
  const logs = useMemo<Set<string>>(() => {
    if (isCreateMode) {
      return new Set();
    }

    if (fullLogs !== null) {
      return new Set(fullLogs.map((log) => log.date));
    }

    return habitLogs || new Set();
  }, [fullLogs, habitLogs, isCreateMode]);

  const displayParent = isCreateMode ? createParent : localParent;
  const soul = isCreateMode
    ? getSoulAttribute(createColorType)
    : getSoulAttribute(localHabit?.color_type || habit?.color_type);
  const themeColor = soul?.color || "#333";

  const streak = useMemo(() => {
    if (isCreateMode || logs.size === 0) {
      return 0;
    }

    const habitId = habit?.id || "temp";
    return calculateStreakFn(habitId, { [habitId]: logs });
  }, [logs, habit?.id, isCreateMode]);

  const isCheckedToday = useMemo(() => logs.has(getTodayDate()), [logs]);

  const getDetailedFreqText = useCallback(() => {
    return buildDetailedFreqText(tempFreqType || "none", tempFreqValue, t);
  }, [t, tempFreqType, tempFreqValue]);

  const calculateTotalTimes = useCallback(() => {
    return calculateTotalTimesFromRange({
      startDate: isCreateMode ? createStartDate : habit?.start_date || createStartDate,
      endDate: isCreateMode ? createEndDate : habit?.end_date || createEndDate,
      frequencyType: tempFreqType || "none",
      frequencyValue: tempFreqValue,
    });
  }, [createEndDate, createStartDate, habit, isCreateMode, tempFreqType, tempFreqValue]);

  const calculateDuration = useCallback(() => {
    const startTime = isCreateMode
      ? tempStartHour
        ? `${tempStartHour}:${tempStartMinute}`
        : null
      : habit?.start_time;
    const endTime = isCreateMode
      ? tempEndHour
        ? `${tempEndHour}:${tempEndMinute}`
        : null
      : habit?.end_time;

    return calculateDurationHours(startTime, endTime);
  }, [habit, isCreateMode, tempEndHour, tempEndMinute, tempStartHour, tempStartMinute]);

  const dailyDuration = useMemo(() => calculateDuration(), [calculateDuration]);
  const totalCount = useMemo(() => calculateTotalTimes() || 1, [calculateTotalTimes]);
  const completionRate = useMemo(
    () => Math.round((logs.size / totalCount) * 100),
    [logs, totalCount],
  );
  const totalHours = useMemo(
    () => Math.round(logs.size * dailyDuration),
    [dailyDuration, logs],
  );

  return {
    logs,
    displayParent,
    soul,
    themeColor,
    streak,
    isCheckedToday,
    dailyDuration,
    totalCount,
    completionRate,
    totalHours,
    getDetailedFreqText,
    calculateTotalTimes,
    calculateDuration,
  };
};
