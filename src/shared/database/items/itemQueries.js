import { db } from "../core";
import { WAREHOUSE_UNCATEGORIZED_ID } from "../categories";

import { mapItemRecord } from "./itemShared";

const DATE_LABELS = new Set(["日期", "开始日期", "开始使用"]);
const FAREWELL_DATE_LABEL = "告别日期";
const LIFECYCLE_DATE_LABELS = new Set(["开始落灰", FAREWELL_DATE_LABEL]);

const parsePriceValue = (value) => {
  const text = String(value || "").trim();
  if (!text) return null;

  const match = text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;

  const parsed = Number.parseFloat(match[0]);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;

  return /万/.test(text) ? parsed * 10000 : parsed;
};

const getPropertyLabel = (property) =>
  typeof property?.label === "string" ? property.label.trim() : "";

const getPropertyValue = (properties, predicate) =>
  (Array.isArray(properties) ? properties : []).find(predicate)?.value ?? "";

const parseDateValue = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "number") {
    const date = new Date(value);
    date.setHours(0, 0, 0, 0);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const text = String(value).trim();
  const dateParts = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (dateParts) {
    const [, year, month, day] = dateParts;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    if (
      Number.isNaN(date.getTime()) ||
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return null;
    }
    return date;
  }

  const date = new Date(text);
  date.setHours(0, 0, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDateValue = (date) => {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getCoreDateValue = (item) =>
  item.date ||
  getPropertyValue(
    item.basicProperties,
    (property) =>
      (property?.type === "date" &&
        !LIFECYCLE_DATE_LABELS.has(getPropertyLabel(property))) ||
      DATE_LABELS.has(getPropertyLabel(property)),
  );

const getFarewellDateValue = (item) =>
  getPropertyValue(
    item.basicProperties,
    (property) =>
      property?.type === "date" &&
      getPropertyLabel(property) === FAREWELL_DATE_LABEL,
  );

const getPriceRawValue = (item) =>
  item.price ||
  getPropertyValue(
    item.basicProperties,
    (property) =>
      property?.type === "price" ||
      getPropertyLabel(property) === "价格",
  );

const getHeldDays = (startDate, endDate) => {
  if (!startDate || !endDate) return null;
  const diff = endDate.getTime() - startDate.getTime();
  if (diff < 0) return null;
  return Math.floor(diff / 86400000) + 1;
};

const getEndDate = (item) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (item.status !== "告别") return today;
  return parseDateValue(getFarewellDateValue(item)) || today;
};

const normalizeEntityValueItem = (row) => {
  const item = mapItemRecord(row);
  const priceValue = parsePriceValue(getPriceRawValue(item));
  if (!priceValue) return null;
  const startDate = parseDateValue(getCoreDateValue(item));
  if (!startDate) return null;

  const endDate = getEndDate(item);
  const heldDays = getHeldDays(startDate, endDate);
  if (!heldDays) return null;

  return {
    ...item,
    date: item.date || formatDateValue(startDate),
    valueStartDate: formatDateValue(startDate),
    valueEndDate: formatDateValue(endDate),
    priceValue,
    heldDays,
    dailyValue: priceValue / heldDays,
  };
};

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

export const searchWarehouseHomeItems = async (query, limit = 60) => {
  try {
    const trimmedQuery = query?.trim();
    if (!trimmedQuery) return [];

    const safeLimit = Math.max(1, Number(limit) || 60);
    const wildcard = `%${trimmedQuery}%`;
    const rows = await db.getAllAsync(
      `
        SELECT i.*, COUNT(l.id) AS link_count
          FROM items i
          LEFT JOIN links l ON l.target_id = i.id AND l.target_type = 'item'
         WHERE i.deleted_at IS NULL
           AND i.parent_id IS NULL
           AND (i.status IS NULL OR i.status != '告别')
           AND i.title IS NOT NULL
           AND TRIM(i.title) != ''
           AND i.title != '未分类'
           AND i.title != '.'
           AND (
             i.title LIKE ?
             OR i.subtitle LIKE ?
             OR i.biography LIKE ?
             OR i.purchase_reason LIKE ?
             OR i.expected_value LIKE ?
             OR i.custom_fields LIKE ?
             OR i.basic_properties LIKE ?
           )
         GROUP BY i.id
         ORDER BY i.is_pinned DESC, i.created_at DESC
         LIMIT ${safeLimit}
      `,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
      wildcard,
    );

    const results = rows.map((item) => ({
      ...mapItemRecord(item),
      isPinned: !!item.is_pinned,
      parentCategoryId: item.category_id || WAREHOUSE_UNCATEGORIZED_ID,
      linkCount: item.link_count || 0,
    }));

    const stackIds = results
      .filter((item) => item.isStack)
      .map((item) => item.id)
      .filter(Boolean);
    if (stackIds.length === 0) return results;

    const placeholders = stackIds.map(() => "?").join(",");
    const childRows = await db.getAllAsync(
      `SELECT * FROM items WHERE parent_id IN (${placeholders}) AND deleted_at IS NULL`,
      ...stackIds,
    );
    const childrenByParent = new Map();
    childRows.forEach((child) => {
      const parentId = child.parent_id;
      if (!childrenByParent.has(parentId)) {
        childrenByParent.set(parentId, []);
      }
      childrenByParent.get(parentId).push(mapItemRecord(child));
    });

    return results.map((item) =>
      item.isStack
        ? { ...item, children: childrenByParent.get(item.id) || [] }
        : item,
    );
  } catch (e) {
    console.error("searchWarehouseHomeItems failed:", e);
    return [];
  }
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

export const getEntityValueMuseumItems = async () => {
  try {
    const rows = await db.getAllAsync(
      `SELECT *
       FROM items
       WHERE deleted_at IS NULL
         AND (status IS NULL OR status != '待购买')`,
    );
    return rows
      .map(normalizeEntityValueItem)
      .filter(Boolean)
      .sort(
        (a, b) =>
          (b.dailyValue || 0) - (a.dailyValue || 0) ||
          (b.priceValue || 0) - (a.priceValue || 0) ||
          (b.created_at || 0) - (a.created_at || 0),
      );
  } catch (e) {
    console.error("getEntityValueMuseumItems failed:", e);
    return [];
  }
};

export const getEntityValueMuseumStats = async () => {
  const items = await getEntityValueMuseumItems();
  const totalValue = items.reduce((sum, item) => sum + (item.priceValue || 0), 0);
  const totalDailyValue = items.reduce((sum, item) => sum + (item.dailyValue || 0), 0);

  return {
    count: items.length,
    totalValue,
    totalDailyValue,
    averageDailyValue: items.length ? totalDailyValue / items.length : 0,
  };
};
