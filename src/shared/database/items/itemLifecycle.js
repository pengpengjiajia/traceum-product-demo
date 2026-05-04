import { db } from "../core";
import { getTodayDate } from "@shared/utils/date";
import { generateId } from "@shared/utils/idGen";
import {
  WAREHOUSE_UNCATEGORIZED_ID,
  normalizeWarehouseCategoryId,
  resolveUncategorizedSince,
} from "../categories";

import { getNextDisplayOrderForCategory, mapItemRecord } from "./itemShared";

const DATE_LABEL = "日期";
const PRICE_LABEL = "价格";
const HISTORICAL_DATE_LABEL = "历史日期";
const HISTORICAL_PRICE_LABEL = "历史价格";
const LEGACY_DATE_LABELS = new Set(["开始日期", "开始使用"]);
const DUSTY_DATE_LABEL = "开始落灰";
const FAREWELL_DATE_LABEL = "告别日期";
const LIFECYCLE_INFO_LABELS = new Set([DUSTY_DATE_LABEL, FAREWELL_DATE_LABEL]);

const safeParseJsonArray = (value) => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_error) {
    return [];
  }
};

const cloneArray = (value) => {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => ({ ...entry }));
};

const normalizePropertyLabel = (label, type) => {
  const trimmedLabel = typeof label === "string" ? label.trim() : "";
  if (type === "date" && LEGACY_DATE_LABELS.has(trimmedLabel)) {
    return DATE_LABEL;
  }
  return trimmedLabel;
};

const isLifecycleProperty = (property) =>
  LIFECYCLE_INFO_LABELS.has(normalizePropertyLabel(property?.label, property?.type || "text"));

const getHistoricalTextLabel = (label, type) => {
  if (type === "date" && (label === DATE_LABEL || LEGACY_DATE_LABELS.has(label))) {
    return HISTORICAL_DATE_LABEL;
  }
  if (type === "price" && label === PRICE_LABEL) {
    return HISTORICAL_PRICE_LABEL;
  }
  return label;
};

const normalizeProperty = (property) => {
  const type = property?.type || "text";
  return {
    ...property,
    id: property?.id || generateId("prop_"),
    type,
    label: normalizePropertyLabel(property?.label, type),
    value: property?.value ?? "",
  };
};

const normalizeProperties = (properties) => {
  let hasCoreDate = false;
  let hasPrice = false;

  return cloneArray(properties)
    .map(normalizeProperty)
    .filter((property) => property.label)
    .map((property) => {
      if (isLifecycleProperty(property)) {
        return property;
      }

      if (property.type === "date") {
        if (!hasCoreDate) {
          hasCoreDate = true;
          return { ...property, label: DATE_LABEL };
        }
        return {
          ...property,
          type: "text",
          label: getHistoricalTextLabel(property.label, property.type),
        };
      }

      if (property.type === "price") {
        if (!hasPrice) {
          hasPrice = true;
          return { ...property, label: PRICE_LABEL };
        }
        return {
          ...property,
          type: "text",
          label: getHistoricalTextLabel(property.label, property.type),
        };
      }

      return property;
    });
};

const resolveSourceProperties = (original, snapshot) => {
  if (Array.isArray(snapshot?.basicProperties)) {
    return normalizeProperties(snapshot.basicProperties);
  }
  return normalizeProperties(safeParseJsonArray(original.basic_properties));
};

const resolveSourceCustomFields = (original, snapshot) => {
  if (Array.isArray(snapshot?.customFields)) {
    return cloneArray(snapshot.customFields);
  }
  return safeParseJsonArray(original.custom_fields);
};

const resolveSourceTemplateId = (original, snapshot) => {
  if (Object.prototype.hasOwnProperty.call(snapshot || {}, "detailTemplateId")) {
    return snapshot.detailTemplateId || null;
  }
  return original.detail_template_id || null;
};

const withFarewellDate = (properties, today) => {
  const nextProperties = normalizeProperties(properties);
  const farewellIndex = nextProperties.findIndex(
    (property) => property.label === FAREWELL_DATE_LABEL,
  );

  if (farewellIndex >= 0) {
    if (!nextProperties[farewellIndex].value) {
      nextProperties[farewellIndex] = {
        ...nextProperties[farewellIndex],
        value: today,
        type: "date",
      };
    }
    return nextProperties;
  }

  return [
    ...nextProperties,
    {
      id: generateId("prop_"),
      label: FAREWELL_DATE_LABEL,
      value: today,
      type: "date",
    },
  ];
};

