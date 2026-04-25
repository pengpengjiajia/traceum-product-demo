import { db } from "../core";

export const safeParseImages = (value) => {
  if (!value) return [];
  try {
    return JSON.parse(value);
  } catch (_error) {
    return [];
  }
};

const NON_MEANINGFUL_MARKS_RE =
  /[\s`~!@#$%^&*()_\-+={}\[\]|\\:;"'<>,.?/，。！？；：、（）【】《》“”‘’·…]/g;

const normalizeMarkdownLine = (line) => {
  let normalized = String(line || "").trim();
  if (!normalized) return "";

  if (/^(```+|~~~+)$/.test(normalized)) return "";
  if (/^([-*_]\s*){3,}$/.test(normalized)) return "";
  if (/^[-*+]\s*(?:\[[ xX]\]\s*)?$/.test(normalized)) return "";
  if (/^\d+[.)]\s*$/.test(normalized)) return "";

  normalized = normalized
    .replace(/^#{1,6}\s*/, "")
    .replace(/^>\s*/, "")
    .replace(/^[-*+]\s+(?:\[[ xX]\]\s*)?/, "")
    .replace(/^\d+[.)]\s+/, "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "image")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return "";

  const signal = normalized.replace(NON_MEANINGFUL_MARKS_RE, "").trim();
  return signal ? normalized : "";
};

export const getMeaningfulMarkdownText = (value) => {
  if (typeof value !== "string") return "";

  return value
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map(normalizeMarkdownLine)
    .filter(Boolean)
    .join("\n")
    .trim();
};

export const hasMeaningfulMarkdownContent = (value) =>
  getMeaningfulMarkdownText(value).length > 0;

export const getDiaryCategoryIds = async () => {
  try {
    const rows = await db.getAllAsync(`
      WITH RECURSIVE diary_categories(id) AS (
        SELECT id FROM categories WHERE id = 'cat_thought_diary'
        UNION ALL
        SELECT c.id
        FROM categories c
        JOIN diary_categories dc ON c.parent_id = dc.id
      )
      SELECT id FROM diary_categories
    `);

    return rows.map((row) => String(row.id));
  } catch (error) {
    console.error("getDiaryCategoryIds failed:", error);
    return ["cat_thought_diary"];
  }
};
