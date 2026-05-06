import { getTodayDate } from "@shared/utils/date";

export { getTodayDate };

type TotalTimesParams = {
  startDate: string | null | undefined;
  endDate: string | null | undefined;
  frequencyType: string;
  frequencyValue: string;
};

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

export const buildDetailedFreqText = (type: string, value: string) => {
  if (type === "none") return "未设定";
  if (type === "daily") return "每日";
  if (type === "interval") return `每 ${value} 天`;
  if (type === "weekly") {
    if (!value) return "每周";
    const dayMap: Record<string, string> = {
      "0": "日",
      "1": "一",
      "2": "二",
      "3": "三",
      "4": "四",
      "5": "五",
      "6": "六",
    };
    const days = value
      .split(",")
      .map((day) => dayMap[day])
      .filter(Boolean)
      .join("、");
    return `周${days}`;
  }
  return "未设定";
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
