import { getTodayDate } from "@shared/utils/date";

export { getTodayDate };

type TotalTimesParams = {
  startDate: string | null | undefined;
  endDate: string | null | undefined;
  frequencyType: string;
  frequencyValue: string;
};

type TranslateFn = (
  key: string,
  fallback?: string,
  params?: Record<string, unknown>,
) => string;

export const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const normalizeLocalDateString = (
  value: string | null | undefined,
  fallback = getTodayDate(),
) => (typeof value === "string" && LOCAL_DATE_RE.test(value) ? value : fallback);

export const parseImageList = (rawImages: string | null | undefined): string[] => {
  if (!rawImages) {
    return [];
  }

  try {
    const parsed = JSON.parse(rawImages);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const buildDetailedFreqText = (
  type: string,
  value: string,
  t?: TranslateFn,
) => {
  const translate = t ?? ((key: string, fallback?: string) => fallback ?? key);

  if (type === "none") return translate("planning.detail.unset", "未设置");
  if (type === "daily") return translate("planning.detail.daily", "每日");
  if (type === "interval") {
    return value
      ? `${translate("planning.detail.every", "每")} ${value} ${translate(
          "planning.detail.days",
          "天",
        )}`
      : translate("planning.detail.interval", "间隔");
  }
  if (type === "weekly") {
    if (!value) return translate("planning.detail.weekly", "每周");
    const dayMap: Record<string, string> = {
      "0": translate("schedule.weekdays.sun", "日"),
      "1": translate("schedule.weekdays.mon", "一"),
      "2": translate("schedule.weekdays.tue", "二"),
      "3": translate("schedule.weekdays.wed", "三"),
      "4": translate("schedule.weekdays.thu", "四"),
      "5": translate("schedule.weekdays.fri", "五"),
      "6": translate("schedule.weekdays.sat", "六"),
    };
    const dayLabels = value
      .split(",")
      .map((day) => dayMap[day])
      .filter(Boolean);

    if (dayLabels.length === 0) {
      return translate("planning.detail.weekly", "每周");
    }

    return translate("planning.detail.weeklyWithDays", "周{{days}}", {
      days: dayLabels.join(translate("planning.detail.weekdaySeparator", "、")),
    });
  }
  return translate("planning.detail.unset", "未设置");
};

export const calculateTotalTimesFromRange = ({
  startDate,
  endDate,
  frequencyType,
  frequencyValue,
}: TotalTimesParams) => {
  if (!startDate || !endDate) {
    return null;
  }

  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalDays =
    Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  if (totalDays <= 0) {
    return 0;
  }

  if (frequencyType === "none" || frequencyType === "one_time") return 1;
  if (frequencyType === "daily") return totalDays;
  if (frequencyType === "interval") {
    const interval = parseInt(frequencyValue, 10) || 1;
    return Math.ceil(totalDays / interval);
  }
  if (frequencyType === "weekly" && frequencyValue) {
    const selectedDays = frequencyValue.split(",").map((day) => parseInt(day, 10));
    let count = 0;
    const current = new Date(start);
    while (current <= end) {
      if (selectedDays.includes(current.getDay())) {
        count += 1;
      }
      current.setDate(current.getDate() + 1);
    }
    return count;
  }

  return totalDays;
};

export const calculateDurationHours = (
  startTime: string | null | undefined,
  endTime: string | null | undefined,
) => {
  if (!startTime || !endTime) {
    return 0;
  }

  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [endHour, endMinute] = endTime.split(":").map(Number);
  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);
  if (minutes < 0) {
    minutes += 24 * 60;
  }

  return parseFloat((minutes / 60).toFixed(1));
};
