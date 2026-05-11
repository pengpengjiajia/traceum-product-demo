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
    `NOT EXISTS (
      SELECT 1 FROM links am
       WHERE am.target_id = ${prefix}id
         AND am.target_type = 'thought'
         AND am.link_origin = 'action_moment'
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

const isValidDateString = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));

const normalizeAlbumThoughtTitle = (row) => {
  const rawTitle = String(row?.title || "").trim();
  if (rawTitle && rawTitle !== "." && rawTitle !== "无题") {
    return rawTitle;
  }
  return row?.date || "";
};

const normalizeImageUri = (image) => {
  if (!image) return null;
  if (typeof image === "string") {
    const uri = image.trim();
    return uri || null;
  }
  if (typeof image !== "object") return null;

  const value =
    image.uri ||
    image.url ||
    image.path ||
    image.imageUri ||
    image.localUri ||
    image.source?.uri;
  if (typeof value !== "string") return null;

  const uri = value.trim();
  return uri || null;
};

const extractInlineImageUris = (content) => {
  if (typeof content !== "string" || !content) return [];

  const uris = [];
  const regex = /!\[[^\]]*\]\(([^)]+)\)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const uri = normalizeImageUri(match[1]?.replace(/\s+["'][^"']*["']\s*$/, ""));
    if (uri) uris.push(uri);
  }
  return uris;
};

const hashString = (value) => {
  let hash = 0;
  const text = String(value || "");
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash.toString(36);
};

const resolveAlbumTimelineDate = (row) => {
  if (isValidDateString(row?.date)) return row.date;

  const timestamp = Number(row?.created_at || row?.updated_at || 0);
  if (Number.isFinite(timestamp) && timestamp > 0) {
    const date = new Date(timestamp);
    if (!Number.isNaN(date.getTime())) return formatDateFromLocalDate(date);
  }

  return formatDateFromLocalDate(new Date());
};

const normalizeAlbumThoughtRow = (row) => {
  const bottomImages = safeParseImages(row.images);
  const imageCandidates = [
    ...bottomImages.map((image, index) => ({
      uri: normalizeImageUri(image),
      kind: "bottom",
      sourceIndex: index,
    })),
    ...extractInlineImageUris(row.content).map((uri, index) => ({
      uri,
      kind: "inline",
      sourceIndex: index,
    })),
  ];

  const seen = new Set();
  const images = imageCandidates.filter((image) => {
    if (!image.uri || seen.has(image.uri)) return false;
    seen.add(image.uri);
    return true;
  });

  if (!images.length) return null;

  const date = resolveAlbumTimelineDate(row);
  const displayTitle = normalizeAlbumThoughtTitle(row);
  const thought = {
    id: row.id,
    title: row.title || "",
    content: row.content || "",
    date: row.date || date,
    images: bottomImages,
    type: "thought",
    color: row.color || null,
    tag_label: row.tag_label || null,
    tagLabel: row.tag_label || null,
    parent_id: row.parent_id || null,
    created_at: row.created_at || null,
    updated_at: row.updated_at || null,
  };

  return images.map((image, index) => ({
    id: `${row.id}:${image.kind}:${image.sourceIndex}:${hashString(image.uri)}`,
    uri: image.uri,
    kind: image.kind,
    sourceIndex: image.sourceIndex,
    imageIndex: index,
    thoughtId: row.id,
    thoughtTitle: displayTitle,
    date,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
    thought,
  }));
};

const getAlbumMuseumCandidateRows = async (limit = null) => {
  const limitClause = Number.isInteger(limit) && limit > 0 ? `LIMIT ${limit}` : "";
  return db.getAllAsync(`
    SELECT t.id,
           t.title,
           t.content,
           t.date,
           t.images,
           t.color,
           t.tag_label,
           t.parent_id,
           t.created_at,
           t.updated_at
      FROM thoughts t
     WHERE COALESCE(t.type, 'thought') = 'thought'
       AND t.deleted_at IS NULL
       AND (t.parent_id IS NULL OR t.parent_id != ?)
       AND NOT EXISTS (
         SELECT 1 FROM thoughts board_parent
          WHERE board_parent.id = t.parent_id
            AND board_parent.type = 'board'
       )
       AND (
         (t.images IS NOT NULL AND TRIM(t.images) != '' AND TRIM(t.images) != '[]')
         OR t.content LIKE '%![](%'
         OR t.content LIKE '%!%](%'
       )
     ORDER BY COALESCE(t.date, '') DESC, t.created_at DESC, t.updated_at DESC
     ${limitClause}
  `, CAPSULE_MOMENTS_PARENT_ID);
};

const startOfLocalDay = (dateStr) => toDate(dateStr).getTime();

const endOfLocalDay = (dateStr) => {
  const date = toDate(dateStr);
  date.setHours(23, 59, 59, 999);
  return date.getTime();
};

/**
 * 专注馆选中日痕迹：只在用户点选某一天后查询。
 */
export const getFocusMuseumDayTraces = async (date) => {
  try {
    if (!date) {
      return { date: null, entities: [], thoughts: [] };
    }

    const diaryCategoryIds = await getDiaryCategoryIds();
    const startMs = startOfLocalDay(date);
    const endMs = endOfLocalDay(date);
    const { where, params } = buildReviewThoughtConditions("t", diaryCategoryIds);

    const [entityRows, thoughtRows, actionMomentRows] = await Promise.all([
      db.getAllAsync(
        `
          SELECT id, title, image, status, created_at, updated_at
            FROM items
           WHERE deleted_at IS NULL
             AND created_at >= ?
             AND created_at <= ?
             AND title IS NOT NULL
             AND TRIM(title) != ''
           ORDER BY created_at DESC
           LIMIT 12
        `,
        startMs,
        endMs,
      ),
      db.getAllAsync(
        `
          SELECT t.id, t.title, t.created_at, t.updated_at
            FROM thoughts t
           WHERE ${where}
             AND t.created_at >= ?
             AND t.created_at <= ?
           ORDER BY t.created_at DESC
           LIMIT 12
        `,
        ...params,
        startMs,
        endMs,
      ),
      db.getAllAsync(
        `
          SELECT t.id, t.content, t.created_at,
                 l.source_id AS action_id,
                 p.title AS action_title,
                 p.color_type AS action_color
            FROM links l
            JOIN thoughts t ON l.target_id = t.id
            LEFT JOIN plans p ON p.id = l.source_id
           WHERE l.source_type = 'habit'
             AND l.target_type = 'thought'
             AND l.link_origin = 'action_moment'
             AND t.deleted_at IS NULL
             AND t.date = ?
           ORDER BY t.created_at ASC
           LIMIT 20
        `,
        date,
      ),
    ]);

    return {
      date,
      entities: entityRows
        .map((row) => ({
          id: row.id,
          title: cleanTitle(row.title, null),
          image: row.image || null,
          status: row.status || null,
          createdAt: row.created_at || null,
          updatedAt: row.updated_at || null,
        }))
        .filter((item) => item.title),
      thoughts: thoughtRows
        .map((row) => ({
          id: row.id,
          title: cleanTitle(row.title, null),
          createdAt: row.created_at || null,
          updatedAt: row.updated_at || null,
        }))
        .filter((item) => item.title),
      actionMoments: actionMomentRows.map((row) => ({
        id: row.id,
        content: row.content || "",
        action_id: row.action_id,
        action_title: row.action_title || null,
        action_color: row.action_color || null,
        createdAt: row.created_at || null,
      })),
    };
  } catch (error) {
    console.error("getFocusMuseumDayTraces failed:", error);
    return { date, entities: [], thoughts: [], actionMoments: [] };
  }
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

export const getReviewAlbumMuseumItems = async (limit = 240) => {
  try {
    const safeLimit = Math.min(Math.max(1, Math.floor(Number(limit) || 240)), 1000);
    const rows = await getAlbumMuseumCandidateRows(safeLimit);
    return rows
      .flatMap((row) => normalizeAlbumThoughtRow(row) || [])
      .sort((a, b) => {
        const dateCompare = String(b.date || "").localeCompare(String(a.date || ""));
        if (dateCompare !== 0) return dateCompare;
        return Number(b.createdAt || 0) - Number(a.createdAt || 0);
      });
  } catch (error) {
    console.error("getReviewAlbumMuseumItems failed:", error);
    return [];
  }
};

export const getReviewAlbumMuseumStats = async () => {
  try {
    const rows = await getAlbumMuseumCandidateRows();
    const photos = rows.flatMap((row) => normalizeAlbumThoughtRow(row) || []);
    return {
      photoCount: photos.length,
      thoughtCount: new Set(photos.map((photo) => photo.thoughtId)).size,
    };
  } catch (error) {
    console.error("getReviewAlbumMuseumStats failed:", error);
    return {
      photoCount: 0,
      thoughtCount: 0,
    };
  }
};

export const getReviewMuseumStats = async () => {
  try {
    const diaryCategoryIds = await getDiaryCategoryIds();
    const today = formatDateFromLocalDate(new Date());
    const { where, params } = buildReviewThoughtConditions("t", diaryCategoryIds);

    const [thoughtRow, planningRow, albumStats] = await Promise.all([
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
      getReviewAlbumMuseumStats(),
    ]);

    return {
      iteratedThoughtCount: thoughtRow?.count || 0,
      thoughtIterationCount: thoughtRow?.total_iterations || 0,
      overduePlanningCount: planningRow?.count || 0,
      albumPhotoCount: albumStats?.photoCount || 0,
      albumThoughtCount: albumStats?.thoughtCount || 0,
    };
  } catch (error) {
    console.error("getReviewMuseumStats failed:", error);
    return {
      iteratedThoughtCount: 0,
      thoughtIterationCount: 0,
      overduePlanningCount: 0,
      albumPhotoCount: 0,
      albumThoughtCount: 0,
    };
  }
};
