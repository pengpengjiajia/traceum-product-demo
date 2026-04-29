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
const appNavigatorSource = read("src/navigation/AppNavigator.js");
const scheduleRoutesSource = read("src/features/Schedule/routes.js");
const schedulePlanDetailSource = read(
  "src/features/Schedule/screens/SchedulePlanDetailScreen.js",
);
const scheduleModalsSource = read("src/features/Schedule/components/ScheduleModals.js");
const planNavigationSource = read("src/shared/hooks/usePlanNavigation.ts");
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
const scheduleDetailSpacingSource = read(
  "src/features/Schedule/components/scheduleDetailSpacing.js",
);
const actionDetailStylesSource = read(
  "src/features/Schedule/components/ActionDetailModal.styles.js",
);
const planDetailStylesSource = read(
  "src/features/Schedule/components/PlanDetailModal.styles.js",
);
const projectDetailStylesSource = read(
  "src/features/Schedule/components/ProjectDetailModal.styles.js",
);
const visionDetailStylesSource = read(
  "src/features/Schedule/components/VisionDetailModal.styles.js",
);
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
  "Math.max(insets.bottom + 16, 24)",
  "PlanPanoramaScreen FAB must use the pushed-page safe-area bottom guard",
  failures,
);
requireInSource(
  planPanoramaSource,
  "showActionSheetWithOptions",
  "PlanPanoramaScreen FAB must open a create menu instead of only creating goals",
  failures,
);
requireInSource(
  planPanoramaSource,
  'options: ["长期目标", "项目", "行动", "取消"]',
  "PlanPanoramaScreen create menu must expose goal/project/action entries",
  failures,
);
requireInSource(
  planPanoramaSource,
  "const handleSelectProjectGoal = useCallback",
  "PlanPanoramaScreen project creation must ask for a parent goal",
  failures,
);
requireInSource(
  planPanoramaSource,
  "const handleSelectActionProject = useCallback",
  "PlanPanoramaScreen action creation must ask for a parent project",
  failures,
);
requireInSource(
  planPanoramaSource,
  'detailType: "habit-create"',
  "PlanPanoramaScreen action creation must route to the native action creator",
  failures,
);
requireInSource(
  planPanoramaSource,
  "行动需要归属到项目",
  "PlanPanoramaScreen must not silently create orphan actions from the FAB",
  failures,
);
requireAbsent(
  planPanoramaStylesSource,
  "bottom: 90",
  "PlanPanoramaScreen FAB must not copy the tab-bar homepage bottom offset",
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
  schedulePlanDetailSource,
  "onAddHabit={(projectId) => openHabitCreator(projectId)}",
  "SchedulePlanDetailScreen project detail add-action callback is not opening the native action creator",
  failures,
);
requireInSource(
  planPanoramaSource,
  "parentPlanId: parentProject?.id || projectOrId || null",
  "PlanPanoramaScreen action creator route is not bound to the selected project parent",
  failures,
);
requireInSource(
  schedulePlanDetailSource,
  "parentPlan={parentPlan}",
  "SchedulePlanDetailScreen native action creator is not receiving the selected project parent",
  failures,
);
requireAbsent(
  planPanoramaSource,
  "isHabitCreateModalVisible",
  "PlanPanoramaScreen still owns the legacy local action create modal instead of routing natively",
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
  planPanoramaSource,
  "const scopeTransition = useRef(new Animated.Value(1)).current;",
  "PlanPanoramaScreen is missing the animated current/all scope transition value",
  failures,
);
requireInSource(
  planPanoramaSource,
  "LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);",
  "PlanPanoramaScreen must animate current/all list height changes",
  failures,
);
requireInSource(
  planPanoramaSource,
  "duration: 140",
  "PlanPanoramaScreen scope toggle must use the Tidal 140ms fade rhythm",
  failures,
);
requireInSource(
  planPanoramaHeaderSource,
  "scopeTransition.interpolate",
  "PlanPanoramaHeader must animate the current/all toggle affordance",
  failures,
);
requireInSource(
  planPanoramaStylesSource,
  "panoramaListTransition",
  "PlanPanoramaScreen styles missing scope-transition wrapper style",
  failures,
);
requireInSource(
  planPanoramaListSource,
  "project.actions || []",
  "PlanPanoramaListView should render actions prepared by usePlanPanoramaData",
  failures,
);
requireInSource(
  appNavigatorSource,
  "scheduleRoutes",
  "AppNavigator is not injecting Schedule native stack detail routes",
  failures,
);
requireInSource(
  scheduleRoutesSource,
  'name: "SchedulePlanDetail"',
  "Schedule routes are missing SchedulePlanDetail",
  failures,
);
requireInSource(
  scheduleRoutesSource,
  'presentation: "card"',
  "SchedulePlanDetail must use native stack card presentation",
  failures,
);
requireInSource(
  schedulePlanDetailSource,
  "<VisionDetailModal",
  "SchedulePlanDetailScreen is not hosting the goal detail component",
  failures,
);
requireInSource(
  schedulePlanDetailSource,
  "nativeStack",
  "SchedulePlanDetailScreen is not using nativeStack detail content mode",
  failures,
);
requireInSource(
  schedulePlanDetailSource,
  'navigation.push("SchedulePlanDetail"',
  "SchedulePlanDetailScreen must push nested project/action details on the native stack",
  failures,
);
requireInSource(
  planNavigationSource,
  'navigation.navigate("SchedulePlanDetail"',
  "usePlanNavigation must open planning details through the native stack route",
  failures,
);
requireInSource(
  planPanoramaSource,
  'navigation.navigate("SchedulePlanDetail"',
  "PlanPanoramaScreen must open planning details through the native stack route",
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
  "nativeStack",
  "ScheduleHorizontalDetailModal is missing native stack content mode",
  failures,
);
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

