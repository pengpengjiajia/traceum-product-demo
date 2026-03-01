import { db } from "./core";

export const getDiaries = async () => {
  try {
    // 1. Get Diaries
    const diaries = await db.getAllAsync(
      "SELECT * FROM diaries ORDER BY date DESC, created_at DESC",
    );

    // 2. Get Item Mentions (Legacy)
    const legacyItemMentions = await db.getAllAsync(`
            SELECT dm.diary_id, dm.item_id, i.title as item_title, i.image as item_image, 'item' as type
            FROM diary_mentions dm
            LEFT JOIN items i ON dm.item_id = i.id
        `);

    // 3. Get Linked Items (New System via links table)
    const linkedItemMentions = await db.getAllAsync(`
            SELECT l.source_id as diary_id, l.target_id as item_id, i.title as item_title, i.image as item_image, 'item' as type
            FROM links l
            JOIN items i ON l.target_id = i.id
            WHERE l.source_type = 'diary' AND l.target_type IN ('item', 'item_manual')
        `);

    // 4. Get Linked Thoughts (New System)
    const thoughtMentions = await db.getAllAsync(`
            SELECT l.source_id as diary_id, l.target_id as item_id, t.title as item_title, NULL as item_image, 'thought' as type
            FROM links l
            JOIN thoughts t ON l.target_id = t.id
            WHERE l.source_type = 'diary' AND l.target_type IN ('thought', 'node')
        `);

    const allMentionsRaw = [
      ...legacyItemMentions,
      ...linkedItemMentions,
      ...thoughtMentions,
    ];

    // 5. Attach mentions to diaries (with deduplication)
    const result = diaries.map((diary) => {
      const myMentions = allMentionsRaw.filter((m) => m.diary_id === diary.id);

      // Deduplicate by item_id and type
      const uniqueMentions = [];
      const seen = new Set();
      for (const m of myMentions) {
        const key = `${m.type}:${m.item_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueMentions.push(m);
        }
      }

      return {
        ...diary,
        images: diary.images ? JSON.parse(diary.images) : [],
        mentions: uniqueMentions,
      };
    });

    return result;
  } catch (e) {
    console.error("Error getting diaries:", e);
    return [];
  }
};

export const insertThought = async (
  title,
  content,
  date,
  images = [],
  status = "seed",
  type = "thought",
  parentId = null,
) => {
  const id = Date.now().toString();
  const now = Date.now();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "INSERT INTO thoughts (id, title, content, date, images, status, type, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    title,
    content,
    date,
    imagesJson,
    status,
    type,
    parentId,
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
) => {
  const now = Date.now();
  const imagesJson = JSON.stringify(images);
  await db.runAsync(
    "UPDATE thoughts SET title = ?, content = ?, date = ?, images = ?, status = ?, updated_at = ? WHERE id = ?",
    title,
    content,
    date,
    imagesJson,
    status,
    now,
    id,
  );
};

export const updateThoughtStatus = async (id, status) => {
  const now = Date.now();
  await db.runAsync(
    "UPDATE thoughts SET status = ?, updated_at = ? WHERE id = ?",
    status,
    now,
    id,
  );
};

// 迭代归档：将当前版本的标题+内容存入 thought_logs（通用，支持 thoughts/plans/items/stages）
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
    const imagesJson = JSON.stringify(images);
    const now = Date.now();

    await db.runAsync(
      "INSERT INTO thought_logs (id, thought_id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      entityId,
      title,
      content,
      date,
      imagesJson,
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

export const getThoughts = async (parentId = null) => {
  try {
    let query = "SELECT * FROM thoughts";
    let params = [];

    if (parentId) {
      query += " WHERE parent_id = ?";
      params.push(parentId);
    } else {
      // For root, get items with no parent AND piles
      query += ' WHERE (parent_id IS NULL OR parent_id = "")';
    }

    query += " ORDER BY updated_at DESC";

    const result = await db.getAllAsync(query, params);
    return result;
  } catch (e) {
    console.error("Error getting thoughts:", e);
    return [];
  }
};

export const createThoughtPile = async (title) => {
  const id = Date.now().toString();
  const now = Date.now();
  await db.runAsync(
    "INSERT INTO thoughts (id, title, type, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
    id,
    title,
    "pile",
    now,
    now,
  );
  return id;
};

export const updateThoughtsParent = async (thoughtIds, parentId) => {
  if (!thoughtIds || thoughtIds.length === 0) return;
  const now = Date.now();
  // Simple loop is safer for variable length IN clause if needed, but parameter binding works too
  // For simplicity with expo-sqlite new runAsync:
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

export const getThoughtLogs = async (thoughtId) => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thought_logs WHERE thought_id = ? ORDER BY date DESC, created_at DESC",
      thoughtId,
    );
    return result.map((log) => ({
      ...log,
      images: log.images ? JSON.parse(log.images) : [],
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

export const deleteThought = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
    await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);
  });
};

export const getThought = async (id) => {
  try {
    const thought = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE id = ?",
      id,
    );
    return thought;
  } catch (e) {
    console.error("Error getting thought:", e);
    return null;
  }
};

// --- Neural Link System Functions ---

export const migrateThoughtToDiary = async (
  id,
  title,
  content,
  date,
  images = [],
  mentionedItemIds = [],
  mentionsDetails = null,
) => {
  const imagesJson = JSON.stringify(images);
  try {
    await db.withTransactionAsync(async () => {
      // 1. Get Thought Creation Date
      const thought = await db.getFirstAsync(
        "SELECT created_at FROM thoughts WHERE id = ?",
        id,
      );
      const createdAt = thought ? thought.created_at : Date.now();

      // 2. Insert into Diaries (Preserve ID)
      await db.runAsync(
        "INSERT INTO diaries (id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        id,
        title,
        content,
        date,
        imagesJson,
        createdAt,
      );

      // 3. Insert Mentions
      for (const itemId of mentionedItemIds) {
        await db.runAsync(
          "INSERT INTO diary_mentions (diary_id, item_id) VALUES (?, ?)",
          id,
          itemId,
        );
      }

      // 4. Delete from Thoughts
      await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
      await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);

      // 5. Update Links (Type Migration & Sync)
      // First, migrate any links where this node was the TARGET
      await db.runAsync(
        "UPDATE links SET target_type = ? WHERE target_id = ?",
        "diary",
        id,
      );

      if (mentionsDetails !== null) {
        // If we have explicit new mentions, use them to RESET source links
        // Delete old source links (from Thought era)
        await db.runAsync("DELETE FROM links WHERE source_id = ?", id);

        // Insert new source links (as Diary)
        for (const m of mentionsDetails) {
          const linkId =
            Date.now().toString() + Math.random().toString(36).substring(2, 6);
          await db.runAsync(
            "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            linkId,
            id,
            "diary",
            m.id,
            m.type || "node",
            Date.now(),
          );
        }
      } else {
        // Fallback: Just migrate existing source links to 'diary' type if no new details provided
        await db.runAsync(
          "UPDATE links SET source_type = ? WHERE source_id = ?",
          "diary",
          id,
        );
      }
    });
    return true;
  } catch (e) {
    console.error("Error migrating thought to diary:", e);
    return false;
  }
};

export const getAllThoughts = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM thoughts ORDER BY created_at DESC",
    );
    return result.map((r) => ({
      ...r,
      images: r.images ? JSON.parse(r.images) : [],
    }));
  } catch (e) {
    console.error("getAllThoughts failed:", e);
    return [];
  }
};

export const searchThoughts = async (query) => {
  if (!query || query.trim() === "") {
    return await db.getAllAsync(
      "SELECT * FROM thoughts ORDER BY updated_at DESC LIMIT 50",
    );
  }
  const result = await db.getAllAsync(
    "SELECT * FROM thoughts WHERE title LIKE ? OR content LIKE ? ORDER BY updated_at DESC LIMIT 30",
    `%${query}%`,
    `%${query}%`,
  );
  return result;
};
