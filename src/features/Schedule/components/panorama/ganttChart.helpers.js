export const MONTHS = [
  "1月",
  "2月",
  "3月",
  "4月",
  "5月",
  "6月",
  "7月",
  "8月",
  "9月",
  "10月",
  "11月",
  "12月",
];

export const GANTT_LAYOUT = {
  labelWidth: 144,
  headerHeight: 36,
  dayWidth: 5,
  defaultDays: 45,
  goalHeight: 46,
  goalLineHeight: 4,
  projectTitleHeight: 32,
  actionRowHeight: 22,
  projectPadV: 6,
  maxPreviewActions: 2,
  beforeMonths: 3,
  afterMonths: 6,
  minProjectWidth: 88,
};

const parseDate = (str) => {
  if (!str) return null;
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const diffDays = (a, b) => Math.round((b - a) / 86400000);

const getDisplayStageTitle = (title, t) => {
  if (!title) {
    return t("planning.detail.unnamedStage", "未命名阶段");
  }
  if (title === "默认阶段") {
    return t("planning.detail.defaultStage", "默认阶段");
  }
  return title;
};

const buildPreviewRows = (actions, maxPreviewActions, t) => {
  if (!actions || actions.length === 0) {
    return [
      {
        key: "empty",
        kind: "empty",
        title: t("planning.detail.noActionPreview", "暂无行动，适合继续拆解"),
      },
    ];
  }

  const rows = actions.slice(0, maxPreviewActions).map((action) => ({
    key: action.id,
    kind: "action",
    title: action.title,
  }));

  const hiddenCount = actions.length - rows.length;
  if (hiddenCount > 0) {
    rows.push({
      key: `more-${hiddenCount}`,
      kind: "more",
      title: t("planning.detail.moreActions", "+{{count}} 个行动", {
        count: hiddenCount,
      }),
    });
  }

  return rows;
};

const boxHeight = (previewRows, config = GANTT_LAYOUT) =>
  config.projectPadV * 2 +
  config.projectTitleHeight +
  previewRows.length * config.actionRowHeight;

export const buildBlocks = (
  goalGroups,
  getActiveActions,
  config = GANTT_LAYOUT,
  t = (key, fallback) => fallback || key,
) => {
  const blocks = [];

  goalGroups.forEach(({ goal, color, stages, looseChildren }) => {
    const projects = [];

    stages.forEach((stage) => {
      stage.projects.forEach((project) => {
        projects.push({
          ...project,
          stageTitle: getDisplayStageTitle(stage.title, t),
        });
      });
    });

    looseChildren
      .filter((child) => child.type === "project")
      .forEach((child) => {
        projects.push({
          ...child.item,
          stageTitle: t("planning.ungroupedStage", "未分阶段"),
        });
      });

    const goalActionCount = projects.reduce(
      (sum, project) => sum + (getActiveActions ? getActiveActions(project.id).length : 0),
      0,
    );

    blocks.push({
      key: `goal-${goal.id}`,
      type: "goal",
      label: goal.title,
      color,
      height: config.goalHeight,
      start: goal.start_date,
      end: goal.end_date,
      plan: goal,
      planType: "goal",
      projectCount: projects.length,
      actionCount: goalActionCount,
    });

    projects.forEach((project) => {
      const actions = getActiveActions ? getActiveActions(project.id) : [];
      const previewRows = buildPreviewRows(actions, config.maxPreviewActions, t);

      blocks.push({
        key: `project-${project.id}`,
        type: "project",
        label: project.title,
        color,
        height: boxHeight(previewRows, config),
        start: project.start_date,
        end: project.end_date,
        stageTitle: project.stageTitle,
        actionCount: actions.length,
        previewRows,
        plan: project,
        planType: "project",
      });
    });
  });

  return blocks;
};

export const getBarMetrics = (block, rangeStart, today, config = GANTT_LAYOUT) => {
  const start = parseDate(block.start);
  const end = parseDate(block.end);
  const fallbackStartX = diffDays(rangeStart, today) * config.dayWidth;

  if (!start || !end) {
    return {
      x: fallbackStartX,
      width: Math.max(config.defaultDays * config.dayWidth, config.minProjectWidth),
    };
  }

  const x = diffDays(rangeStart, start) * config.dayWidth;
  const width = Math.max(
    (diffDays(start, end) + 1) * config.dayWidth,
    block.type === "goal" ? config.dayWidth * 4 : config.minProjectWidth,
  );

  return { x, width };
};
