import { db } from "./core";
import { getEntityValueMuseumStats } from "./items/itemQueries";
import {
  getDiaryCategoryIds,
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


/**
 * 回望馆实体入口计数：只服务实体价值馆与旧物博物馆。
 */
export const getReviewEntityMuseumStats = async () => {
  try {
    const [museumCountRow, valueStats] = await Promise.all([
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
      museumCount: museumCountRow?.count || 0,
      valueMuseumCount: valueStats.count || 0,
      valueMuseumTotal: valueStats.totalValue || 0,
      valueMuseumDailyTotal: valueStats.totalDailyValue || 0,
    };
  } catch (error) {
    console.error("getReviewEntityMuseumStats failed:", error);
    return {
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
