const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");

const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const collectFiles = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  entries.forEach((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
      return;
    }

    if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  });

  return files;
};

const requireInSource = (source, snippet, label, failures) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requirePattern = (source, pattern, label, failures) => {
  if (!pattern.test(source)) {
    failures.push(label);
  }
};

const requireAbsent = (source, snippet, label, failures) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const planPanoramaSource = read("src/features/Schedule/screens/PlanPanoramaScreen.js");
const scheduleModalsSource = read("src/features/Schedule/components/ScheduleModals.js");
const planPanoramaDataSource = read("src/features/Schedule/hooks/usePlanPanoramaData.js");
const planPanoramaHeaderSource = read(
  "src/features/Schedule/components/panorama/PlanPanoramaHeader.js",
);
const planPanoramaListSource = read(
  "src/features/Schedule/components/panorama/PlanPanoramaListView.js",
);
const planPanoramaStylesSource = read(
  "src/features/Schedule/screens/PlanPanoramaScreen.styles.js",
);
const visionDetailSource = read("src/features/Schedule/components/VisionDetailModal.js");
const horizontalDetailModalSource = read(
  "src/features/Schedule/components/ScheduleHorizontalDetailModal.js",
);
const planDetailSource = read("src/features/Schedule/components/PlanDetailModal.js");
const planDetailBodySource = read(
  "src/features/Schedule/components/plan-detail/PlanDetailBody.js",
);
const projectDetailSource = read(
  "src/features/Schedule/components/ProjectDetailModal.js",
);
const projectDetailBodySource = read(
  "src/features/Schedule/components/project-detail/ProjectDetailBody.js",
);
const whiteboardScreenSource = read("src/features/Thought/screens/WhiteboardScreen.js");
const actionDetailSource = read("src/features/Schedule/components/ActionDetailModal.js");
const actionDetailContentSource = read(
  "src/features/Schedule/components/action-detail/ActionDetailContent.js",
);
const boardTypeSource = read("src/features/Thought/hooks/useBoardType.ts");
const legacyCompatSource = read("src/shared/database/legacyPlanningCompat.ts");
const planningProjectionLayoutSource = read(
  "src/shared/database/planningProjectionLayout.ts",
);
const planningContractSource = read("docs/planning_database_contract.md");
const panoramaSkillSource = read(".agents/skills/mod-goal-system/resources/panorama.md");
const detailModalSkillSource = read(
  ".agents/skills/mod-goal-system/resources/detail-modals.md",
);
const failures = [];

requireInSource(
  planPanoramaSource,
  "const board = await getOrCreatePlanningBoard();",
  "PlanPanoramaScreen is not using getOrCreatePlanningBoard()",
  failures,
);
requireInSource(
  planPanoramaSource,
  'navigation.navigate("Whiteboard", { board, boardType: "panorama" });',
  "PlanPanoramaScreen is not opening Whiteboard with boardType='panorama'",
  failures,
);
requireInSource(
  planPanoramaSource,
  "usePlanPanoramaData({",
  "PlanPanoramaScreen is not using the planning-specific panorama data hook",
  failures,
);
requireInSource(
  planPanoramaSource,
  "scope: panoramaScope",
  "PlanPanoramaScreen is not passing the current/all scope into panorama data",
  failures,
);
requireInSource(
  planPanoramaSource,
  "dateStr: todayStr",
  "PlanPanoramaScreen is not passing today's date into panorama data",
  failures,
);
requireAbsent(
  planPanoramaSource,
  "useDaseinData",
  "PlanPanoramaScreen must not depend on Dasein homepage data",
  failures,
);
requireAbsent(
  planPanoramaSource,
  "panoramaSummary",
  "PlanPanoramaScreen must not render the low-information panorama summary",
  failures,
);
requireAbsent(
  planPanoramaStylesSource,
  "headerSummary",
  "PlanPanoramaScreen styles still contain the removed panorama summary row",
  failures,
);
requireAbsent(
  planPanoramaSource,
  "onAddHabit={() => {}}",
  "PlanPanoramaScreen project detail add-action callback is still a no-op",
  failures,
);
requireInSource(
  planPanoramaSource,
  "handleOpenHabitCreator(projectId)",
  "PlanPanoramaScreen project detail add-action callback is not opening the action creator",
  failures,
);
requireInSource(
  planPanoramaSource,
  "parentPlan={plans.find((plan) => plan.id === parentPlanId)}",
  "PlanPanoramaScreen action creator is not bound to the selected project parent",
  failures,
);
requireInSource(
  planPanoramaDataSource,
  'plan.type === "habit"',
  "usePlanPanoramaData is not reading actions from plans.type='habit'",
  failures,
);
requireInSource(
  planPanoramaDataSource,
  "getStagesByGoal",
  "usePlanPanoramaData is not loading stages directly for planning panorama",
  failures,
);
requireInSource(
  planPanoramaDataSource,
  "shouldShowActionOnDate",
  "usePlanPanoramaData is not using the shared action date filter for current scope",
  failures,
);
requireInSource(
  planPanoramaHeaderSource,
  'icon={isAllScope ? "layers" : "layers-outline"}',
  "PlanPanoramaHeader is missing the right-side current/all scope toggle",
  failures,
);
requireInSource(
  planPanoramaListSource,
  "project.actions || []",
  "PlanPanoramaListView should render actions prepared by usePlanPanoramaData",
  failures,
);
requireInSource(
  planningProjectionLayoutSource,
  "const activeStageIds = new Set<string>();",
  "planningProjectionLayout must track active stage groups explicitly",
  failures,
);
requireInSource(
  planningProjectionLayoutSource,
  "if (projects.length === 0)",
  "planningProjectionLayout must skip empty stage groups",
  failures,
);
requireInSource(
  planningProjectionLayoutSource,
  "deleteInactiveStageGroups(resolvedBoardId, activeStageIds)",
  "planningProjectionLayout must clean empty/inactive stage group projections",
  failures,
);
requireInSource(
  planningProjectionLayoutSource,
  "cleanupBoardGroupProjection(group.id)",
  "planningProjectionLayout must remove duplicate stage groups through group cleanup",
  failures,
);

