import { generateId } from "@shared/utils/idGen";

import { db } from "../core";
import { safeParseImages } from "./thoughtsShared";

export const getActionLinkedThoughts = async (dateStr) => {
  try {
    const rows = await db.getAllAsync(
      `SELECT t.id, t.title, t.content, t.date, t.images, t.color, t.created_at,
              l.source_id as action_id
       FROM links l
       JOIN thoughts t ON l.target_id = t.id
       WHERE l.source_type = 'habit'
         AND l.target_type = 'thought'
         AND l.link_origin = 'system'
         AND t.date = ?
       ORDER BY t.created_at ASC`,
      dateStr,
    );

    const map = {};
    rows.forEach((row) => {
      if (!map[row.action_id]) map[row.action_id] = [];
      map[row.action_id].push({
        id: row.id,
        title: row.title,
        content: row.content,
        date: row.date,
        images: safeParseImages(row.images),
        color: row.color,
        created_at: row.created_at,
      });
    });
    return map;
  } catch (e) {
    console.error("getActionLinkedThoughts failed:", e);
    return {};
  }
};

export const createActionThought = async (actionId, dateStr) => {
  try {
    const thoughtId = generateId();
    const now = Date.now();
    const linkId =
      "lnk_" + now.toString(36) + Math.random().toString(36).substring(2, 6);

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO thoughts (id, title, content, date, status, type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        thoughtId,
        "",
        "",
        dateStr,
        "seed",
        "thought",
        now,
        now,
      );

      await db.runAsync(
        `INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        linkId,
        actionId,
        "habit",
        thoughtId,
        "thought",
        "system",
        now,
      );
    });

    return {
      id: thoughtId,
      title: "",
      content: "",
      date: dateStr,
      status: "seed",
      type: "thought",
      created_at: now,
      updated_at: now,
      _linkedActionId: actionId,
    };
  } catch (e) {
    console.error("createActionThought failed:", e);
    return null;
  }
};
