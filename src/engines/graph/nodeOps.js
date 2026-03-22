/**
 * nodeOps.js — 节点 CRUD 操作
 *
 * 职责：创建/查找/搜索/删除节点（跨 thoughts + items 表）
 */

import { db } from "@shared/database/core";
import { insertThought } from "@shared/database/thoughts";

export const getOrCreateNode = async (title, type = "thought") => {
  try {
    // ==================== 实体 (item) 类型 ====================
    if (type === "item") {
      // 1. 先查找已有实体
      const existingItem = await db.getFirstAsync(
        "SELECT * FROM items WHERE title = ?",
        title,
      );
      if (existingItem) {
        return { ...existingItem, type: "item" };
      }

      // 2. 获取或创建"未分类"分类
      let defaultCategory = await db.getFirstAsync(
        "SELECT * FROM categories WHERE title = '未分类'",
      );
      if (!defaultCategory) {
        const catId = Date.now().toString();
        await db.runAsync(
          "INSERT INTO categories (id, title, type) VALUES (?, ?, ?)",
          catId,
          "未分类",
          "single",
        );
        defaultCategory = { id: catId };
      }

      // 3. 创建新实体
      const itemId = Date.now().toString();
      const dateStr = new Date().toISOString().split("T")[0];
      await db.runAsync(
        `INSERT INTO items (id, category_id, title, image, date, price, status, is_stack, biography, created_at, display_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        itemId,
        defaultCategory.id,
        title,
        null,
        dateStr,
        null,
        "正在使用",
        0,
        "[]",
        Date.now(),
        0,
      );
      return { id: itemId, title, type: "item" };
    }

    // ==================== 想法 (thought) 类型 ====================
    // 1. Check if exists in THOUGHTS
    const existing = await db.getFirstAsync(
      "SELECT * FROM thoughts WHERE title = ?",
      title,
    );
    if (existing) {
      return { ...existing, type: "thought" };
    }

    // 2. Create if not (Insert into THOUGHTS)
    const now = Date.now();
    const dateStr = new Date().toISOString().split("T")[0];
    const id = await insertThought(title, "", dateStr, []);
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
    let query =
      `SELECT *, (SELECT COUNT(*) FROM thoughts t2 WHERE t2.parent_id = thoughts.id) as child_count,
       (SELECT COUNT(*) FROM thought_logs tl WHERE tl.thought_id = thoughts.id) AS log_count,
       (SELECT COUNT(*) FROM links l WHERE l.target_id = thoughts.id) AS backlink_count
       FROM thoughts`;
    const params = [];

    if (parentId !== undefined) {
      if (parentId === null) {
        query += ' WHERE (parent_id IS NULL OR parent_id = "")';
      } else {
        query += " WHERE parent_id = ?";
        params.push(parentId);
      }
    }

    // 1. Fetch Thoughts
    const thoughts = await db.getAllAsync(query, params);
    // Use stored type or default to 'thought'
    const tNodes = thoughts.map((t) => ({ ...t, type: t.type || "thought" }));

    // 2. Fetch Diaries (Treat as Nodes)
    let dNodes = [];
    if (parentId === undefined || parentId === null) {
      const diaries = await db.getAllAsync("SELECT * FROM diaries");
      dNodes = diaries.map((d) => ({
        id: String(d.id),
        title: d.title || `日记 ${d.date}`,
        content: d.content,
        updated_at: d.created_at,
        status: "diary",
        type: "diary",
      }));
    }

    // 3. Merge and Sort
    return [...tNodes, ...dNodes].sort((a, b) => {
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
    // UNION search: Thoughts + Items + Plans + Stages + Categories
    const sql = `
            SELECT id, title, 'thought' as type, NULL as subtype FROM thoughts WHERE title LIKE ? 
            UNION 
            SELECT id, title, 'item' as type, NULL as subtype FROM items WHERE title LIKE ?
            UNION
            SELECT id, title, 'plan' as type, type as subtype FROM plans WHERE title LIKE ?
            UNION
            SELECT id, title, 'stage' as type, NULL as subtype FROM stages WHERE title LIKE ?
            UNION
            SELECT id, title, 'category' as type, NULL as subtype FROM categories WHERE title LIKE ?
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
    // 1. Get Node/Thought Title (Check both tables)
    let title = null;
    let node = await db.getFirstAsync("SELECT title FROM nodes WHERE id = ?", [
      id,
    ]);
    if (!node) {
      node = await db.getFirstAsync("SELECT title FROM thoughts WHERE id = ?", [
        id,
      ]);
    }
    if (node) title = node.title;

    if (title) {
      // 2. Find and Delete associated Diaries (where title matches)
      const diaries = await db.getAllAsync(
        "SELECT id FROM diaries WHERE title = ?",
        [title],
      );
      for (const d of diaries) {
        await db.runAsync("DELETE FROM diaries WHERE id = ?", [d.id]);
        await db.runAsync("DELETE FROM diary_mentions WHERE diary_id = ?", [
          d.id,
        ]);
      }
    }

    // 3. Delete from BOTH tables to be safe
    await db.runAsync("DELETE FROM nodes WHERE id = ?", [id]);
    await db.runAsync("DELETE FROM thoughts WHERE id = ?", [id]);
    await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", [id]);

    // 4. Delete Links
    await db.runAsync(
      "DELETE FROM links WHERE source_id = ? OR target_id = ?",
      [id, id],
    );

  } catch (e) {
    console.error("Error deleteNode:", e);
    throw e;
  }
};
