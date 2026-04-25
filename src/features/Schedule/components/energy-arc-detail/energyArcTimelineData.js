import { getSoulAttribute } from "@shared/theme/constants";
import { formatLocalDate } from "@shared/utils/date";

export const HISTORY_DAYS = 30;
export const RIVER_COLOR = "#F5A623";

export const ENTRY_CONFIG = {
  action: { label: "行动", icon: "play-circle-outline", color: RIVER_COLOR },
  thought: { label: "想法", icon: "sparkles-outline", color: "#7E9BB7" },
  diary: { label: "日记", icon: "book-outline", color: "#C4A882" },
  moment: { label: "此刻", icon: "ellipse-outline", color: "#8E9AAF" },
};

const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
const RECORD_FLOW_MINUTES = 8;

export function buildDateWindow(days = HISTORY_DAYS) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
  };
}

export function buildTimelineDays({ focusSessions, moments, textureRows }) {
  const momentIds = new Set(moments.map((moment) => String(moment.id)));
  const entries = [
    ...focusSessions.map(toActionEntry),
    ...textureRows
      .filter((row) => !momentIds.has(String(row.id)))
      .map(toTextureEntry),
    ...moments.map(toMomentEntry),
  ].filter((entry) => entry.date);

  const grouped = new Map();
  entries.forEach((entry) => {
    if (!grouped.has(entry.date)) {
      grouped.set(entry.date, []);
    }
    grouped.get(entry.date).push(entry);
  });

  return [...grouped.entries()]
    .map(([date, dayEntries]) => {
      const sortedEntries = dayEntries.sort((a, b) => {
        if (b.sortMinute !== a.sortMinute) return b.sortMinute - a.sortMinute;
        return b.createdAt - a.createdAt;
      });
      const totalMinutes = sortedEntries
        .filter((entry) => entry.type === "action")
        .reduce((sum, entry) => sum + (entry.minutes || 0), 0);

      return { date, entries: sortedEntries, totalMinutes };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function aggregateFocusDaily(focusSessions) {
  const map = new Map();
  focusSessions.forEach((session) => {
    const current = map.get(session.date) || 0;
    map.set(session.date, current + Math.round((session.duration || 0) / 60));
  });
  return [...map.entries()]
    .map(([date, minutes]) => ({ date, minutes }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function aggregateStreamDaily(focusSessions) {
  const map = new Map();
  focusSessions.forEach((session) => {
    const colorType = session.color_type || "health";
    const key = `${session.date}::${colorType}`;
    const current = map.get(key) || { date: session.date, colorType, minutes: 0 };
    current.minutes += Math.round(((session.duration || 0) / 60) * 10) / 10;
    map.set(key, current);
  });
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function aggregateTextureStreamDaily(textureRows) {
  const map = new Map();
  textureRows.forEach((row) => {
    const current = map.get(row.date) || {
      date: row.date,
      colorType: "life",
      minutes: 0,
    };
    // TimeRiver 的渲染接口以 minutes 命名；这里是记录密度的视觉流量。
    current.minutes += RECORD_FLOW_MINUTES;
    map.set(row.date, current);
  });

  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function mergeTextureRows(textureRows, moments) {
  const seen = new Set(textureRows.map((row) => String(row.id)));
  const momentRows = moments
    .filter((moment) => !seen.has(String(moment.id)))
    .map((moment) => ({
      id: moment.id,
      date: moment.date,
      created_at: moment.created_at,
      title: moment.title || moment.content || "此刻",
      snippet: moment.action_title ? `关联行动 · ${moment.action_title}` : "此刻记录",
      source: "moment",
    }));

  return [...textureRows, ...momentRows].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return toTimestamp(a.created_at) - toTimestamp(b.created_at);
  });
}

export function aggregateLifeTextureDaily(textureRows) {
  const map = new Map();
  textureRows.forEach((row) => {
    const current = map.get(row.date) || { date: row.date, thoughts: 0, diaries: 0 };
    if (row.source === "diary") {
      current.diaries += 1;
    } else {
      current.thoughts += 1;
    }
    map.set(row.date, current);
  });

  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function formatDayTitle(dateStr) {
  const date = parseDateString(dateStr);
  if (!date) return dateStr || "";
  return `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}`;
}

export function formatDuration(minutes) {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${minutes}m`;
}

function toActionEntry(session) {
  const minutes = Math.max(1, Math.round((session.duration || 0) / 60));
  const soul = getSoulAttribute(session.color_type || "health");
  return {
    key: `action-${session.id}`,
    type: "action",
    source: "action",
    id: session.id,
    date: session.date,
    time: formatTimestampTime(session.created_at),
    title: session.plan_title || "已记录行动",
    subtitle: session.note
      ? `${formatDuration(minutes)} · ${session.note}`
      : `${formatDuration(minutes)} 专注`,
    minutes,
    color: soul.color,
    sortMinute: getMinuteOfDay(session.created_at),
    createdAt: toTimestamp(session.created_at),
  };
}

function toTextureEntry(row) {
  const type = row.source === "diary" ? "diary" : "thought";
  return {
    key: `${type}-${row.id}`,
    type,
    source: row.source || type,
    id: row.id,
    date: row.date,
    time: formatTimestampTime(row.created_at),
    title: normalizeTitle(row.title, type === "diary" ? "日记" : "想法"),
    subtitle: normalizeSnippet(row.snippet),
    color: ENTRY_CONFIG[type].color,
    sortMinute: getMinuteOfDay(row.created_at),
    createdAt: toTimestamp(row.created_at),
  };
}

function toMomentEntry(moment) {
  const title = normalizeTitle(moment.title || moment.content, "此刻");
  const actionText = moment.action_title ? `关联行动 · ${moment.action_title}` : "此刻记录";
  return {
    key: `moment-${moment.id}`,
    type: "moment",
    source: "moment",
    id: moment.id,
    date: moment.date,
    time: moment.time_point || formatTimestampTime(moment.created_at),
    title,
    subtitle: actionText,
    color: ENTRY_CONFIG.moment.color,
    sortMinute: parseTimePoint(moment.time_point) ?? getMinuteOfDay(moment.created_at),
    createdAt: toTimestamp(moment.created_at),
  };
}

function formatTimestampTime(value) {
  const date = parseTimestamp(value);
  if (!date) return "";
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function getMinuteOfDay(value) {
  const date = parseTimestamp(value);
  if (!date) return 12 * 60;
  return date.getHours() * 60 + date.getMinutes();
}

function parseTimePoint(value) {
  if (!value || typeof value !== "string") return null;
  const [hours, minutes] = value.split(":").map((part) => Number(part));
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

function toTimestamp(value) {
  const date = parseTimestamp(value);
  return date ? date.getTime() : 0;
}

function parseTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseDateString(dateStr) {
  if (!dateStr) return null;
  const date = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeTitle(value, fallback) {
  const text = String(value || "").trim();
  return text || fallback;
}

function normalizeSnippet(value) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

function pad2(value) {
  return String(value).padStart(2, "0");
}