const buildSuccessorProperties = (properties, today) => {
  const nextProperties = normalizeProperties(properties)
    .filter((property) => !isLifecycleProperty(property))
    .map((property) => {
      const label = normalizePropertyLabel(property.label, property.type);
      return {
        ...property,
        id: generateId("prop_"),
        label,
        value: property.type === "date" && label === DATE_LABEL ? today : "",
      };
    });

  const hasDate = nextProperties.some(
    (property) => property.type === "date" && property.label === DATE_LABEL,
  );
  if (!hasDate) {
    nextProperties.unshift({
      id: generateId("prop_"),
      label: DATE_LABEL,
      value: today,
      type: "date",
    });
  }

  return nextProperties;
};

const deriveDateValue = (properties, fallback = "") =>
  properties.find(
    (property) => property.type === "date" && !isLifecycleProperty(property),
  )?.value ??
  fallback ??
  "";

const derivePriceValue = (properties, fallback = "") =>
  properties.find((property) => property.type === "price")?.value ?? fallback ?? "";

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

export const iterateItem = async (itemId, categoryId, newTitle, snapshot = {}) => {
  try {
    const original = await db.getFirstAsync("SELECT * FROM items WHERE id = ?", itemId);
    if (!original) {
      console.error("[iterateItem] Original item not found:", itemId);
      return null;
    }

    const today = getTodayDate();
    const now = Date.now();
    const sourceProperties = resolveSourceProperties(original, snapshot);
    const originalBasicProperties = withFarewellDate(sourceProperties, today);
    const originalCustomFields = resolveSourceCustomFields(original, snapshot);
    const detailTemplateId = resolveSourceTemplateId(original, snapshot);

    const targetCategory = normalizeWarehouseCategoryId(
      categoryId || original.category_id,
    );
    const nextOrder = await getNextDisplayOrderForCategory(targetCategory);
    const newId = generateId();
    const uncategorizedSince = resolveUncategorizedSince({
      nextCategoryId: targetCategory,
      now,
    });

    const inheritedFields = originalCustomFields.map((field) => ({
      ...field,
      id: generateId("field_"),
      content: "",
    }));
    const newBasicProperties = buildSuccessorProperties(sourceProperties, today);
    const successorDate = deriveDateValue(newBasicProperties, today);
    const successorPrice = derivePriceValue(newBasicProperties);
    const originalDate = deriveDateValue(originalBasicProperties, original.date);
    const originalPrice = derivePriceValue(originalBasicProperties, original.price);

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE items
         SET status = ?, date = ?, price = ?, custom_fields = ?, basic_properties = ?, detail_template_id = ?, updated_at = ?
         WHERE id = ?`,
        "告别",
        originalDate,
        originalPrice,
        JSON.stringify(originalCustomFields),
        JSON.stringify(originalBasicProperties),
        detailTemplateId,
        now,
        itemId,
      );

      await db.runAsync(
        `INSERT INTO items (id, category_id, parent_id, title, subtitle, image, date, price, status, is_stack, biography, created_at, dusty_date, display_order, purchase_reason, expected_value, purchase_tags, expected_tags, custom_fields, basic_properties, detail_template_id, uncategorized_since)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newId,
        targetCategory,
        original.parent_id,
        newTitle || original.title,
        "",
        null,
        successorDate,
        successorPrice,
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
        detailTemplateId,
        uncategorizedSince,
      );

      await db.runAsync(
        "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        generateId(),
        itemId,
        "item",
        newId,
        "item",
        "system",
        now,
      );
    });

    return newId;
  } catch (e) {
    console.error("[iterateItem] Error:", e);
    return null;
  }
};

export const getItemIterationLinks = async (itemId) => {
  try {
    const successor = await db.getFirstAsync(
      `SELECT i.*
       FROM links l JOIN items i ON l.target_id = i.id
       WHERE l.source_id = ?
         AND l.source_type = 'item'
         AND l.target_type = 'item'
         AND l.link_origin = 'system'
         AND i.deleted_at IS NULL`,
      itemId,
    );

    const predecessor = await db.getFirstAsync(
      `SELECT i.*
       FROM links l JOIN items i ON l.source_id = i.id
       WHERE l.target_id = ?
         AND l.source_type = 'item'
         AND l.target_type = 'item'
         AND l.link_origin = 'system'
         AND i.deleted_at IS NULL`,
      itemId,
    );

    return {
      predecessor: predecessor ? mapItemRecord(predecessor) : null,
      successor: successor ? mapItemRecord(successor) : null,
    };
  } catch (e) {
    console.error("getItemIterationLinks error:", e);
    return { predecessor: null, successor: null };
  }
};
