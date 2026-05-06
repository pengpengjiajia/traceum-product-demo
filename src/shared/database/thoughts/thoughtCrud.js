import { generateId } from "@shared/utils/idGen";

import { db } from "../core";

export const insertThought = async (
  title,
  content,
  date,
  images = [],
  status = "seed",
  type = "thought",
  parentId = null,
  color = null,
  tagLabel = null,
) => {
  const id = generateId();
  const now = Date.now();
  await db.runAsync(
    "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, color, tag_label, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    title,
    content,
    date,
    JSON.stringify(images),
    status,
    type,
    parentId,
    color,
    tagLabel,
    now,
    now,
  );
  return id;
};

export const updateThought = async (
  id,
  title,
  content,
  date,
  images = [],
  status = "seed",
  color = null,
  tagLabel,
) => {
  const now = Date.now();
  if (tagLabel === undefined) {
    await db.runAsync(
      "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, status = ?, color = ?, updated_at = ? WHERE id = ?",
      title,
      content,
      date,
      JSON.stringify(images),
      status,
      color,
      now,
      id,
    );
    return;
  }

  await db.runAsync(
    "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, status = ?, color = ?, tag_label = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    date,
    JSON.stringify(images),
    status,
    color,
    tagLabel,
    now,
    id,
  );
};

export const updateThoughtTitle = async (id, title) => {
  const now = Date.now();
  await db.runAsync(
    "UPDATE thoughts SET title = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL",
    title,
    now,
    id,
  );
};

export const createThoughtPile = async (title, parentId = null) => {
  const id = generateId();
  const now = Date.now();
  await db.runAsync(
    "INSERT INTO thoughts (id, title, type, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    id,
    title,
    "pile",
    parentId,
    now,
    now,
  );
  return id;
};

export const updateThoughtsParent = async (thoughtIds, parentId) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  const placeholders = thoughtIds.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE thoughts SET parent_id = ?, updated_at = ? WHERE id IN (${placeholders})`,
    parentId,
    now,
    ...thoughtIds,
  );
};

export const toggleThoughtPin = async (thoughtIds, isPinned) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  const isPinnedInt = isPinned ? 1 : 0;
  const placeholders = thoughtIds.map(() => "?").join(",");
  await db.runAsync(
    `UPDATE thoughts SET is_pinned = ?, updated_at = ? WHERE id IN (${placeholders})`,
    isPinnedInt,
    now,
    ...thoughtIds,
  );
};

export const deleteThought = async (id) => {
  try {
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      await db.runAsync("UPDATE thoughts SET deleted_at = ? WHERE parent_id = ?", now, id);
      await db.runAsync("UPDATE thoughts SET deleted_at = ? WHERE id = ?", now, id);
    });
    return true;
  } catch (e) {
    console.error("deleteThought failed:", e);
    return false;
  }
};

export const getThought = async (id) => {
  try {
    return await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE id = ? AND deleted_at IS NULL",
      id,
    );
  } catch (e) {
    console.error("Error getting thought:", e);
    return null;
  }
};