requireInSource(
  planDetailSource,
  "const handleOpenThoughtTemplate = useCallback",
  "PlanDetailModal is not routing the detail thought preview to BioDetail",
  failures,
);
requireInSource(
  planDetailSource,
  'navigation.navigate("BioDetail"',
  "PlanDetailModal is not opening the project BioDetail template",
  failures,
);
requireInSource(
  planDetailBodySource,
  "ScheduleThoughtPreviewCard",
  "PlanDetailBody is missing the unified thought preview card",
  failures,
);
requireAbsent(
  planDetailSource,
  "getOrCreatePlanningBoard",
  "PlanDetailModal must not open the panorama board directly",
  failures,
);
requireAbsent(
  planDetailSource,
  "handleOpenWhiteboard",
  "PlanDetailModal still exposes a deprecated whiteboard entry handler",
  failures,
);
requireAbsent(
  planDetailBodySource,
  "onOpenWhiteboard",
  "PlanDetailBody still renders a deprecated whiteboard entry",
  failures,
);

[
  ["VisionDetailModal", visionDetailSource],
  ["PlanDetailModal", planDetailSource],
  ["ProjectDetailModal", projectDetailSource],
  ["ActionDetailModal", actionDetailSource],
].forEach(([label, source]) => {
  requireInSource(
    source,
    "ScheduleHorizontalDetailModal",
    `${label} is not using the unified horizontal detail modal`,
    failures,
  );
  requireAbsent(
    source,
    'animationType="fade"',
    `${label} root modal still uses fade transition`,
    failures,
  );
});

requireInSource(
  horizontalDetailModalSource,
  'animationType="none"',
  "ScheduleHorizontalDetailModal root modal should enter without fade/slide transition",
  failures,
);
requireInSource(
  horizontalDetailModalSource,
  "onMoveShouldSetPanResponderCapture",
  "ScheduleHorizontalDetailModal should capture right-swipe gestures from nested content",
  failures,
);
requireInSource(
  horizontalDetailModalSource,
  "if (!finished)",
  "ScheduleHorizontalDetailModal should ignore interrupted close animations",
  failures,
);
requireInSource(
  horizontalDetailModalSource,
  "const afterClose = closeCallbackRef.current;",
  "ScheduleHorizontalDetailModal should run afterClose only after exit animation",
  failures,
);

requireAbsent(
  scheduleModalsSource,
  "setSelectedProject((prev) => ({",
  "ScheduleModals must not reopen ProjectDetail after BioDetail save",
  failures,
);
requireAbsent(
  planPanoramaSource,
  "setSelectedProject((prev) => ({",
  "PlanPanoramaScreen must not reopen ProjectDetail after BioDetail save",
  failures,
);

requireAbsent(
  actionDetailSource,
  'navigation.navigate("BioDetail"',
  "ActionDetailModal must not route action body text to BioDetail",
  failures,
);
requireAbsent(
  actionDetailContentSource,
  "ScheduleThoughtPreviewCard",
  "ActionDetailContent must render plain action body text instead of the thought preview card",
  failures,
);
requireInSource(
  actionDetailContentSource,
  "actionPlainTextBox",
  "ActionDetailContent is missing the plain action text block",
  failures,
);

