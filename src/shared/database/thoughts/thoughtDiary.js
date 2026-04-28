import { db } from "../core";
import { hardDeleteThoughtTree } from "../lifecycleCleanup";

import { deleteThought } from "./thoughtCrud";
import {
  getDiaryCategoryIds,
  hasMeaningfulMarkdownContent,
  safeParseImages,
} from "./thoughtsShared";

const buildInClause = (ids) => ids.map(() => "?").join(", ");

const loadDiaryThoughtRows = async ({
  select,
  dateStr = null,
  startDate = null,
  endDate = null,
  groupBy = null,
  orderBy = "t.date DESC, t.created_at DESC",
  limit = null,
}) => {
  const diaryCategoryIds = await getDiaryCategoryIds();
  if (!diaryCategoryIds.length) {
    return [];
  }

  const params = [...diaryCategoryIds];
  const conditions = [
    `t.parent_id IN (${buildInClause(diaryCategoryIds)})`,
    "t.type = 'thought'",
    "t.deleted_at IS NULL",
  ];

  if (dateStr) {
    conditions.push("t.date = ?");
    params.push(dateStr);
  }

  if (startDate && endDate) {
    conditions.push("t.date >= ?");
    conditions.push("t.date <= ?");
    params.push(startDate, endDate);
  }

  const sql = `
    SELECT ${select}
    FROM thoughts t
    WHERE ${conditions.join(" AND ")}
    ${groupBy ? `GROUP BY ${groupBy}` : ""}
    ORDER BY ${orderBy}
    ${limit ? `LIMIT ${limit}` : ""}
  `;
  return db.getAllAsync(sql, ...params);
};

const loadNonDiaryThoughtRows = async ({
  select,
  dateStr = null,
  startDate = null,
  endDate = null,
  groupBy = null,
  orderBy = "t.created_at DESC",
  limit = null,
}) => {
  const diaryCategoryIds = await getDiaryCategoryIds();
  const params = [];
  const conditions = ["t.type = 'thought'", "t.deleted_at IS NULL"];

  if (dateStr) {
    conditions.push("t.date = ?");
    params.push(dateStr);
  }

  if (startDate && endDate) {
    conditions.push("t.date >= ?");
    conditions.push("t.date <= ?");
    params.push(startDate, endDate);
  }

  if (diaryCategoryIds.length) {
    conditions.push(
      `(t.parent_id IS NULL OR t.parent_id NOT IN (${buildInClause(diaryCategoryIds)}))`,
    );
    params.push(...diaryCategoryIds);
  }

  const sql = `
    SELECT ${select}
    FROM thoughts t
    WHERE ${conditions.join(" AND ")}
    ${groupBy ? `GROUP BY ${groupBy}` : ""}
    ORDER BY ${orderBy}
    ${limit ? `LIMIT ${limit}` : ""}
  `;
  return db.getAllAsync(sql, ...params);
};

