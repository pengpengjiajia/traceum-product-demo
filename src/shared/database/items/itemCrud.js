import { generateId } from "@shared/utils/idGen";
import { getTodayDate } from "@shared/utils/date";

import { db } from "../core";
import { createManualLink } from "../links";
import { insertThought } from "../thoughts";
import {
  normalizeWarehouseCategoryId,
  resolveUncategorizedSince,
} from "../categories";

import { getNextDisplayOrderForCategory, resolveItemImage } from "./itemShared";

const hasDefinedOwnProperty = (source, key) =>
  Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined;

const pickValue = (source, currentRecord, sourceKey, recordKey, fallback = null) =>
  hasDefinedOwnProperty(source, sourceKey)
    ? source[sourceKey]
    : currentRecord?.[recordKey] ?? fallback;

const pickJsonValue = (source, currentRecord, sourceKey, recordKey) =>
  hasDefinedOwnProperty(source, sourceKey)
    ? JSON.stringify(source[sourceKey] || [])
    : currentRecord?.[recordKey] || "[]";

export const insertItem = async (categoryId, item) => {
  const rawCategoryId = item.categoryId !== undefined ? item.categoryId : categoryId;
  const finalCategoryId = normalizeWarehouseCategoryId(rawCategoryId);
  const now = Date.now();
  const nextOrder = await getNextDisplayOrderForCategory(finalCategoryId);

  const id = item.id || generateId();
  const isStack = item.isStack ? 1 : 0;
  const image = resolveItemImage(item);
  const uncategorizedSince = resolveUncategorizedSince({
    nextCategoryId: finalCategoryId,
    now,
  });

  const bioList = item.biography || [];
  for (const note of bioList) {
    if (!note.content) continue;

    const thoughtId = await insertThought(
      note.title || "实体小记",
      note.content,
      note.date || getTodayDate(),
      note.images,
    );
    await createManualLink(thoughtId, "thought", id, "item");
  }

  await db.runAsync(
    `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties, detail_template_id, uncategorized_since)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    finalCategoryId,
    null,
    item.title,
    item.subtitle || "",
    image,
    item.date,
    item.price,
    item.status,
    isStack,
    "[]",
    now,
    item.dustyDate || null,
    nextOrder,
    item.purchaseReason || "",
    item.expectedValue || "",
    JSON.stringify(item.purchaseTags || []),
    JSON.stringify(item.expectedTags || []),
    JSON.stringify(item.customFields || []),
    JSON.stringify(item.basicProperties || []),
    item.detailTemplateId || null,
    uncategorizedSince,
  );

  return id;
};

export const updateItem = async (item) => {
  const now = Date.now();
  const currentItem = await db.getFirstAsync(
    "SELECT * FROM items WHERE id = ?",
    item.id,
  );

  if (!currentItem) {
    throw new Error(`updateItem failed: item not found (${item.id})`);
  }

  const rawCategoryId = hasDefinedOwnProperty(item, "categoryId")
    ? item.categoryId
    : currentItem.category_id;
  const nextCategoryId = normalizeWarehouseCategoryId(rawCategoryId);
  const nextUncategorizedSince = resolveUncategorizedSince({
    previousCategoryId: currentItem.category_id,
    previousUncategorizedSince: currentItem.uncategorized_since,
    nextCategoryId,
    now,
  });
  const nextImage = resolveItemImage(item, currentItem.image || null);

  await db.runAsync(
    `UPDATE items SET title = ?, subtitle = ?, image = ?, date = ?, price = ?, status = ?, biography = ?, dusty_date = ?, purchase_reason = ?, expected_value = ?, purchase_tags = ?, expected_tags = ?, custom_fields = ?, basic_properties = ?, detail_template_id = ?, category_id = ?, uncategorized_since = ?, updated_at = ? WHERE id = ?`,
    pickValue(item, currentItem, "title", "title", ""),
    pickValue(item, currentItem, "subtitle", "subtitle", "") || "",
    nextImage,
    pickValue(item, currentItem, "date", "date", ""),
    pickValue(item, currentItem, "price", "price", ""),
    pickValue(item, currentItem, "status", "status", null),
    pickJsonValue(item, currentItem, "biography", "biography"),
    pickValue(item, currentItem, "dustyDate", "dusty_date", null),
    pickValue(item, currentItem, "purchaseReason", "purchase_reason", "") || "",
    pickValue(item, currentItem, "expectedValue", "expected_value", "") || "",
    pickJsonValue(item, currentItem, "purchaseTags", "purchase_tags"),
    pickJsonValue(item, currentItem, "expectedTags", "expected_tags"),
    pickJsonValue(item, currentItem, "customFields", "custom_fields"),
    pickJsonValue(item, currentItem, "basicProperties", "basic_properties"),
    pickValue(item, currentItem, "detailTemplateId", "detail_template_id", null),
    nextCategoryId,
    nextUncategorizedSince,
    now,
    item.id,
  );
};

export const deleteItem = async (id) => {
  try {
    const now = Date.now();
    await db.runAsync("UPDATE items SET deleted_at = ? WHERE parent_id = ?", now, id);
    await db.runAsync("UPDATE items SET deleted_at = ? WHERE id = ?", now, id);
    return true;
  } catch (e) {
    console.error("deleteItem failed:", e);
    return false;
  }
};

export const deleteItems = async (ids) => {
  if (!ids || ids.length === 0) return true;
  try {
    const now = Date.now();
    await db.withTransactionAsync(async () => {
      for (const id of ids) {
        await db.runAsync("UPDATE items SET deleted_at = ? WHERE parent_id = ?", now, id);
        await db.runAsync("UPDATE items SET deleted_at = ? WHERE id = ?", now, id);
      }
    });
    return true;
  } catch (e) {
    console.error("deleteItems failed:", e);
    return false;
  }
};

export const toggleItemsPin = async (itemIds, isPinned) => {
  if (!itemIds || itemIds.length === 0) return;
  const pinValue = isPinned ? 1 : 0;
  try {
    const placeholders = itemIds.map(() => "?").join(",");
    await db.runAsync(
      `UPDATE items SET is_pinned = ?, updated_at = ? WHERE id IN (${placeholders})`,
      pinValue,
      Date.now(),
      ...itemIds,
    );
  } catch (e) {
    console.error("toggleItemsPin failed:", e);
  }
};
