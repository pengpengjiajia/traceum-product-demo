import { db } from "../core";
import { getTodayDate } from "@shared/utils/date";
import {
  WAREHOUSE_UNCATEGORIZED_ID,
  normalizeWarehouseCategoryId,
  resolveUncategorizedSince,
} from "../categories";

import { getNextDisplayOrderForCategory } from "./itemShared";

export const cleanupUnnamedItems = async () => {
  try {
    const targets = await db.getAllAsync(
      `SELECT id
       FROM items
       WHERE deleted_at IS NULL
         AND (title IS NULL OR title = '' OR title = '无名实体' OR title = '名实体')`,
    );
    if (targets.length === 0) return;

    const now = Date.now();
    const ids = targets.map((row) => row.id);
    const placeholders = ids.map(() => "?").join(",");

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE items
         SET deleted_at = ?, updated_at = ?
         WHERE id IN (${placeholders}) AND deleted_at IS NULL`,
        now,
        now,
        ...ids,
      );
      await db.runAsync(
        `UPDATE items
         SET deleted_at = ?, updated_at = ?
         WHERE parent_id IN (${placeholders}) AND deleted_at IS NULL`,
        now,
        now,
        ...ids,
      );
    });
  } catch (e) {
    console.error("cleanupUnnamedItems failed:", e);
  }
};

export const expireUncategorizedItemsToRecycleBin = async (maxAgeDays) => {
  try {
    if (!maxAgeDays || maxAgeDays <= 0) return 0;
    const cutoff = Date.now() - maxAgeDays * 86400000;
    const expired = await db.getAllAsync(
      `SELECT i.id
       FROM items i
       LEFT JOIN categories c ON i.category_id = c.id
       WHERE i.deleted_at IS NULL
         AND i.parent_id IS NULL
         AND i.uncategorized_since IS NOT NULL
         AND i.uncategorized_since <= ?
         AND (
           i.category_id = ?
           OR i.category_id IS NULL
           OR c.id IS NULL
           OR c.title = '未分类'
         )`,
      cutoff,
      WAREHOUSE_UNCATEGORIZED_ID,
    );

    if (!expired.length) return 0;

    const now = Date.now();
    const ids = expired.map((row) => row.id);
    const placeholders = ids.map(() => "?").join(",");
    await db.runAsync(
      `UPDATE items SET deleted_at = ?, updated_at = ? WHERE id IN (${placeholders})`,
      now,
      now,
      ...ids,
    );
    await db.runAsync(
      `UPDATE items SET deleted_at = ?, updated_at = ? WHERE parent_id IN (${placeholders})`,
      now,
      now,
      ...ids,
    );
    return ids.length;
  } catch (e) {
    console.error("expireUncategorizedItemsToRecycleBin failed:", e);
    return 0;
  }
};

export const iterateItem = async (itemId, categoryId, newTitle) => {
  try {
    const original = await db.getFirstAsync("SELECT * FROM items WHERE id = ?", itemId);
    if (!original) {
      console.error("[iterateItem] Original item not found:", itemId);
      return null;
    }

    const today = getTodayDate();
    const now = Date.now();
    let originalBasicProperties = [];
    try {
      originalBasicProperties = original.basic_properties
        ? JSON.parse(original.basic_properties)
        : [];
      if (!Array.isArray(originalBasicProperties)) {
        originalBasicProperties = [];
      }
    } catch {
      originalBasicProperties = [];
    }
    if (!originalBasicProperties.some((property) => property.label === "告别日期")) {
      originalBasicProperties.push({
        id:
          "prop_" +
          Date.now().toString(36) +
          Math.random().toString(36).substring(2, 6),
        label: "告别日期",
        value: today,
        type: "date",
      });
    }
    await db.runAsync(
      "UPDATE items SET status = ?, basic_properties = ?, updated_at = ? WHERE id = ?",
      "告别",
      JSON.stringify(originalBasicProperties),
      now,
      itemId,
    );

    const targetCategory = normalizeWarehouseCategoryId(
      categoryId || original.category_id,
    );
    const nextOrder = await getNextDisplayOrderForCategory(targetCategory);
    const newId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    const uncategorizedSince = resolveUncategorizedSince({
      nextCategoryId: targetCategory,
      now,
    });

    let inheritedFields = [];
    try {
      const originalFields = original.custom_fields
        ? JSON.parse(original.custom_fields)
        : [];
      inheritedFields = originalFields.map((field) => ({
        ...field,
        id:
          "field_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),
        content: "",
      }));
    } catch (_error) {
      inheritedFields = [];
    }

    const newBasicProperties = [
      { id: "prop_date_default", label: "开始使用", value: today, type: "date" },
      { id: "prop_price_default", label: "价格", value: "", type: "price" },
    ];

    await db.runAsync(
      `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties, uncategorized_since)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      newId,
      targetCategory,
      original.parent_id,
      newTitle || original.title,
      "",
      null,
      today,
      "",
      "正在使用",
      0,
      "[]",
      now,
      null,
      nextOrder,
      "",
      "",
      "[]",
      "[]",
      JSON.stringify(inheritedFields),
      JSON.stringify(newBasicProperties),
      uncategorizedSince,
    );

    const linkId = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    await db.runAsync(
      "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      linkId,
      itemId,
      "item",
      newId,
      "item",
      "system",
      now,
    );

    return newId;
  } catch (e) {
    console.error("[iterateItem] Error:", e);
    return null;
  }
};

export const getItemIterationLinks = async (itemId) => {
  try {
    const successor = await db.getFirstAsync(
      `SELECT i.id, i.title, i.image, i.status
       FROM links l JOIN items i ON l.target_id = i.id
       WHERE l.source_id = ?
         AND l.source_type = 'item'
         AND l.target_type = 'item'
         AND l.link_origin = 'system'
         AND i.deleted_at IS NULL`,
      itemId,
    );

    const predecessor = await db.getFirstAsync(
      `SELECT i.id, i.title, i.image, i.status
       FROM links l JOIN items i ON l.source_id = i.id
       WHERE l.target_id = ?
         AND l.source_type = 'item'
         AND l.target_type = 'item'
         AND l.link_origin = 'system'
         AND i.deleted_at IS NULL`,
      itemId,
    );

    return { predecessor: predecessor || null, successor: successor || null };
  } catch (e) {
    console.error("getItemIterationLinks error:", e);
    return { predecessor: null, successor: null };
  }
};
