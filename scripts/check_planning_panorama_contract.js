const {
  exitIfFailures,
  readSource,
  requireInSource,
  requireNotInSource,
} = require("./lib/auditContractUtils");

const planPanoramaSource = readSource("src/features/Schedule/screens/PlanPanoramaScreen.js");
const createActionsSource = readSource(
  "src/features/Schedule/hooks/usePlanPanoramaCreateActions.js",
);
const planPanoramaDataSource = readSource(
  "src/features/Schedule/hooks/usePlanPanoramaData.js",
);
const panoramaGroupsSource = readSource(
  "src/features/Schedule/utils/buildPlanPanoramaGroups.js",
);
const planPanoramaHeaderSource = readSource(
  "src/features/Schedule/components/panorama/PlanPanoramaHeader.js",
);
const planPanoramaListSource = readSource(
  "src/features/Schedule/components/panorama/PlanPanoramaListView.js",
);
const planPanoramaStylesSource = readSource(
  "src/features/Schedule/screens/PlanPanoramaScreen.styles.js",
);
const panoramaSkillSource = readSource(
  ".agents/skills/mod-goal-system/resources/panorama.md",
);

const failures = [];

requireInSource(
  failures,
  planPanoramaSource,
  "usePlanPanoramaCreateActions",
  "PlanPanoramaScreen must delegate create-menu logic to usePlanPanoramaCreateActions",
);
requireInSource(
  failures,
  planPanoramaSource,
  "const board = await getOrCreatePlanningBoard();",
  "PlanPanoramaScreen is not using getOrCreatePlanningBoard()",
);
requireInSource(
  failures,
  planPanoramaSource,
  'navigation.navigate("Whiteboard", { board, boardType: "panorama" });',
  "PlanPanoramaScreen is not opening Whiteboard with boardType='panorama'",
);
requireInSource(
  failures,
  planPanoramaSource,
  "Math.max(insets.bottom + 16, 24)",
  "PlanPanoramaScreen FAB must use the pushed-page safe-area bottom guard",
);
requireInSource(
  failures,
  createActionsSource,
  "showActionSheetWithOptions",
  "usePlanPanoramaCreateActions must open a create menu instead of only creating goals",
);
requireInSource(
  failures,
  createActionsSource,
  'options: ["长期目标", "项目", "行动", "取消"]',
  "Plan panorama create menu must expose goal/project/action entries",
);
requireInSource(
  failures,
  createActionsSource,
  "const selectProjectGoal = useCallback",
  "Plan panorama project creation must ask for a parent goal",
);
requireInSource(
  failures,
  createActionsSource,
  "const selectActionProject = useCallback",
  "Plan panorama action creation must ask for a parent project",
);
requireInSource(
  failures,
  createActionsSource,
  'detailType: "habit-create"',
  "Plan panorama action creation must route to the native action creator",
);
requireInSource(
  failures,
  createActionsSource,
  "行动需要归属到项目",
  "Plan panorama must not silently create orphan actions from the FAB",
);
requireInSource(
  failures,
  createActionsSource,
  "parentPlanId: parentProject?.id || projectOrId || null",
  "Plan panorama action creator route is not bound to the selected project parent",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "bottom: 90",
  "PlanPanoramaScreen FAB must not copy the tab-bar homepage bottom offset",
);
requireInSource(
  failures,
  planPanoramaSource,
  "usePlanPanoramaData({",
  "PlanPanoramaScreen is not using the planning-specific panorama data hook",
);
requireInSource(
  failures,
  planPanoramaSource,
  "scope: panoramaScope",
  "PlanPanoramaScreen is not passing the current/all scope into panorama data",
);
requireInSource(
  failures,
  planPanoramaSource,
  "dateStr: todayStr",
  "PlanPanoramaScreen is not passing today's date into panorama data",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "useDaseinData",
  "PlanPanoramaScreen must not depend on Dasein homepage data",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "panoramaSummary",
  "PlanPanoramaScreen must not render the low-information panorama summary",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "headerSummary",
  "PlanPanoramaScreen styles still contain the removed panorama summary row",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "onAddHabit={() => {}}",
  "PlanPanoramaScreen project detail add-action callback is still a no-op",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "isHabitCreateModalVisible",
  "PlanPanoramaScreen still owns the legacy local action create modal instead of routing natively",
);
requireInSource(
  failures,
  planPanoramaDataSource,
  "buildPlanPanoramaGroups({",
  "usePlanPanoramaData must delegate tree assembly to the pure panorama group builder",
);
requireInSource(
  failures,
  planPanoramaDataSource,
  "getStagesByGoal",
  "usePlanPanoramaData is not loading stages directly for planning panorama",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  'plan.type === "habit"',
  "buildPlanPanoramaGroups is not reading actions from plans.type='habit'",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "const isActionCurrentForPanorama",
  "buildPlanPanoramaGroups must define the panorama-specific action current predicate",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "isWithinDateWindow(action, dateStr)",
  "buildPlanPanoramaGroups must keep in-range actions visible in collapsed/current scope",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "plan.type === type && !plan.parent_id",
  "buildPlanPanoramaGroups must keep standalone projects/actions visible instead of dropping parentless plans",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "standaloneGroup",
  "buildPlanPanoramaGroups must return parentless projects/actions as a standalone group outside goalGroups",
);
requireNotInSource(
  failures,
  panoramaGroupsSource,
  "isSynthetic",
  "buildPlanPanoramaGroups must not model standalone projects as synthetic goals",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "hasAnyPlans: plans.some",
  "buildPlanPanoramaGroups must not treat a dataset with only standalone projects as empty",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "StandaloneActionProject",
  "PlanPanoramaListView must render parentless actions inside a project-level standalone frame",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "独立项目与行动",
  "PlanPanoramaListView must render standalone projects/actions in a dedicated standalone region",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "standaloneGroup.projects.map",
  "PlanPanoramaListView must render standalone projects as project rows instead of goal cards",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "standaloneHeader",
  "PlanPanoramaScreen styles must keep standalone content as its own lightweight region",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "goal.isSynthetic",
  "PlanPanoramaListView must not render standalone projects through a synthetic goal branch",
);
requireInSource(
  failures,
  planPanoramaHeaderSource,
  'icon={isAllScope ? "layers" : "layers-outline"}',
  "PlanPanoramaHeader is missing the right-side current/all scope toggle",
);
requireInSource(
  failures,
  planPanoramaSource,
  "const scopeTransition = useRef(new Animated.Value(1)).current;",
  "PlanPanoramaScreen is missing the animated current/all scope transition value",
);
requireInSource(
  failures,
  planPanoramaSource,
  "LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);",
  "PlanPanoramaScreen must animate current/all list height changes",
);
requireInSource(
  failures,
  planPanoramaSource,
  "duration: 140",
  "PlanPanoramaScreen scope toggle must use the Tidal 140ms fade rhythm",
);
requireInSource(
  failures,
  planPanoramaHeaderSource,
  "scopeTransition.interpolate",
  "PlanPanoramaHeader must animate the current/all toggle affordance",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "panoramaListTransition",
  "PlanPanoramaScreen styles missing scope-transition wrapper style",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "project.actions || []",
  "PlanPanoramaListView should render actions prepared by usePlanPanoramaData",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "当前活跃产品面是列表 + 统一规划白板",
  "mod-goal-system panorama contract still does not declare the current active surface",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "不暴露甘特视图切换",
  "mod-goal-system panorama contract still treats Gantt as an active entry",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "禁止常驻规模摘要",
  "mod-goal-system panorama contract still allows the removed scale summary",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "当前 / 全部",
  "mod-goal-system panorama contract is missing the current/all scope toggle",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "禁止复制仓库 / 想法首页为避开 TabBar 使用的 `bottom:90`",
  "mod-goal-system panorama contract is missing the pushed-page FAB height rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "新增规划菜单：长期目标 / 项目 / 行动",
  "mod-goal-system panorama contract is missing the FAB create-menu rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "独立项目不是长期目标同级",
  "mod-goal-system panorama contract is missing the standalone project display rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "独立项目与行动",
  "mod-goal-system panorama contract is missing the dedicated standalone region rule",
);

exitIfFailures(
  "Planning panorama contract audit",
  failures,
  "Planning panorama contract OK.",
);
