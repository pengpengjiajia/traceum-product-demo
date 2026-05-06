import { db } from "./core";
import { getEntityValueMuseumStats } from "./items/itemQueries";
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

const calculateDayDiff = (startDate, endDate) => {
  const start = toDate(startDate);
  const end = toDate(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 86400000));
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
  };
};

const normalizeThoughtPileRow = (row) => {
  const title = cleanTitle(row.title, null);
  if (!title) return null;

  return {
    id: row.id,
    title,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
};

const buildReviewThoughtConditions = (alias, diaryCategoryIds = []) => {
  const prefix = alias ? `${alias}.` : "";
  const params = [CAPSULE_MOMENTS_PARENT_ID];
  const conditions = [
    `COALESCE(${prefix}type, 'thought') = 'thought'`,
    `${prefix}deleted_at IS NULL`,
    `${prefix}title IS NOT NULL`,
    `TRIM(${prefix}title) != ''`,
    `${prefix}title != '.'`,
    `${prefix}title != '无题'`,
    `${prefix}title != '未分类'`,
    `(${prefix}parent_id IS NULL OR ${prefix}parent_id != ?)`,
    `NOT EXISTS (
      SELECT 1 FROM thoughts board_parent
       WHERE board_parent.id = ${prefix}parent_id
         AND board_parent.type = 'board'
    )`,
  ];

  if (diaryCategoryIds.length) {
    conditions.push(
      `(${prefix}parent_id IS NULL OR ${prefix}parent_id = '' OR ${prefix}parent_id NOT IN (${buildInClause(
        diaryCategoryIds,
      )}))`,
    );
    params.push(...diaryCategoryIds);
  }

  return { where: conditions.join(" AND "), params };
};

const normalizeIteratedThoughtRow = (row) => {
  const title = cleanTitle(row.title, row.date);
  if (!title) return null;

  return {
    id: row.id,
    title,
    content: row.content || "",
    date: row.date || null,
    color: row.color || null,
    tagLabel: row.tag_label || null,
    images: safeParseImages(row.images),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    iterationCount: Number(row.iteration_count || 0),
    lastIterationAt: Number(row.last_iteration_at || row.updated_at || 0) || null,
    lastIterationDate: row.last_iteration_date || null,
  };
};

const normalizeOverduePlanRow = (row, today) => {
  const title = cleanTitle(row.title, null);
  if (!title || !row.end_date) return null;

  return {
    ...row,
    title,
    content: row.content || "",
    overdueDays: calculateDayDiff(row.end_date, today),
    parentTitle: row.parent_title || null,
    parentType: row.parent_type || null,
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

const loadCreatedThoughtsByRange = async (startDate, endDate, diaryCategoryIds) => {
  const startMs = startOfLocalDay(startDate);
  const endMs = endOfLocalDay(endDate);
  const params = [startMs, endMs, CAPSULE_MOMENTS_PARENT_ID];
  const conditions = [
    "t.type = 'thought'",
    "t.deleted_at IS NULL",
    "t.created_at >= ?",
    "t.created_at <= ?",
    "(t.parent_id IS NULL OR t.parent_id != ?)",
  ];

  if (diaryCategoryIds.length) {
    conditions.push(
      `(t.parent_id IS NULL OR t.parent_id = '' OR t.parent_id NOT IN (${buildInClause(
        diaryCategoryIds,
      )}))`,
    );
    params.push(...diaryCategoryIds);
  }

  const rows = await db.getAllAsync(
    `
      SELECT t.id, t.title, t.content, t.date, t.images, t.color, t.tag_label, t.created_at, t.updated_at
      FROM thoughts t
      WHERE ${conditions.join(" AND ")}
      ORDER BY t.created_at DESC
      LIMIT 12
    `,
    ...params,
  );

  return rows.map((row) => normalizeThoughtRow(row, "thought")).filter(Boolean);
};

const loadThoughtPilesByRange = async (startDate, endDate) => {
  const startMs = startOfLocalDay(startDate);
  const endMs = endOfLocalDay(endDate);

  const rows = await db.getAllAsync(
    `
      SELECT id, title, created_at, updated_at
      FROM thoughts
      WHERE type = 'pile'
        AND deleted_at IS NULL
        AND created_at >= ?
        AND created_at <= ?
        AND title IS NOT NULL
        AND TRIM(title) != ''
        AND title != '.'
        AND title != '无题'
        AND title != '未分类'
      ORDER BY created_at DESC
      LIMIT 12
    `,
    startMs,
    endMs,
  );

  return rows.map(normalizeThoughtPileRow).filter(Boolean);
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
  };
};

/**
 * 回望页时间聚合：保留范围内的日信号计数，并暴露新出现对象。
 * 这里只读取已有表，不制造新的统计实体。
 */
export const getReviewTimelineByRange = async (startDate, endDate) => {
  try {
    const diaryCategoryIds = await getDiaryCategoryIds();
    const [{ thoughts, diaries }, momentsRaw, itemTouches, createdPiles, createdThoughts] = await Promise.all([
      loadThoughtRowsByRange(startDate, endDate, diaryCategoryIds),
      getMomentsByRange(startDate, endDate),
      loadItemTouchesByRange(startDate, endDate),
      loadThoughtPilesByRange(startDate, endDate),
      loadCreatedThoughtsByRange(startDate, endDate, diaryCategoryIds),
    ]);

    const moments = momentsRaw.map(normalizeMomentRow).filter(Boolean);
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

    thoughts.forEach((entry) => {
      if (!daysByDate[entry.date]) return;
      daysByDate[entry.date].thoughts.push(entry);
    });

    diaries.forEach((entry) => {
      if (!daysByDate[entry.date]) return;
      daysByDate[entry.date].diaries.push(entry);
    });

    moments.forEach((entry) => {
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
      createdThoughts,
      createdPiles,
    };
  } catch (error) {
    console.error("getReviewTimelineByRange failed:", error);
    return { days: [], daysByDate: {}, createdThoughts: [], createdPiles: [] };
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

/**
 * 回望页实体聚合：某段时间内新进入的实体，以及回望馆入口计数。
 */
export const getEntityReviewByRange = async (startDate, endDate) => {
  try {
    const startMs = startOfLocalDay(startDate);
    const endMs = endOfLocalDay(endDate);
    const [createdRows, museumCountRow, valueStats] = await Promise.all([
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
      db.getFirstAsync(
        `
          SELECT COUNT(*) as count
          FROM items
          WHERE status = '告别'
            AND deleted_at IS NULL
        `,
      ),
      getEntityValueMuseumStats(),
    ]);

    return {
      createdItems: createdRows.map(normalizeEntityRow),
      touchedItems: [],
      museumItems: [],
      museumCount: museumCountRow?.count || 0,
      valueMuseumCount: valueStats.count || 0,
      valueMuseumTotal: valueStats.totalValue || 0,
      valueMuseumDailyTotal: valueStats.totalDailyValue || 0,
    };
  } catch (error) {
    console.error("getEntityReviewByRange failed:", error);
    return {
      createdItems: [],
      touchedItems: [],
      museumItems: [],
      museumCount: 0,
      valueMuseumCount: 0,
      valueMuseumTotal: 0,
      valueMuseumDailyTotal: 0,
    };
  }
};

export const getIteratedThoughtMuseumItems = async (limit = 80) => {
  try {
    const diaryCategoryIds = await getDiaryCategoryIds();
    const safeLimit = Math.max(1, Number(limit) || 80);
    const { where, params } = buildReviewThoughtConditions("t", diaryCategoryIds);

    const rows = await db.getAllAsync(
      `
        SELECT t.id,
               t.title,
               t.content,
               t.date,
               t.images,
               t.color,
               t.tag_label,
               t.created_at,
               t.updated_at,
               COUNT(tl.id) AS iteration_count,
               MAX(COALESCE(tl.created_at, 0)) AS last_iteration_at,
               MAX(tl.date) AS last_iteration_date
          FROM thoughts t
          JOIN thought_logs tl
            ON tl.thought_id = t.id
         WHERE ${where}
         GROUP BY t.id
         ORDER BY last_iteration_at DESC, t.updated_at DESC, t.created_at DESC
         LIMIT ${safeLimit}
      `,
      ...params,
    );

    return rows.map(normalizeIteratedThoughtRow).filter(Boolean);
  } catch (error) {
    console.error("getIteratedThoughtMuseumItems failed:", error);
    return [];
  }
};

export const getOverduePlanningMuseumItems = async (limit = 80) => {
  try {
    const today = formatDateFromLocalDate(new Date());
    const safeLimit = Math.max(1, Number(limit) || 80);
    const rows = await db.getAllAsync(
      `
        SELECT p.*,
               parent.title AS parent_title,
               parent.type AS parent_type
          FROM plans p
          LEFT JOIN plans parent
            ON parent.id = p.parent_id
           AND parent.deleted_at IS NULL
         WHERE p.deleted_at IS NULL
           AND p.type IN ('goal', 'project', 'habit')
           AND p.end_date IS NOT NULL
           AND TRIM(p.end_date) != ''
           AND LENGTH(p.end_date) = 10
           AND p.end_date < ?
           AND COALESCE(p.status, 'todo') NOT IN ('done', 'farewell', 'completed')
           AND p.title IS NOT NULL
           AND TRIM(p.title) != ''
           AND p.title != '.'
           AND p.title != '无题'
           AND p.title != '未分类'
         ORDER BY p.end_date ASC, p.updated_at DESC, p.created_at DESC
         LIMIT ${safeLimit}
      `,
      today,
    );

    return rows.map((row) => normalizeOverduePlanRow(row, today)).filter(Boolean);
  } catch (error) {
    console.error("getOverduePlanningMuseumItems failed:", error);
    return [];
  }
};

export const getReviewMuseumStats = async () => {
  try {
    const diaryCategoryIds = await getDiaryCategoryIds();
    const today = formatDateFromLocalDate(new Date());
    const { where, params } = buildReviewThoughtConditions("t", diaryCategoryIds);

    const [thoughtRow, planningRow] = await Promise.all([
      db.getFirstAsync(
        `
          SELECT COUNT(*) AS count,
                 COALESCE(SUM(iteration_count), 0) AS total_iterations
            FROM (
              SELECT t.id,
                     COUNT(tl.id) AS iteration_count
                FROM thoughts t
                JOIN thought_logs tl
                  ON tl.thought_id = t.id
               WHERE ${where}
               GROUP BY t.id
            ) iterated
        `,
        ...params,
      ),
      db.getFirstAsync(
        `
          SELECT COUNT(*) AS count
            FROM plans p
           WHERE p.deleted_at IS NULL
             AND p.type IN ('goal', 'project', 'habit')
             AND p.end_date IS NOT NULL
             AND TRIM(p.end_date) != ''
             AND LENGTH(p.end_date) = 10
             AND p.end_date < ?
             AND COALESCE(p.status, 'todo') NOT IN ('done', 'farewell', 'completed')
             AND p.title IS NOT NULL
             AND TRIM(p.title) != ''
             AND p.title != '.'
             AND p.title != '无题'
             AND p.title != '未分类'
        `,
        today,
      ),
    ]);

    return {
      iteratedThoughtCount: thoughtRow?.count || 0,
      thoughtIterationCount: thoughtRow?.total_iterations || 0,
      overduePlanningCount: planningRow?.count || 0,
    };
  } catch (error) {
    console.error("getReviewMuseumStats failed:", error);
    return {
      iteratedThoughtCount: 0,
      thoughtIterationCount: 0,
      overduePlanningCount: 0,
    };
  }
};
