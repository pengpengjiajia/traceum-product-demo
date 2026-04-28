import { db } from "./core";
import { getFarewellMuseumItems } from "./items/itemQueries";
import { getMomentsByRange } from "./momentOperations";
import {
  getDiaryCategoryIds,
  getMeaningfulMarkdownText,
  safeParseImages,
} from "./thoughts/thoughtsShared";

const CAPSULE_MOMENTS_PARENT_ID = "__capsule_moments__";

const buildInClause = (values) => values.map(() => "?").join(", ");

const toDate = (dateStr) => new Date(`${dateStr}T00:00:00`);

const formatDateFromLocalDate = (date) => {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const startOfLocalDay = (dateStr) => toDate(dateStr).getTime();

const endOfLocalDay = (dateStr) => {
  const date = toDate(dateStr);
  date.setHours(23, 59, 59, 999);
  return date.getTime();
};

const buildDateWindow = (startDate, endDate) => {
  const days = [];
  const cursor = toDate(startDate);
  const end = toDate(endDate);

  while (cursor <= end) {
    days.push(formatDateFromLocalDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
};

const cleanTitle = (title, date) => {
  const value = String(title || "").trim();
  if (!value || value === "." || value === "无题" || value === date) {
    return null;
  }
  return value;
};

const toExcerpt = (content, fallbackTitle = "") => {
  const meaningful = getMeaningfulMarkdownText(content || "");
  const fallback = cleanTitle(fallbackTitle, null);
  const text = meaningful || fallback || "";
  return text.length > 90 ? `${text.slice(0, 90)}...` : text;
};

const normalizeThoughtRow = (row, kind) => {
  const title = cleanTitle(row.title, row.date);
  const excerpt = toExcerpt(row.content, row.title);
  if (!title && !excerpt && !safeParseImages(row.images).length) {
    return null;
  }

  return {
    id: row.id,
    kind,
    title,
    contentExcerpt: excerpt,
    date: row.date,
    color: row.color || null,
    tagLabel: row.tag_label || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    images: safeParseImages(row.images),
    connections: [],
  };
};

const loadThoughtRowsByRange = async (startDate, endDate, diaryCategoryIds) => {
  const baseSelect =
    "t.id, t.title, t.content, t.date, t.images, t.color, t.tag_label, t.created_at, t.updated_at";

  const nonDiaryParams = [startDate, endDate];
  const nonDiaryConditions = [
    "t.type = 'thought'",
    "t.deleted_at IS NULL",
    "t.date >= ?",
    "t.date <= ?",
    "(t.parent_id IS NULL OR t.parent_id != ?)",
  ];
  nonDiaryParams.push(CAPSULE_MOMENTS_PARENT_ID);

  if (diaryCategoryIds.length) {
    nonDiaryConditions.push(
      `(t.parent_id IS NULL OR t.parent_id = '' OR t.parent_id NOT IN (${buildInClause(
        diaryCategoryIds,
      )}))`,
    );
    nonDiaryParams.push(...diaryCategoryIds);
  }

  const nonDiarySql = `
    SELECT ${baseSelect}
    FROM thoughts t
    WHERE ${nonDiaryConditions.join(" AND ")}
    ORDER BY t.date DESC, t.created_at DESC
  `;

  const nonDiaryRows = await db.getAllAsync(nonDiarySql, ...nonDiaryParams);
  let diaryRows = [];

  if (diaryCategoryIds.length) {
    diaryRows = await db.getAllAsync(
      `
        SELECT ${baseSelect}
        FROM thoughts t
        WHERE t.parent_id IN (${buildInClause(diaryCategoryIds)})
          AND t.type = 'thought'
          AND t.deleted_at IS NULL
          AND t.date >= ?
          AND t.date <= ?
        ORDER BY t.date DESC, t.created_at DESC
      `,
      ...diaryCategoryIds,
      startDate,
      endDate,
    );
  }

  return {
    thoughts: nonDiaryRows
      .map((row) => normalizeThoughtRow(row, "thought"))
      .filter(Boolean),
    diaries: diaryRows.map((row) => normalizeThoughtRow(row, "diary")).filter(Boolean),
  };
};

const loadConnectionsBySource = async (sourceIds) => {
  if (!sourceIds.length) return {};

  const rows = await db.getAllAsync(
    `
      SELECT l.source_id,
             l.target_id,
             l.target_type,
             l.link_origin,
             COALESCE(i.title, target_thought.title, p.title, s.title) as target_title,
             p.type as plan_type
      FROM links l
      LEFT JOIN items i
        ON l.target_type = 'item'
       AND l.target_id = i.id
       AND i.deleted_at IS NULL
      LEFT JOIN thoughts target_thought
        ON l.target_type = 'thought'
       AND l.target_id = target_thought.id
       AND target_thought.deleted_at IS NULL
      LEFT JOIN plans p
        ON l.target_type IN ('goal', 'project', 'habit', 'plan')
       AND l.target_id = p.id
       AND p.deleted_at IS NULL
      LEFT JOIN stages s
        ON l.target_type = 'stage'
       AND l.target_id = s.id
      WHERE l.source_type = 'thought'
        AND l.source_id IN (${buildInClause(sourceIds)})
        AND l.link_origin IN ('mention', 'manual', 'plant', 'system', 'upgrade')
      ORDER BY l.created_at DESC
    `,
    ...sourceIds,
  );

  return rows.reduce((acc, row) => {
    if (!row.target_title) return acc;
    const sourceId = String(row.source_id);
    if (!acc[sourceId]) acc[sourceId] = [];
    acc[sourceId].push({
      id: row.target_id,
      title: row.target_title,
      type: row.plan_type || row.target_type,
      origin: row.link_origin,
    });
    return acc;
  }, {});
};

const loadItemTouchesByRange = async (startDate, endDate) => {
  const rows = await db.getAllAsync(
    `
      SELECT il.id,
             il.item_id,
             il.action_type,
             il.related_id,
             il.content,
             il.date,
             il.created_at,
             il.title as log_title,
             il.value,
             il.unit,
             i.title as item_title,
             i.image as item_image,
             p.id as action_id,
             p.title as action_title
      FROM item_logs il
      INNER JOIN items i
        ON i.id = il.item_id
       AND i.deleted_at IS NULL
      LEFT JOIN plans p
        ON p.id = COALESCE(il.habit_id, il.related_id)
       AND p.deleted_at IS NULL
      WHERE il.date >= ?
        AND il.date <= ?
        AND (il.action_type IS NULL OR il.action_type NOT IN ('use', 'action_checkin'))
      ORDER BY il.date DESC, il.created_at DESC
    `,
    startDate,
    endDate,
  );

  return rows.map((row) => ({
    id: row.id,
    date: row.date,
    itemId: row.item_id,
    itemTitle: row.item_title || "未命名实体",
    itemImage: row.item_image || null,
    actionType: row.action_type || null,
    actionId: row.action_id || null,
    actionTitle: row.action_title || null,
    title: cleanTitle(row.log_title, row.date),
    contentExcerpt: toExcerpt(row.content, row.log_title),
    value: row.value || null,
    unit: row.unit || null,
    createdAt: row.created_at || null,
  }));
};

const normalizeMomentRow = (row) => {
  const excerpt = toExcerpt(row.content || row.title, row.title);
  if (!excerpt && !row.action_title) return null;

  return {
    id: row.id,
    date: row.date,
    title: cleanTitle(row.title, row.date),
    contentExcerpt: excerpt,
    timePoint: row.time_point || null,
    mood: row.mood || null,
    actionId: row.action_id || null,
    actionTitle: row.action_title || null,
    createdAt: row.created_at || null,
    connections: [],
  };
};

const assignConnections = (entries, connectionsBySource) =>
  entries.map((entry) => ({
    ...entry,
    connections: connectionsBySource[String(entry.id)] || [],
  }));

/**
 * 回望页时间痕迹聚合：按天整理想法、日记、此刻、实体触达与显式连接。
 * 这里只读取已有表，不制造新的统计实体。
 */
export const getReviewTimelineByRange = async (startDate, endDate) => {
  try {
    const diaryCategoryIds = await getDiaryCategoryIds();
    const [{ thoughts, diaries }, momentsRaw, itemTouches] = await Promise.all([
      loadThoughtRowsByRange(startDate, endDate, diaryCategoryIds),
      getMomentsByRange(startDate, endDate),
      loadItemTouchesByRange(startDate, endDate),
    ]);

    const moments = momentsRaw.map(normalizeMomentRow).filter(Boolean);
    const sourceIds = [
      ...new Set([...thoughts, ...diaries, ...moments].map((entry) => String(entry.id))),
    ];
    const connectionsBySource = await loadConnectionsBySource(sourceIds);
    const thoughtEntries = assignConnections(thoughts, connectionsBySource);
    const diaryEntries = assignConnections(diaries, connectionsBySource);
    const momentEntries = assignConnections(moments, connectionsBySource);
    const daysByDate = {};

    buildDateWindow(startDate, endDate).forEach((date) => {
      daysByDate[date] = {
        date,
        thoughts: [],
        diaries: [],
        moments: [],
        itemTouches: [],
        signalCount: 0,
      };
    });

    thoughtEntries.forEach((entry) => {
      if (!daysByDate[entry.date]) return;
      daysByDate[entry.date].thoughts.push(entry);
    });

    diaryEntries.forEach((entry) => {
      if (!daysByDate[entry.date]) return;
      daysByDate[entry.date].diaries.push(entry);
    });

    momentEntries.forEach((entry) => {
      if (!daysByDate[entry.date]) return;
      daysByDate[entry.date].moments.push(entry);
    });

    itemTouches.forEach((entry) => {
      if (!daysByDate[entry.date]) return;
      daysByDate[entry.date].itemTouches.push(entry);
    });

    Object.values(daysByDate).forEach((day) => {
      day.signalCount =
        day.thoughts.length +
        day.diaries.length +
        day.moments.length +
        day.itemTouches.length;
    });

    return {
      days: Object.values(daysByDate),
      daysByDate,
    };
  } catch (error) {
    console.error("getReviewTimelineByRange failed:", error);
    return { days: [], daysByDate: {} };
  }
};

const normalizeEntityRow = (row) => ({
  id: row.id,
  title: row.title || "未命名实体",
  image: row.image || null,
  status: row.status || null,
  createdAt: row.created_at || null,
  updatedAt: row.updated_at || null,
  logCount: row.log_count || 0,
  linkCount: row.link_count || 0,
  sessionCount: row.session_count || 0,
  focusMinutes: Math.round(row.focus_minutes || 0),
});

const mergeEntityRows = (logRows, focusRows, linkedRows) => {
  const byId = new Map();

  [...logRows, ...focusRows, ...linkedRows].forEach((row) => {
    const existing = byId.get(row.id) || normalizeEntityRow(row);
    byId.set(row.id, {
      ...existing,
      title: existing.title || row.title || "未命名实体",
      image: existing.image || row.image || null,
      status: existing.status || row.status || null,
      logCount: Math.max(existing.logCount || 0, row.log_count || 0),
      linkCount: Math.max(existing.linkCount || 0, row.link_count || 0),
      sessionCount: Math.max(existing.sessionCount || 0, row.session_count || 0),
      focusMinutes: Math.max(existing.focusMinutes || 0, Math.round(row.focus_minutes || 0)),
      updatedAt: Math.max(existing.updatedAt || 0, row.latest_at || row.updated_at || 0),
    });
  });

  return [...byId.values()]
    .sort(
      (a, b) =>
        (b.focusMinutes || 0) - (a.focusMinutes || 0) ||
        (b.logCount || 0) - (a.logCount || 0) ||
        (b.linkCount || 0) - (a.linkCount || 0) ||
        (b.updatedAt || 0) - (a.updatedAt || 0),
    )
    .slice(0, 12);
};

/**
 * 回望页实体聚合：某段时间内新进入、被触达、与专注行动关联的实体，以及旧物博物馆预览。
 */
export const getEntityReviewByRange = async (startDate, endDate) => {
  try {
    const startMs = startOfLocalDay(startDate);
    const endMs = endOfLocalDay(endDate);
    const [createdRows, logRows, focusRows, linkedRows, museumItems] = await Promise.all([
      db.getAllAsync(
        `
          SELECT id, title, image, status, created_at, updated_at
          FROM items
          WHERE deleted_at IS NULL
            AND created_at >= ?
            AND created_at <= ?
          ORDER BY created_at DESC
          LIMIT 12
        `,
        startMs,
        endMs,
      ),
      db.getAllAsync(
        `
          SELECT i.id,
                 i.title,
                 i.image,
                 i.status,
                 i.updated_at,
                 COUNT(il.id) as log_count,
                 MAX(il.created_at) as latest_at
          FROM item_logs il
          INNER JOIN items i
            ON i.id = il.item_id
           AND i.deleted_at IS NULL
          WHERE il.date >= ?
            AND il.date <= ?
            AND (il.action_type IS NULL OR il.action_type NOT IN ('use', 'action_checkin'))
          GROUP BY i.id
          ORDER BY latest_at DESC
          LIMIT 12
        `,
        startDate,
        endDate,
      ),
      db.getAllAsync(
        `
          SELECT i.id,
                 i.title,
                 i.image,
                 i.status,
                 i.updated_at,
                 COUNT(DISTINCT fs.id) as session_count,
                 CAST(COALESCE(SUM(fs.duration), 0) AS REAL) / 60.0 as focus_minutes,
                 MAX(fs.created_at) as latest_at
          FROM focus_sessions fs
          INNER JOIN habit_items hi
            ON hi.habit_id = fs.plan_id
          INNER JOIN items i
            ON i.id = hi.item_id
           AND i.deleted_at IS NULL
          WHERE fs.date >= ?
            AND fs.date <= ?
          GROUP BY i.id
          ORDER BY focus_minutes DESC, latest_at DESC
          LIMIT 12
        `,
        startDate,
        endDate,
      ),
      db.getAllAsync(
        `
          SELECT i.id,
                 i.title,
                 i.image,
                 i.status,
                 i.updated_at,
                 COUNT(DISTINCT l.source_id) as link_count,
                 MAX(COALESCE(t.updated_at, t.created_at, l.created_at)) as latest_at
          FROM links l
          INNER JOIN thoughts t
            ON l.source_id = t.id
           AND l.source_type = 'thought'
           AND t.deleted_at IS NULL
          LEFT JOIN moment_meta mm
            ON mm.thought_id = t.id
          INNER JOIN items i
            ON l.target_id = i.id
           AND l.target_type = 'item'
           AND i.deleted_at IS NULL
          WHERE COALESCE(mm.date, t.date) >= ?
            AND COALESCE(mm.date, t.date) <= ?
            AND l.link_origin IN ('mention', 'manual', 'plant', 'system', 'upgrade')
          GROUP BY i.id
          ORDER BY latest_at DESC
          LIMIT 12
        `,
        startDate,
        endDate,
      ),
      getFarewellMuseumItems(),
    ]);

    return {
      createdItems: createdRows.map(normalizeEntityRow),
      touchedItems: mergeEntityRows(logRows, focusRows, linkedRows),
      museumItems: (museumItems || []).slice(0, 8),
      museumCount: museumItems?.length || 0,
    };
  } catch (error) {
    console.error("getEntityReviewByRange failed:", error);
    return { createdItems: [], touchedItems: [], museumItems: [], museumCount: 0 };
  }
};