requireInSource(
  projectDetailSource,
  "handleOpenThoughtTemplate: handleEditProject",
  "ProjectDetailModal is not routing the detail thought preview to BioDetail",
  failures,
);
requireInSource(
  projectDetailSource,
  'navigation.navigate("BioDetail"',
  "ProjectDetailModal is not opening the project BioDetail template",
  failures,
);
requireInSource(
  projectDetailBodySource,
  "ScheduleThoughtPreviewCard",
  "ProjectDetailBody is missing the unified thought preview card",
  failures,
);
requireAbsent(
  projectDetailSource,
  "getOrCreatePlanningBoard",
  "ProjectDetailModal must not open the panorama board directly",
  failures,
);
requireAbsent(
  projectDetailSource,
  "handleOpenWhiteboard",
  "ProjectDetailModal still exposes a deprecated whiteboard entry handler",
  failures,
);
requireAbsent(
  projectDetailBodySource,
  "handleOpenWhiteboard",
  "ProjectDetailBody still renders a deprecated whiteboard entry",
  failures,
);

requireInSource(
  whiteboardScreenSource,
  'const isLegacyGoalBoard = boardType === "legacy_goal";',
  "WhiteboardScreen is missing explicit legacy_goal redirect guard",
  failures,
);
requirePattern(
  whiteboardScreenSource,
  /navigation\.replace\("Whiteboard",\s*\{[\s\S]{0,120}boardType:\s*"panorama"/,
  "WhiteboardScreen does not redirect legacy goal boards into panorama whiteboard",
  failures,
);
requireInSource(
  whiteboardScreenSource,
  'navigation.replace("PlanPanorama");',
  "WhiteboardScreen is missing PlanPanorama fallback redirect",
  failures,
);

requireInSource(
  boardTypeSource,
  'if (paramGoalId) return "legacy_goal";',
  "useBoardType is missing legacy goal detection by paramGoalId",
  failures,
);
requireInSource(
  boardTypeSource,
  "const goalId = await getGoalIdByBoardId(board.id);",
  "useBoardType is missing legacy goal detection by historical board_id",
  failures,
);

requirePattern(
  legacyCompatSource,
  /SELECT id FROM plans WHERE board_id = \? AND type = ['"]goal['"]/,
  "legacyPlanningCompat.ts is missing historical goal-board reverse lookup",
  failures,
);

requireInSource(
  planningContractSource,
  "legacy board_id 的当前职责",
  "planning_database_contract.md missing legacy board_id contract section",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "当前活跃产品面是列表 + 统一规划白板",
  "mod-goal-system panorama contract still does not declare the current active surface",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "不暴露甘特视图切换",
  "mod-goal-system panorama contract still treats Gantt as an active entry",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "禁止常驻规模摘要",
  "mod-goal-system panorama contract still allows the removed scale summary",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "当前 / 全部",
  "mod-goal-system panorama contract is missing the current/all scope toggle",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "空阶段不占画布",
  "mod-goal-system panorama contract is missing the empty-stage projection rule",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "同一个 `board_id + stage_id` 只能保留一个分组框",
  "mod-goal-system panorama contract is missing the stage-group dedupe rule",
  failures,
);
requireInSource(
  detailModalSkillSource,
  'animationType="none"',
  "mod-goal-system detail contract is missing the no-transition modal rule",
  failures,
);
requireInSource(
  detailModalSkillSource,
  "行动详情不进入想法模板",
  "mod-goal-system detail contract is missing the plain action text rule",
  failures,
);

const allowedLegacyGoalFiles = new Set([
  "src/features/Thought/components/whiteboard/WhiteboardCanvas.js",
  "src/features/Thought/components/whiteboard/WhiteboardHeader.js",
  "src/features/Thought/hooks/useBoardType.ts",
  "src/features/Thought/hooks/useWhiteboardData.ts",
  "src/features/Thought/hooks/useWhiteboardLifecycle.ts",
  "src/features/Thought/hooks/whiteboard.types.ts",
  "src/features/Thought/screens/WhiteboardScreen.js",
]);

collectFiles(srcDir).forEach((filePath) => {
  const relativePath = path.relative(rootDir, filePath);
  const source = fs.readFileSync(filePath, "utf8");

  if (source.includes("legacy_goal") && !allowedLegacyGoalFiles.has(relativePath)) {
    failures.push(
      `Unexpected legacy_goal usage outside compatibility boundary: ${relativePath}`,
    );
  }

  const disallowedWhiteboardGoalRoute =
    /navigate\([\s\S]{0,120}Whiteboard[\s\S]{0,200}goalId\s*:/.test(source) ||
    /replace\([\s\S]{0,120}Whiteboard[\s\S]{0,200}goalId\s*:/.test(source);

  if (disallowedWhiteboardGoalRoute) {
    failures.push(`Disallowed Whiteboard goalId route found in ${relativePath}`);
  }
});

if (failures.length > 0) {
  console.error("Planning surface contract audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Planning surface contract OK: panorama board is active, goal/project details route to BioDetail, action detail stays plain text, and legacy goal boards are constrained to redirect-only compatibility paths.",
);
