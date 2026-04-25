import { db } from "../core";

import { safeParseImages } from "./thoughtsShared";

export const addThoughtLog = async (
  entityId,
  title,
  content,
  date,
  images = [],
) => {
  try {
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2) + Date.now().toString(36);
    const now = Date.now();

    await db.runAsync(
      "INSERT INTO thought_logs (id, thought_id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      entityId,
      title,
      content,
      date,
      JSON.stringify(images),
      now,
    );
    return {
      id,
      thought_id: entityId,
      title,
      content,
      date,
      images,
      created_at: now,
    };
  } catch (e) {
    console.error("addThoughtLog failed:", e);
    return null;
  }
};

export const getThoughtLogs = async (thoughtId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thought_logs WHERE thought_id = ? ORDER BY date DESC, created_at DESC",
      thoughtId,
    );
    return result.map((log) => ({
      ...log,
      images: safeParseImages(log.images),
    }));
  } catch (e) {
    console.error("Error getting thought logs:", e);
    return [];
  }
};

export const deleteThoughtLog = async (logId) => {
  try {
    await db.runAsync("DELETE FROM thought_logs WHERE id = ?", logId);
    return true;
  } catch (e) {
    console.error("Error deleting thought log:", e);
    return false;
  }
};
