import { db } from "../core";

import { safeParseJson } from "./itemShared";
import { getDiaryCategoryIds } from "../thoughts/thoughtsShared";

export const getMentionsByItemId = async (itemId) => {
  try {
    const diaryCategoryIds = await getDiaryCategoryIds();
    if (!diaryCategoryIds.length) {
      return [];
    }

    const placeholders = diaryCategoryIds.map(() => "?").join(", ");
    const result = await db.getAllAsync(
      `
        SELECT t.id, t.content, t.date, t.images
        FROM links l
        JOIN thoughts t ON l.source_id = t.id
        WHERE l.target_id = ?
          AND l.source_type = 'thought'
          AND l.target_type = 'item'
          AND l.link_origin = 'mention'
          AND t.deleted_at IS NULL
          AND t.type = 'thought'
          AND t.parent_id IN (${placeholders})
        ORDER BY t.date DESC, t.created_at DESC
      `,
      itemId,
      ...diaryCategoryIds,
    );

    return result.map((diary) => ({
      ...diary,
      images: safeParseJson(diary.images, []),
      type: "diary_mention",
    }));
  } catch (e) {
    console.error("Error getting mentions by item:", e);
    return [];
  }
};

export const addItemLog = async (
  itemId,
  actionType,
  relatedId,
  content,
  date,
  images = null,
) => {
  const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
  await db.runAsync(
    "INSERT INTO item_logs (id, item_id, action_type, related_id, content, date, created_at, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    itemId,
    actionType,
    relatedId,
    content,
    date,
    Date.now(),
    images ? JSON.stringify(images) : null,
  );
};

export const getItemLogs = async (itemId) => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM item_logs WHERE item_id = ? AND (action_type IS NULL OR action_type NOT IN ('use', 'action_checkin')) ORDER BY date DESC, created_at DESC",
      itemId,
    );
  } catch (e) {
    console.error("Error getItemLogs:", e);
    return [];
  }
};

export const updateItemLog = async (id, content, date) => {
  await db.runAsync(
    "UPDATE item_logs SET content = ?, date = ? WHERE id = ?",
    content,
    date,
    id,
  );
};

export const deleteItemLog = async (id) => {
  await db.runAsync("DELETE FROM item_logs WHERE id = ?", id);
};

export const getLatestItemNotes = async (itemIds) => {
  if (!itemIds || itemIds.length === 0) return {};
  try {
    const placeholders = itemIds.map(() => "?").join(",");
    const rows = await db.getAllAsync(
      `SELECT l.target_id as item_id, t.title, t.content, t.created_at
       FROM links l
       JOIN thoughts t ON l.source_id = t.id
       WHERE l.target_type = 'item' AND l.link_origin = 'manual'
         AND l.target_id IN (${placeholders})
         AND t.deleted_at IS NULL
         AND t.content IS NOT NULL
         AND TRIM(t.content) != ''
       ORDER BY t.created_at DESC`,
      ...itemIds,
    );

    const notesByItemId = {};
    for (const row of rows) {
      if (!notesByItemId[row.item_id]) {
        notesByItemId[row.item_id] = {
          title: row.title,
          content: row.content,
          created_at: row.created_at,
        };
      }
    }
    return notesByItemId;
  } catch (e) {
    console.error("getLatestItemNotes failed:", e);
    return {};
  }
};
