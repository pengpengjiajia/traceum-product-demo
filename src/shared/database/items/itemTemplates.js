import { db } from "../core";

import { safeParseJson } from "./itemShared";

const DEPRECATED_BUILT_IN_DETAIL_TEMPLATE_IDS = ["dt_daily", "dt_electronics", "dt_fashion"];

export const getFieldTemplates = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM field_templates ORDER BY created_at ASC",
    );
    return result.map((template) => ({
      ...template,
      presetTags: safeParseJson(template.preset_tags, []),
    }));
  } catch (e) {
    console.error("getFieldTemplates failed:", e);
    return [];
  }
};

export const insertFieldTemplate = async (title, presetTags = []) => {
  const id =
    "tpl_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
  await db.runAsync(
    "INSERT INTO field_templates (id, title, preset_tags, created_at) VALUES (?, ?, ?, ?)",
    id,
    title,
    JSON.stringify(presetTags),
    Date.now(),
  );
  return id;
};

export const updateFieldTemplate = async (id, title, presetTags = []) => {
  await db.runAsync(
    "UPDATE field_templates SET title = ?, preset_tags = ? WHERE id = ?",
    title,
    JSON.stringify(presetTags),
    id,
  );
};

export const getDetailTemplates = async () => {
  try {
    const result = await db.getAllAsync(
      "SELECT * FROM detail_templates WHERE id NOT IN (?, ?, ?) ORDER BY created_at ASC",
      ...DEPRECATED_BUILT_IN_DETAIL_TEMPLATE_IDS,
    );
    return result.map((template) => ({
      ...template,
      infoFields: safeParseJson(template.info_fields, []),
      customBlocks: safeParseJson(template.custom_blocks, []),
    }));
  } catch (e) {
    console.error("getDetailTemplates failed:", e);
    return [];
  }
};

export const insertDetailTemplate = async (
  name,
  infoFields = [],
  customBlocks = [],
) => {
  const id =
    "dt_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
  await db.runAsync(
    "INSERT INTO detail_templates (id, name, info_fields, custom_blocks, created_at) VALUES (?, ?, ?, ?, ?)",
    id,
    name,
    JSON.stringify(infoFields),
    JSON.stringify(customBlocks),
    Date.now(),
  );
  return id;
};

export const updateDetailTemplate = async (
  id,
  infoFields = [],
  customBlocks = [],
) => {
  await db.runAsync(
    "UPDATE detail_templates SET info_fields = ?, custom_blocks = ? WHERE id = ?",
    JSON.stringify(infoFields),
    JSON.stringify(customBlocks),
    id,
  );
};

export const deleteDetailTemplate = async (id) => {
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM detail_templates WHERE id = ?", id);
    await db.runAsync(
      "UPDATE items SET detail_template_id = NULL WHERE detail_template_id = ?",
      id,
    );
  });
};
