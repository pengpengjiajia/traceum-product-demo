/**
 * nodeOps.js — 节点 CRUD 操作
 *
 * 职责：创建/查找/搜索/删除节点（跨 thoughts + items 表）
 */

import { db } from "@shared/database/core";
import { insertThought } from "@shared/database/thoughts";
import { THOUGHT_UNCATEGORIZED_ID } from "@shared/database/categories";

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

      // 2. 确定存储位置：优先放入「未分类」下的第一个叶子子标题
      //    层级规则：内容只存叶子节点
      //    - 若「未分类」有子标题 → 用第一个叶子子标题的真实 category_id
      //    - 若「未分类」无子标题（本身是叶子）→ category_id = NULL
      let targetCategoryId = null;

      // 查询「未分类」下的第一个叶子子标题
      const firstLeafChild = await db.getFirstAsync(
        `SELECT c.* FROM categories c
         WHERE c.parent_id = ?
           AND NOT EXISTS (
             SELECT 1 FROM categories child WHERE child.parent_id = c.id
           )
         ORDER BY c.display_order ASC
         LIMIT 1`,
        THOUGHT_UNCATEGORIZED_ID,
      );

      if (firstLeafChild) {
        targetCategoryId = firstLeafChild.id;
      }

      const itemId = Date.now().toString();
      const dateStr = new Date().toISOString().split("T")[0];
      await db.runAsync(
        `INSERT INTO items (id, category_id, title, image, date, price, status, is_stack, biography, created_at, display_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        itemId,
        targetCategoryId,  // NULL = 未分类根；有值 = 未分类下的第一个叶子子标题
        title,
        null,
        dateStr,
        null,
        null,          // ← status = NULL ：实体无默认状态，用户后续手动添加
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
        query += ` WHERE (parent_id IS NULL OR parent_id = '' OR parent_id = 'cat_thought_uncategorized') AND deleted_at IS NULL
          AND title IS NOT NULL AND TRIM(title) != '' AND title != '\u65e0\u9898' AND title != '\u672a\u5206\u7c7b' AND title != '.'
          AND NOT EXISTS (
            SELECT 1 FROM links l
            WHERE l.source_id = thoughts.id
              AND l.target_type = 'item'
              AND l.link_origin = 'manual'
          )`;
      } else {
        query += " WHERE parent_id = ? AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'";
        params.push(parentId);
      }
    } else {
      query += ' WHERE deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != \'\' AND title != \'无题\' AND title != \'未分类\' AND title != \'.\'';
    }

    // 1. Fetch Thoughts
    const thoughts = await db.getAllAsync(query, params);
    // Use stored type or default to 'thought'
    const tNodes = thoughts.map((t) => ({ ...t, type: t.type || "thought" }));

    // 2. Fetch Diaries (Treat as Nodes)
    let dNodes = [];
    if (parentId === undefined || parentId === null || parentId === 'cat_thought_uncategorized') {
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
            SELECT id, title, 'thought' as type, NULL as subtype FROM thoughts WHERE title LIKE ? AND deleted_at IS NULL AND title IS NOT NULL AND TRIM(title) != '' AND title != '无题' AND title != '未分类' AND title != '.'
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
    // 1. Get Thought Title
    let title = null;
    const node = await db.getFirstAsync("SELECT title FROM thoughts WHERE id = ?", [
      id,
    ]);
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

    // 3. Delete from thoughts table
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
