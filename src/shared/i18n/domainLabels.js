const SYSTEM_CATEGORY_LABEL_KEYS = Object.freeze({
  cat_thought_uncategorized: "domain.categories.uncategorized",
  cat_warehouse_uncategorized: "domain.categories.uncategorized",
  cat_thought_diary: "domain.categories.diary",
});

const SOUL_LABEL_KEYS = Object.freeze({
  health: "domain.soul.health",
  life: "domain.soul.life",
  pure: "domain.soul.default",
  default: "domain.soul.default",
  work: "domain.soul.work",
  study: "domain.soul.study",
  relation: "domain.soul.relation",
  creativity: "domain.soul.creativity",
});

const PLAN_TYPE_LABEL_KEYS = Object.freeze({
  goal: "domain.planTypes.goal",
  project: "domain.planTypes.project",
  habit: "domain.planTypes.habit",
});

const NODE_TYPE_LABEL_KEYS = Object.freeze({
  thought: "domain.nodeTypes.thought",
  item: "domain.nodeTypes.entity",
  entity: "domain.nodeTypes.entity",
  goal: "domain.nodeTypes.goal",
  project: "domain.nodeTypes.project",
  habit: "domain.nodeTypes.habit",
  action: "domain.nodeTypes.habit",
  stage: "domain.nodeTypes.stage",
  category: "domain.nodeTypes.category",
});

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6,8}$/;

const normalizeKey = (value) => String(value ?? "").trim();

export function getCategoryDisplayLabel(category, t) {
  const key = SYSTEM_CATEGORY_LABEL_KEYS[normalizeKey(category?.id)];
  if (key) {
    return t(key, category?.title || "");
  }
  return category?.title || "";
}

export function getSoulDisplayLabel(colorType, fallback, t) {
  const normalized = normalizeKey(colorType);
  if (normalized.startsWith("custom|")) {
    return fallback || t("domain.soul.label", "标签");
  }

  const key = SOUL_LABEL_KEYS[normalized];
  if (key) {
    return t(key, fallback || "");
  }

  if (HEX_COLOR_RE.test(normalized)) {
    return fallback && fallback !== "标签"
      ? fallback
      : t("domain.soul.label", "标签");
  }

  if (fallback === "标签") {
    return t("domain.soul.label", "标签");
  }
  if (fallback === "默认") {
    return t("domain.soul.default", "默认");
  }
  return fallback || t("domain.soul.default", "默认");
}

export function getPlanTypeLabel(planType, t) {
  const key = PLAN_TYPE_LABEL_KEYS[normalizeKey(planType)];
  return key ? t(key, planType) : planType;
}

export function getNodeTypeLabel(nodeType, t) {
  const normalized = normalizeKey(nodeType);
  const key = NODE_TYPE_LABEL_KEYS[normalized];
  return key ? t(key, normalized) : normalized;
}

export function getWhiteboardDisplayTitle(boardType, boardTitle, t) {
  if (boardType === "panorama" || boardType === "legacy_goal") {
    return t("whiteboard.boardTitles.planningSpace", "规划空间");
  }
  if (boardType === "warehouse") {
    return boardTitle && boardTitle !== "未分类"
      ? boardTitle
      : t("domain.categories.uncategorized", "未分类");
  }
  return boardTitle || t("whiteboard.boardTitles.whiteboard", "白板");
}

export const formatItemCount = (t, count) =>
  t("domain.counts.item", "{{count}} 项", { count });

export const formatProjectCount = (t, count) =>
  t("domain.counts.project", "{{count}} 个项目", { count });

export const formatActionCount = (t, count) =>
  t("domain.counts.action", "{{count}} 个行动", { count });

export const formatCompletedActionCount = (t, completed, total) =>
  t("domain.counts.actionCompleted", "{{completed}}/{{total}} 个行动已完成", {
    completed,
    total,
  });

export const formatRemainingItemCount = (t, count) =>
  t("domain.counts.remainingItem", "+{{count}} 项", { count });

export const formatIterationCount = (t, count) =>
  t("domain.counts.iteration", "迭代 {{count}} 次", { count });

export const formatReferenceCount = (t, count) =>
  t("domain.counts.referenced", "被引用 {{count}} 次", { count });