export const getDiaries = async () => {
  try {
    const diaries = await loadDiaryThoughtRows({
      select: "t.*",
      orderBy: "t.date DESC, t.created_at DESC",
    });
    if (!diaries.length) {
      return [];
    }

    const diaryIds = diaries.map((diary) => String(diary.id));
    const diaryPlaceholders = buildInClause(diaryIds);

    const linkedItemMentions = await db.getAllAsync(`
      SELECT l.source_id as diary_id, l.target_id as item_id, i.title as item_title, i.image as item_image, 'item' as type
      FROM links l
      JOIN items i ON l.target_id = i.id
      WHERE l.source_type = 'thought'
        AND l.link_origin = 'mention'
        AND l.target_type = 'item'
        AND l.source_id IN (${diaryPlaceholders})
    `, ...diaryIds);

    const thoughtMentions = await db.getAllAsync(`
      SELECT l.source_id as diary_id, l.target_id as item_id, t.title as item_title, NULL as item_image, 'thought' as type
      FROM links l
      JOIN thoughts t ON l.target_id = t.id
      WHERE l.source_type = 'thought'
        AND l.link_origin = 'mention'
        AND l.target_type = 'thought'
        AND l.source_id IN (${diaryPlaceholders})
        AND t.deleted_at IS NULL
    `, ...diaryIds);

    const allMentionsRaw = [...linkedItemMentions, ...thoughtMentions];

    return diaries.map((diary) => {
      const diaryId = String(diary.id);
      const myMentions = allMentionsRaw.filter(
        (mention) => String(mention.diary_id) === diaryId,
      );
      const uniqueMentions = [];
      const seen = new Set();

      for (const mention of myMentions) {
        const key = `${mention.type}:${mention.item_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueMentions.push(mention);
        }
      }

      return {
        ...diary,
        images: safeParseImages(diary.images),
        mentions: uniqueMentions,
      };
    });
  } catch (e) {
    console.error("Error getting diaries:", e);
    return [];
  }
};

export const deleteDiary = async (id) => {
  return deleteThought(id);
};

const getFirstLeafDiaryCategory = async () => {
  const findFirstLeaf = async (parentId) => {
    const firstChild = await db.getFirstAsync(
      "SELECT id FROM categories WHERE parent_id = ? AND domain = 'thought' ORDER BY display_order ASC LIMIT 1",
      parentId,
    );
    if (!firstChild) return parentId;
    return findFirstLeaf(firstChild.id);
  };
  return findFirstLeaf("cat_thought_diary");
};

const resolveDiaryTitle = (date, fallbackTitle) =>
  date || fallbackTitle || "日记";

const resolveDiaryIdForSave = async (id, date) => {
  if (date) {
    const [existingForDate] = await loadDiaryThoughtRows({
      select: "t.id",
      dateStr: date,
      orderBy: "t.updated_at DESC, t.created_at DESC",
      limit: 1,
    });
    if (existingForDate?.id) {
      return existingForDate.id;
    }
  }

  if (id) {
    const existing = await db.getFirstAsync(
      "SELECT id FROM thoughts WHERE id = ? AND deleted_at IS NULL",
      id,
    );
    if (existing?.id) {
      return existing.id;
    }
  }

  return null;
};

export const saveDiaryToThoughtsPile = async (diaryItem) => {
  try {
    const {
      id,
      title,
      content,
      date,
      images = [],
      color,
      tag_label: rawTagLabel,
      tagLabel: camelTagLabel,
    } = diaryItem;
    const tagLabel = rawTagLabel ?? camelTagLabel ?? null;
    const hasContent = hasMeaningfulMarkdownContent(content);
    const diaryTitle = resolveDiaryTitle(date, title);

    if (!hasContent && id) {
      const existing = await db.getFirstAsync("SELECT id FROM thoughts WHERE id = ?", id);
      if (existing) {
        await hardDeleteThoughtTree(db, id);
      }
      return null;
    }
    if (!hasContent) return null;

    const targetCategoryId = await getFirstLeafDiaryCategory();
    const imagesJson = JSON.stringify(images);
    const now = Date.now();
    const targetDiaryId = await resolveDiaryIdForSave(id, date);

    if (targetDiaryId) {
      await db.runAsync(
        "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, color = ?, tag_label = ?, parent_id = ?, updated_at = ? WHERE id = ?",
        diaryTitle,
        content,
        date,
        imagesJson,
        color || null,
        tagLabel || null,
        targetCategoryId,
        now,
        targetDiaryId,
      );
      return targetDiaryId;
    }

    const newId = id || now.toString();
    await db.runAsync(
      "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, color, tag_label, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      newId,
      diaryTitle,
      content,
      date,
      imagesJson,
      "seed",
      "thought",
      targetCategoryId,
      color || null,
      tagLabel || null,
      now,
      now,
    );
    return newId;
  } catch (e) {
    console.error("saveDiaryToThoughtsPile failed:", e);
    return null;
  }
};

export const getTodayDiaryFromPile = async (dateStr) => {
  try {
    const diaries = await loadDiaryThoughtRows({
      select: "t.*",
      dateStr,
      orderBy: "t.updated_at DESC",
      limit: 1,
    });
    if (!diaries.length) {
      return null;
    }

    const [diary] = diaries;
    return {
      ...diary,
      images: safeParseImages(diary.images),
    };
  } catch (e) {
    console.error("getTodayDiaryFromPile failed:", e);
    return null;
  }
};

export const getThoughtsAndDiariesByDate = async (dateStr) => {
  try {
    const [thoughts, diaries] = await Promise.all([
      loadNonDiaryThoughtRows({
        select: "t.id, t.title, t.content, t.date, t.images, t.color, t.created_at",
        dateStr,
        orderBy: "t.created_at DESC",
        limit: 5,
      }),
      loadDiaryThoughtRows({
        select: "t.id, t.title, t.content, t.date, t.images, 'diary' as source",
        dateStr,
        orderBy: "t.created_at DESC",
        limit: 5,
      }),
    ]);

    return {
      thoughts: thoughts.map((thought) => ({
        ...thought,
        images: safeParseImages(thought.images),
      })),
      diaries: diaries.map((diary) => ({
        ...diary,
        images: safeParseImages(diary.images),
      })),
    };
  } catch (e) {
    console.error("getThoughtsAndDiariesByDate failed:", e);
    return { thoughts: [], diaries: [] };
  }
};
