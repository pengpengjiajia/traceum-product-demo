import { db } from "../core";
import {
  WAREHOUSE_UNCATEGORIZED_ID,
  isWarehouseUncategorizedCategory,
} from "../categories";

export const getNextDisplayOrderForCategory = async (categoryId) => {
  const maxOrderResult = isWarehouseUncategorizedCategory(categoryId)
    ? await db.getFirstAsync(
        "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ? OR category_id IS NULL",
        WAREHOUSE_UNCATEGORIZED_ID,
      )
    : await db.getFirstAsync(
        "SELECT MAX(display_order) as maxOrder FROM items WHERE category_id = ?",
        categoryId,
      );

  return (maxOrderResult?.maxOrder || 0) + 1;
};

export const safeParseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch (_error) {
    return fallback;
  }
};

export const getItemCustomFields = (item) => {
  const customFields = safeParseJson(item.custom_fields, []);
  if (
    customFields.length === 0 &&
    (item.purchase_reason || (item.purchase_tags && item.purchase_tags !== "[]"))
  ) {
    return [
      {
        id: "field_migrated_purchase",
        title: "购买动机",
        content: item.purchase_reason || "",
        tags: safeParseJson(item.purchase_tags, []),
      },
    ];
  }
  return customFields;
};

const IMAGE_FIELD_ALIASES = ["image", "image_uri", "imageUri"];

export const resolveItemImage = (item, fallback = null) => {
  if (!item) return fallback;

  for (const key of IMAGE_FIELD_ALIASES) {
    if (
      Object.prototype.hasOwnProperty.call(item, key) &&
      item[key] !== undefined
    ) {
      return item[key] || null;
    }
  }

  return fallback;
};

export const mapItemRecord = (item) => ({
  ...item,
  image: resolveItemImage(item),
  isStack: !!item.is_stack,
  biography: safeParseJson(item.biography, []),
  statusHistory: [],
  purchaseReason: item.purchase_reason || "",
  expectedValue: item.expected_value || "",
  purchaseTags: safeParseJson(item.purchase_tags, []),
  expectedTags: safeParseJson(item.expected_tags, []),
  customFields: getItemCustomFields(item),
  basicProperties: safeParseJson(item.basic_properties, []),
  detailTemplateId: item.detail_template_id || null,
});
