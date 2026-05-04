import { db } from "../core";

import { mapItemRecord } from "./itemShared";

export const searchItems = async (query) => {
  if (!query || query.trim() === "") {
    return await db.getAllAsync(
      "SELECT id, title, image FROM items WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 50",
    );
  }

  return await db.getAllAsync(
    "SELECT id, title, image FROM items WHERE title LIKE ? AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 20",
    `%${query}%`,
  );
};

export const getItem = async (id) => {
  try {
    const item = await db.getFirstAsync(
      "SELECT * FROM items WHERE id = ? AND deleted_at IS NULL",
      id,
    );
    return item ? mapItemRecord(item) : null;
  } catch (e) {
    console.error("Error getting item:", e);
    return null;
  }
};

export const getActiveItemsForContextPicker = async () => {
  try {
    return await db.getAllAsync(
      `SELECT *
       FROM items
       WHERE deleted_at IS NULL
         AND (status IS NULL OR status NOT IN ('待购买', '告别'))
       ORDER BY display_order ASC, created_at DESC`,
    );
  } catch (e) {
    console.error("getActiveItemsForContextPicker failed:", e);
    return [];
  }
};

export const searchImportableItems = async (query, limit = 50) => {
  try {
    const trimmedQuery = query?.trim();
    const safeLimit = Math.max(1, Number(limit) || 50);
    const sql = trimmedQuery
      ? `SELECT *
         FROM items
         WHERE deleted_at IS NULL
           AND (status IS NULL OR status != '待购买')
           AND title LIKE ?
         ORDER BY created_at DESC
         LIMIT ${safeLimit}`
      : `SELECT *
         FROM items
         WHERE deleted_at IS NULL
           AND (status IS NULL OR status != '待购买')
         ORDER BY created_at DESC
         LIMIT ${safeLimit}`;
    const rows = trimmedQuery
      ? await db.getAllAsync(sql, `%${trimmedQuery}%`)
      : await db.getAllAsync(sql);

    return rows.map(mapItemRecord);
  } catch (e) {
    console.error("searchImportableItems failed:", e);
    return [];
  }
};

export const getFarewellMuseumItems = async () => {
  try {
    const rows = await db.getAllAsync(
      `SELECT *
       FROM items
       WHERE status = '告别'
         AND deleted_at IS NULL`,
    );
    return rows
      .map(mapItemRecord)
      .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  } catch (e) {
    console.error("getFarewellMuseumItems failed:", e);
    return [];
  }
};