requireInSource(
  actionDetailSource,
  'navigation.navigate("BioDetail"',
  "ActionDetailModal must route the one-line note entry to BioDetail",
  failures,
);
requireAbsent(
  actionDetailContentSource,
  "ScheduleThoughtPreviewCard",
  "ActionDetailContent must render the lightweight one-line note entry instead of the thought preview card",
  failures,
);
requireInSource(
  actionDetailContentSource,
  "actionPlainTextBox",
  "ActionDetailContent is missing the one-line action note entry",
  failures,
);
requireInSource(
  actionDetailContentSource,
  "添加备注",
  "ActionDetailContent must use 添加备注 as the empty note entry",
  failures,
);
requireInSource(
  actionDetailContentSource,
  "numberOfLines={1}",
  "ActionDetailContent note entry must stay one line by default",
  failures,
);
requireInSource(
  scheduleDetailSpacingSource,
  "contentTop: 30,",
  "Schedule detail cards must define a shared top padding token",
  failures,
);
[
  ["ActionDetailModal.styles.js", actionDetailStylesSource],
  ["PlanDetailModal.styles.js", planDetailStylesSource],
  ["ProjectDetailModal.styles.js", projectDetailStylesSource],
  ["VisionDetailModal.styles.js", visionDetailStylesSource],
].forEach(([label, source]) => {
  requireInSource(
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.contentTop",
    `${label} must use the shared detail-card top spacing token`,
    failures,
  );
  requireInSource(
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.contentX",
    `${label} must use the shared detail-card horizontal spacing token`,
    failures,
  );
});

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
  panoramaSkillSource,
  "禁止复制仓库 / 想法首页为避开 TabBar 使用的 `bottom:90`",
  "mod-goal-system panorama contract is missing the pushed-page FAB height rule",
  failures,
);
requireInSource(
  panoramaSkillSource,
  "新增规划菜单：长期目标 / 项目 / 行动",
  "mod-goal-system panorama contract is missing the FAB create-menu rule",
  failures,
);
requireInSource(
  detailModalSkillSource,
  "SchedulePlanDetail",
  "mod-goal-system detail contract is missing the native stack detail route rule",
  failures,
);
requireInSource(
  detailModalSkillSource,
  "添加备注",
  "mod-goal-system detail contract is missing the one-line action note rule",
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
  "Planning surface contract OK: panorama board is active, planning details use native stack right-swipe, goal/project/action notes route to BioDetail, and legacy goal boards are constrained to redirect-only compatibility paths.",
);
