import { db } from "./core";
import { insertThought } from "./thoughts";
import { insertItem } from "./items";
import { THOUGHT_UNCATEGORIZED_ID, WAREHOUSE_UNCATEGORIZED_ID } from "./categories";
import { getTodayDate } from "@shared/utils/date";

const EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL = `
  AND NOT EXISTS (
    SELECT 1 FROM thoughts board_parent
    WHERE board_parent.id = thoughts.parent_id
      AND board_parent.type = 'board'
  )
`;

export const getOrCreateNode = async (title, type = "thought") => {
  try {
    if (type === "item") {
      const existingItem = await db.getFirstAsync(
        "SELECT * FROM items WHERE title = ? AND deleted_at IS NULL",
        title,
      );
      if (existingItem) {
        return { ...existingItem, type: "item" };
      }

      const itemId = Date.now().toString();
      await insertItem(WAREHOUSE_UNCATEGORIZED_ID, {
        id: itemId,
        title,
        subtitle: "",
        image: null,
        date: getTodayDate(),
        price: null,
        status: null,
        isStack: false,
        dustyDate: null,
        purchaseReason: "",
        expectedValue: "",
        purchaseTags: [],
        expectedTags: [],
        customFields: [],
        basicProperties: [],
        biography: [],
      });
      return { id: itemId, title, type: "item" };
    }

    const existing = await db.getFirstAsync(
      `
        SELECT * FROM thoughts
         WHERE title = ?
           AND deleted_at IS NULL
           AND type = 'thought'
           ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
      `,
      title,
    );
    if (existing) {
      return { ...existing, type: "thought" };
    }

    const now = Date.now();
    const dateStr = getTodayDate();
    const id = await insertThought(
      title,
      "",
      dateStr,
      [],
      "seed",
      "thought",
      THOUGHT_UNCATEGORIZED_ID,
    );
    return {
      id,
      title,
      type: "thought",
      status: "seed",
      created_at: now,
      updated_at: now,
    };
  } catch (e) {
    console.error("Error getOrCreateNode:", e);
    return null;
  }
};

export const getAllPiles = async () => {
  try {
    return await db.getAllAsync(
      "SELECT * FROM thoughts WHERE type = 'pile' ORDER BY is_pinned DESC, title ASC, updated_at DESC",
    );
  } catch (e) {
    console.error("Error getAllPiles:", e);
    return [];
  }
};

export const getAllNodes = async (parentId) => {
  try {
    let query = `SELECT *, (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id) as child_count,
       (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = thoughts.id) AS log_count,
       (SELECT COUNT(*) FROM links l WHERE l.target_id = thoughts.id) AS backlink_count
       FROM thoughts`;
    const params = [];

    if (parentId !== undefined) {
      if (parentId === null) {
        query += ` WHERE (parent_id IS NULL OR parent_id = '' OR parent_id = 'cat_thought_uncategorized') AND deleted_at IS NULL
          AND title IS NOT NULL AND TRIM(title) != '' AND title != '\u65e0\u9898' AND title != '\u672a\u5206\u7c7b' AND title != '.'
          ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
          AND NOT EXISTS (
            SELECT 1 FROM links l
            WHERE l.source_id = thoughts.id
              AND l.target_type = 'item'
              AND l.link_origin = 'manual'
          )`;
      } else {
        query +=
          ` WHERE parent_id = ? AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
            ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}`;
        params.push(parentId);
      }
    } else {
      query +=
        ` WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
          ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}`;
    }

    const thoughts = await db.getAllAsync(query, params);
    return thoughts.map((thought) => ({
      ...thought,
      type: thought.type || "thought",
    })).sort((a, b) => {
      const aPinned = a.is_pinned || 0;
      const bPinned = b.is_pinned || 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return b.updated_at - a.updated_at;
    });
  } catch (e) {
    console.error("Error getAllNodes:", e);
    return [];
  }
};

export const searchNodes = async (query) => {
  try {
    if (!query) return [];
    const sql = `
      SELECT id, title, 'thought' as type, NULL as subtype FROM thoughts WHERE title LIKE ? AND type = 'thought' AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
      ${EXCLUDE_BOARD_PRIVATE_THOUGHTS_SQL}
      UNION
      SELECT id, title, 'item' as type, NULL as subtype FROM items WHERE title LIKE ? AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      UNION
      SELECT id, title, 'plan' as type, type as subtype FROM plans WHERE title LIKE ? AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      UNION
      SELECT id, title, 'stage' as type, NULL as subtype FROM stages WHERE title LIKE ? AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      UNION
      SELECT id, title, 'category' as type, NULL as subtype FROM categories WHERE title LIKE ? AND title IS NOT NULL AND TRIM(title) != '' AND title != '未分类' AND title != '.'
      ORDER BY title ASC
      LIMIT 20
    `;
    const wildcard = `%${query}%`;
    return await db.getAllAsync(
      sql,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
    );
  } catch (e) {
    console.error("Error searchNodes:", e);
    return [];
  }
};

export const deleteNode = async (id) => {
  try {
    await db.runAsync(
      "DELETE FROM board_thought_items WHERE board_id = ? OR thought_id = ?",
      id,
      id,
    );
    const children = await db.getAllAsync(
      "SELECT id FROM thoughts WHERE parent_id = ?",
      id,
    );
    for (const child of children) {
      await db.runAsync("DELETE FROM board_thought_items WHERE thought_id = ?", child.id);
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", child.id);
      await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", child.id);
      await db.runAsync(
        "DELETE FROM links WHERE source_id = ? OR target_id = ?",
        child.id,
        child.id,
      );
    }
    await db.runAsync("DELETE FROM thoughts WHERE parent_id = ?", id);
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
    await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);
    await db.runAsync("DELETE FROM moment_meta WHERE thought_id = ?", id);
    await db.runAsync("DELETE FROM links WHERE source_id = ? OR target_id = ?", id, id);
  } catch (e) {
    console.error("Error deleteNode:", e);
    throw e;
  }
};
