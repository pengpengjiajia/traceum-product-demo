const DAY_MS = 24 * 60 * 60 * 1000;
const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const toDayNumber = (value) => {
  if (!value) {
    return null;
  }

  if (typeof value === "string" && LOCAL_DATE_RE.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );
};

const getRange = (action) => {
  const start = toDayNumber(action?.start_date);
  const end = toDayNumber(action?.end_date || action?.start_date);

  if (start == null || end == null) {
    return null;
  }

  return { start, end };
};

export const calculateActionRequiredCount = (action) => {
  const range = getRange(action);
  if (!range) {
    return 1;
  }

  const totalDays = range.end - range.start + 1;
  if (totalDays <= 0) {
    return 0;
  }

  const frequencyType = action?.frequency_type || "none";
  const frequencyValue = action?.frequency_value || "";

  if (frequencyType === "daily") {
    return totalDays;
  }

  if (frequencyType === "interval") {
    const interval = parseInt(frequencyValue, 10);
    const safeInterval = Number.isFinite(interval) && interval > 0 ? interval : 1;
    return Math.ceil(totalDays / safeInterval);
  }

  if (frequencyType === "weekly") {
    const selectedDays = new Set(
      frequencyValue
        .split(",")
        .map((day) => parseInt(day, 10))
        .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6),
    );

    if (selectedDays.size === 0) {
      return Math.max(1, Math.ceil(totalDays / 7));
    }

    let count = 0;
    for (let day = range.start; day <= range.end; day += 1) {
      const weekday = new Date(day * DAY_MS).getUTCDay();
      if (selectedDays.has(weekday)) {
        count += 1;
      }
    }
    return count;
  }

  return 1;
};

export const calculateActionCompletedCount = (action, logs = []) => {
  const requiredCount = calculateActionRequiredCount(action);
  if (requiredCount <= 0) {
    return 0;
  }

  const range = getRange(action);
  const completedDays = new Set();

  logs.forEach((log) => {
    const day = toDayNumber(log?.date);
    if (day == null) {
      return;
    }
    if (range && (day < range.start || day > range.end)) {
      return;
    }
    completedDays.add(day);
  });

  return Math.min(completedDays.size, requiredCount);
};

export const enrichActionProgress = (action, logs = []) => {
  const requiredCount = calculateActionRequiredCount(action);
  const completedCount = calculateActionCompletedCount(action, logs);
  return {
    ...action,
    requiredCount,
    completedCount,
  };
};

export const calculateProjectProgress = (actions = []) => {
  const total = actions.reduce(
    (sum, action) => sum + Math.max(0, action.requiredCount || 0),
    0,
  );
  const completed = actions.reduce(
    (sum, action) => sum + Math.max(0, action.completedCount || 0),
    0,
  );
  const cappedCompleted = total > 0 ? Math.min(completed, total) : 0;
  const percent = total > 0 ? Math.round((cappedCompleted / total) * 100) : 0;

  return {
    total,
    completed: cappedCompleted,
    percent,
  };
};
