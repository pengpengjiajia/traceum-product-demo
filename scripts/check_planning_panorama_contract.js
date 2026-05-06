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
const modGoalSkillSource = readSource(".agents/skills/mod-goal-system/SKILL.md");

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
  "openWhiteboard(navigation, { board, boardType: \"panorama\" });",
  "PlanPanoramaScreen is not opening Whiteboard through the unified panorama route helper",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  'navigation.navigate("Whiteboard"',
  "PlanPanoramaScreen must not hand-write Whiteboard navigation",
);
requireInSource(
  failures,
  planPanoramaSource,
  'navigation.push("SchedulePlanDetail", {',
  "PlanPanoramaScreen must push SchedulePlanDetail instead of reusing existing detail routes",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  'navigation.navigate("SchedulePlanDetail"',
  "PlanPanoramaScreen must not navigate to SchedulePlanDetail because it can reuse stale detail routes",
);
requireInSource(
  failures,
  createActionsSource,
  'navigation.push("SchedulePlanDetail", {',
  "usePlanPanoramaCreateActions must push created planning details",
);
requireNotInSource(
  failures,
  createActionsSource,
  'navigation.navigate("SchedulePlanDetail"',
  "usePlanPanoramaCreateActions must not navigate to SchedulePlanDetail because it can reuse stale detail routes",
);
requireInSource(
  failures,
  planPanoramaSource,
  "const [todayStr, setTodayStr] = useState(() => getTodayDate());",
  "PlanPanoramaScreen must keep today's date refreshable while the page remains mounted",
);
requireInSource(
  failures,
  planPanoramaSource,
  "setTodayStr(getTodayDate());",
  "PlanPanoramaScreen must refresh today's date when the page regains focus",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "useMemo(() => getTodayDate(), [])",
  "PlanPanoramaScreen must not freeze today's date for the lifetime of the mounted page",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "habitLogs",
  "PlanPanoramaScreen must not load habit logs for panorama action completion chrome",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "loadHabitLogs",
  "PlanPanoramaScreen must not refresh habit logs for panorama action completion chrome",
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
  'setTimeout(promptAddProject, DIALOG_CHAIN_DELAY_MS)',
  "Plan panorama project creation must create a project directly from the FAB menu",
);
requireNotInSource(
  failures,
  createActionsSource,
  "const selectProjectGoal = useCallback",
  "Plan panorama project creation must not reuse the parent-goal picker",
);
requireNotInSource(
  failures,
  createActionsSource,
  "选择项目所属长期目标",
  "Plan panorama project creation must not show the parent-goal picker before creating a project",
);
requireInSource(
  failures,
  createActionsSource,
  "setTimeout(() => openActionCreator(), DIALOG_CHAIN_DELAY_MS)",
  "Plan panorama action creation must open the action creator directly from the FAB menu",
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
  "const openCreateFromThoughtDraft = useCallback(",
  "Plan panorama must expose a thought-draft create entry for BioDetail 建立规划",
);
requireInSource(
  failures,
  createActionsSource,
  "openActionCreator(null, normalizedDraft);",
  "Thought-origin action drafts must open the native action creator instead of direct-creating a habit",
);
requireInSource(
  failures,
  createActionsSource,
  'detailType: CREATE_DETAIL_BY_TYPE[normalizedDraft.type]',
  "Thought-origin project/goal drafts must open native create detail routes",
);
requireInSource(
  failures,
  planPanoramaSource,
  "const draft = route?.params?.planningDraft;",
  "PlanPanoramaScreen must receive BioDetail planningDraft params",
);
requireInSource(
  failures,
  planPanoramaSource,
  "openCreateFromThoughtDraft(draft);",
  "PlanPanoramaScreen must hand BioDetail planningDraft to create actions",
);
requireInSource(
  failures,
  planPanoramaSource,
  "navigation.setParams?.({ planningDraft: undefined });",
  "PlanPanoramaScreen must consume each BioDetail planningDraft only once",
);
requireNotInSource(
  failures,
  createActionsSource,
  "const selectActionProject = useCallback",
  "Plan panorama action creation must not reuse a parent-project picker",
);
requireNotInSource(
  failures,
  createActionsSource,
  "选择行动所属项目",
  "Plan panorama action creation must not show the parent-project picker before creating an action",
);
requireNotInSource(
  failures,
  createActionsSource,
  "行动需要归属到项目",
  "Plan panorama action creation must not block direct independent actions",
);
requireNotInSource(
  failures,
  createActionsSource,
  "Alert",
  "Plan panorama action creation must not show a pre-create requirement alert",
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
  "buildPlanPanoramaGroups must keep standalone projects visible instead of dropping parentless plans",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "standaloneGroup",
  "buildPlanPanoramaGroups must return parentless projects/actions as a standalone group outside goalGroups",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "const primaryStage = goalStages[0] ? stageMap.get(goalStages[0].id) || null : null;",
  "buildPlanPanoramaGroups must use the full goal stage list to resolve the primary stage",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "stageMap.get(child.stage_id) || primaryStage",
  "buildPlanPanoramaGroups must fold legacy/missing project stage_id into the primary stage",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "const isCurrent = (stage ? stage.isCurrent : true) && projectWindowCurrent;",
  "buildPlanPanoramaGroups must let the primary stage period constrain current goal-owned projects",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  "getSortedStandaloneActions",
  "buildPlanPanoramaGroups must normalize invalid/non-project action parents into standalone actions",
);
requireInSource(
  failures,
  panoramaGroupsSource,
  'planById.get(plan.parent_id)?.type !== "project"',
  "buildPlanPanoramaGroups must not keep Goal-parented actions under a Goal branch",
);
requireNotInSource(
  failures,
  panoramaGroupsSource,
  'looseChildren.push({ type: "action"',
  "buildPlanPanoramaGroups must not model Goal-parented actions as direct Goal children",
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
requireNotInSource(
  failures,
  planPanoramaListSource,
  "looseActions",
  "PlanPanoramaListView must not keep the Goal -> direct action branch",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "直接行动",
  "PlanPanoramaListView must not render a Goal-level direct action section",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "standaloneHeader",
  "PlanPanoramaScreen styles must keep standalone content as its own lightweight region",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "getSoulAttribute",
  "PlanPanoramaListView must render the goal soul label from color_type",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "goalSoulBadge",
  "PlanPanoramaListView must render the goal soul color as a right-side label",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "goalDot",
  "PlanPanoramaListView must not put a soul-color dot before the goal title",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "goalSoulBadge",
  "PlanPanoramaScreen styles must define the goal soul label chrome",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "goalDot",
  "PlanPanoramaScreen styles must not keep the left-side goal dot style",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "stageFrameEmpty",
  "PlanPanoramaScreen styles must keep empty/current stages on the same frame geometry as expanded stages",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "marginTop: 8",
  "PlanPanoramaScreen styles must keep goal-to-stage spacing compact",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "paddingBottom: 4",
  "PlanPanoramaScreen styles must compact empty stage vertical padding",
);
requireInSource(
  failures,
  planPanoramaStylesSource,
  "minHeight: 66",
  "PlanPanoramaScreen styles must keep project rows compact in panorama cards",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "stageLabelOnly",
  "PlanPanoramaScreen must not use a separate label-only stage layout that jumps when expanded",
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
  "PANORAMA_SCOPE_LAYOUT_ANIMATION",
  "PlanPanoramaScreen must use a dedicated in-place current/all layout animation config",
);
requireInSource(
  failures,
  planPanoramaSource,
  "property: LayoutAnimation.Properties.opacity",
  "PlanPanoramaScreen must fade inserted/removed scope nodes in place",
);
requireInSource(
  failures,
  planPanoramaSource,
  "scopeTransition.setValue(0);",
  "PlanPanoramaScreen must animate only the scope toggle affordance when switching scope",
);
requireInSource(
  failures,
  planPanoramaSource,
  "const scopeRevealTransition = useRef(new Animated.Value(1)).current;",
  "PlanPanoramaScreen is missing a separate local reveal animation value for newly expanded scope nodes",
);
requireInSource(
  failures,
  planPanoramaSource,
  "scopeRevealTransition.setValue(0);",
  "PlanPanoramaScreen must reset the local reveal animation before expanding to all scope",
);
requireInSource(
  failures,
  planPanoramaSource,
  "scopeRevealTransition={scopeRevealTransition}",
  "PlanPanoramaScreen must pass the local reveal animation into the panorama list",
);
requireInSource(
  failures,
  planPanoramaSource,
  "duration: 140",
  "PlanPanoramaScreen scope toggle affordance must use the Tidal 140ms rhythm",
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
  "panoramaListContainer",
  "PlanPanoramaScreen styles missing the non-fading panorama list container",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "listTransitionStyle",
  "PlanPanoramaScreen must not fade or translate the entire panorama list when switching scope",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "opacity: scopeTransition",
  "PlanPanoramaScreen must not bind the whole panorama list opacity to the scope toggle animation",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "const revealScopedNode =",
  "PlanPanoramaListView must wrap newly expanded nodes in a local reveal container",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "translateY: scopeRevealTransition.interpolate",
  "PlanPanoramaListView must pull newly expanded nodes into place instead of hard appearing",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "outputRange: [-14, 0]",
  "PlanPanoramaListView reveal animation must slide added nodes down into place",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "expandedGoalIds",
  "PlanPanoramaListView must not keep per-goal expansion state",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "toggleGoalExpansion",
  "PlanPanoramaListView must not collapse goal sections",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "goalToggleMark",
  "PlanPanorama styles must not expose a separate goal expand/collapse label",
);
requireInSource(
  failures,
  planPanoramaListSource,
  'onPress={() => onOpenPlanDetail(goal, "goal")}',
  "PlanPanoramaListView goal card press must open the goal detail instead of toggling collapse",
);
requireInSource(
  failures,
  planPanoramaListSource,
  "project.actions || []",
  "PlanPanoramaListView should render actions prepared by usePlanPanoramaData",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "MAX_ACTION_PREVIEW",
  "PlanPanoramaListView must not add a second action preview cap on top of the current/all data scope",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "还有 {hiddenActionCount} 个行动",
  "PlanPanoramaListView must render scoped actions in place instead of replacing them with a more-count row",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "isCheckedToday",
  "PlanPanoramaListView must not render today's completion state in planning action rows",
);
requireNotInSource(
  failures,
  planPanoramaListSource,
  "actionDone",
  "PlanPanoramaListView must not gray or strike through actions that were completed today",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "actionDone",
  "PlanPanorama styles must not keep a today-completed action style",
);
requireNotInSource(
  failures,
  planPanoramaStylesSource,
  "textDecorationLine",
  "PlanPanorama action styles must not use strike-through for today's completion state",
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
requireInSource(
  failures,
  panoramaSkillSource,
  "白色轻浮卡",
  "mod-goal-system panorama contract is missing the Dasein-aligned card material rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "长期目标标题左侧不得放灵魂色圆点",
  "mod-goal-system panorama contract must keep goal title as the leftmost semantic anchor",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "Stage 标题用中性次级文字",
  "mod-goal-system panorama contract must keep stage labels visually subordinate to goals",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "GoalCard 纵向节奏必须紧凑",
  "mod-goal-system panorama contract must lock the compact goal-card vertical rhythm",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "Goal 下的“直接行动”",
  "mod-goal-system panorama contract is missing the no Goal-to-Action branch rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "navigation.push()",
  "mod-goal-system panorama contract is missing the SchedulePlanDetail push rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "规划全景不展示“今日完成态”",
  "mod-goal-system panorama contract must forbid today-completed action chrome",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "同时满足 primary Stage 周期和项目自身周期",
  "mod-goal-system panorama contract must define stage period as a current-range constraint",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "全景不显示今日完成态",
  "mod-goal-system root skill must forbid today-completed action chrome in panorama",
);

exitIfFailures(
  "Planning panorama contract audit",
  failures,
  "Planning panorama contract OK.",
);
