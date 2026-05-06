const EMPTY_TITLE_VALUES = new Set(["", ".", "无题", "未分类"]);

const cleanTitle = (value) => {
  const title = String(value || "").trim();
  return EMPTY_TITLE_VALUES.has(title) ? null : title;
};

const getTimestamp = (entry) =>
  Number(entry?.createdAt || entry?.updatedAt || entry?.created_at || entry?.updated_at || 0) || 0;

const sortByCreatedDesc = (a, b) =>
  getTimestamp(b) - getTimestamp(a) || String(b?.date || "").localeCompare(String(a?.date || ""));

const uniqueById = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = String(item?.id || item?.title || "");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const normalizeTitleOnly = (entry, fallbackTitle) => {
  const title = cleanTitle(entry?.title) || cleanTitle(entry?.contentExcerpt) || fallbackTitle;
  if (!title) return null;

  return {
    id: entry?.id,
    title,
    date: entry?.date || null,
    createdAt: getTimestamp(entry),
  };
};

export const buildReviewNewArrivals = ({ createdThoughts, createdPiles, entityReview }) => {
  const thoughts = uniqueById(
    (createdThoughts || [])
      .map((entry) => normalizeTitleOnly(entry, "未命名想法"))
      .filter(Boolean)
      .sort(sortByCreatedDesc),
  );

  const piles = uniqueById(
    (createdPiles || [])
      .map((entry) => normalizeTitleOnly(entry, "未命名想法堆"))
      .filter(Boolean)
      .sort(sortByCreatedDesc),
  );

  const entities = uniqueById(
    (entityReview?.createdItems || [])
      .map((entry) => normalizeTitleOnly(entry, "未命名实体"))
      .filter(Boolean)
      .sort(sortByCreatedDesc),
  );

  return { thoughts, piles, entities };
};

// Metro fast refresh can temporarily keep the previous ReviewTimeline module
// while this model file has already updated. Keep these no-op exports so stale
// callers fail closed instead of crashing the whole Review page.
export const buildPlanningProgress = () => [];
export const flattenTextRecords = () => [];
export const getMomentMeta = () => "";
