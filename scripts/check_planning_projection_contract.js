const fs = require("fs");
const path = require("path");
const {
  collectSourceFiles,
  exitIfFailures,
  readSource,
  requireInSource,
  requireNotInSource,
  requirePattern,
  rootDir,
} = require("./lib/auditContractUtils");

const srcDir = path.join(rootDir, "src");
const planningProjectionLayoutSource = readSource(
  "src/shared/database/planningProjectionLayout.ts",
);
const planningProjectionReadSource = readSource(
  "src/shared/database/planningProjectionRead.ts",
);
const planningProjectionMutationsSource = readSource(
  "src/shared/database/planningProjectionMutations.js",
);
const whiteboardScreenSource = readSource("src/features/Thought/screens/WhiteboardScreen.js");
const whiteboardHeaderSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardHeader.js",
);
const whiteboardDragHandlersSource = readSource(
  "src/features/Thought/hooks/useWhiteboardDragHandlers.ts",
);
const whiteboardCanvasLayersSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardCanvasLayers.js",
);
const whiteboardRadialMenuSource = readSource(
  "src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js",
);
const boardTypeSource = readSource("src/features/Thought/hooks/useBoardType.ts");
const legacyCompatSource = readSource("src/shared/database/legacyPlanningCompat.ts");
const planningContractSource = readSource("docs/contracts/planning_database_contract.md");
const panoramaSkillSource = readSource(
  ".agents/skills/mod-goal-system/resources/panorama.md",
);

const failures = [];

requireInSource(
  failures,
  planningProjectionLayoutSource,
  "cleanupPlanningStageGroups",
  "planningProjectionLayout must clean historical stage group projections",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "if (projects.length === 0)",
  "planningProjectionLayout must skip empty stage lanes",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "cleanupBoardGroupProjection(group.id)",
  "planningProjectionLayout must remove historical stage groups through group cleanup",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "SELECT id, stage_id",
  "planningProjectionLayout must inspect stage-derived planning board groups during cleanup",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "stage_id IS NOT NULL",
  "planningProjectionLayout must only cleanup stage-derived board groups",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "normalizeStageLaneTitle(stage.title) || stage.id",
  "planningProjectionLayout must dedupe same-title stages before laying out lanes",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "stageLaneByTitle",
  "planningProjectionLayout must merge same-title stage projects into one layout lane",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "const ensurePlanningCardProjection = async",
  "planningProjectionLayout must only create missing card projections during layout prepare",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "SELECT plan_id FROM planning_board_items WHERE board_id = ? AND plan_id = ?",
  "planningProjectionLayout must preserve existing planning card coordinates",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "stageLaneWidth",
  "planningProjectionLayout must position projects by stage lanes without group frames",
);
requireNotInSource(
  failures,
  planningProjectionLayoutSource,
  "INSERT INTO board_groups",
  "planningProjectionLayout must not create stage group frames for panorama",
);
requireNotInSource(
  failures,
  planningProjectionLayoutSource,
  "upsertStageGroup",
  "planningProjectionLayout must not upsert stage group frames for panorama",
);
requireInSource(
  failures,
  whiteboardScreenSource,
  'const isLegacyGoalBoard = boardType === "legacy_goal";',
  "WhiteboardScreen is missing explicit legacy_goal redirect guard",
);
requirePattern(
  failures,
  whiteboardScreenSource,
  /navigation\.replace\(\s*WHITEBOARD_ROUTE_NAME,\s*[\s\S]{0,120}buildWhiteboardRouteParams\(\{[\s\S]{0,160}boardType:\s*"panorama"/,
  "WhiteboardScreen does not redirect legacy goal boards into panorama whiteboard",
);
requireInSource(
  failures,
  whiteboardScreenSource,
  'navigation.replace("PlanPanorama");',
  "WhiteboardScreen is missing PlanPanorama fallback redirect",
);
requireInSource(
  failures,
  boardTypeSource,
  'paramBoardType === "legacy_goal" || paramGoalId',
  "useBoardType is missing legacy goal detection by paramGoalId",
);
requireInSource(
  failures,
  boardTypeSource,
  "resolveExplicitBoardType",
  "useBoardType must resync explicit route params when Whiteboard route is reused",
);
requireInSource(
  failures,
  boardTypeSource,
  "const goalId = await getGoalIdByBoardId(board.id);",
  "useBoardType is missing legacy goal detection by historical board_id",
);
requirePattern(
  failures,
  legacyCompatSource,
  /SELECT id FROM plans WHERE board_id = \? AND type = ['"]goal['"]/,
  "legacyPlanningCompat.ts is missing historical goal-board reverse lookup",
);
requireInSource(
  failures,
  planningContractSource,
  "legacy board_id 的当前职责",
  "planning_database_contract.md missing legacy board_id contract section",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "Stage 在统一规划白板中只作为项目归属、当前周期约束和默认布局 lane",
  "mod-goal-system panorama contract must define Stage as data/layout only",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "历史带 `stage_id` 的 `board_groups`",
  "mod-goal-system panorama contract must cleanup historical stage groups",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "已有规划卡片坐标必须保留用户手动调整结果",
  "mod-goal-system panorama contract must preserve manual planning whiteboard coordinates",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "统一规划白板不提供隐藏活跃目标 / 项目或创建分组框的能力",
  "mod-goal-system panorama contract must define planning whiteboard as a full projection",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "缺失行解释成用户隐藏",
  "mod-goal-system panorama contract must forbid interpreting missing projection rows as hidden cards",
);
requireInSource(
  failures,
  whiteboardScreenSource,
  "canCreateGroup={!isPanoramaBoard}",
  "WhiteboardScreen must hide generic group creation in planning panorama",
);
requireInSource(
  failures,
  whiteboardScreenSource,
  "canDeleteSelected={canDeleteSelectedCards}",
  "WhiteboardScreen must allow deleting panorama local cards while keeping planning projections protected",
);
requireInSource(
  failures,
  whiteboardHeaderSource,
  "canDeleteSelected = true",
  "WhiteboardHeader must support hiding selected-card deletion",
);
requireInSource(
  failures,
  whiteboardHeaderSource,
  "canCreateGroup = true",
  "WhiteboardHeader must support hiding generic group creation",
);
requireInSource(
  failures,
  whiteboardCanvasLayersSource,
  'const visibleGroups = boardType === "panorama" ? [] : groups',
  "Planning panorama must not render stage group frames",
);
requireInSource(
  failures,
  whiteboardDragHandlersSource,
  "protectedPlanIds",
  "Planning panorama selected-card deletion must protect planning cards separately from local cards",
);
requireInSource(
  failures,
  whiteboardDragHandlersSource,
  "规划空间不使用分组框",
  "Planning panorama group create/delete/rename must be blocked in the drag handler",
);
requireInSource(
  failures,
  whiteboardRadialMenuSource,
  "return THOUGHT_RADIAL_ITEMS",
  "Planning panorama blank long-press menu must reuse the ordinary six-slot whiteboard menu",
);
requireInSource(
  failures,
  whiteboardRadialMenuSource,
  "规划空间不使用分组框",
  "Planning panorama radial group action must not create manual groups",
);
requireNotInSource(
  failures,
  whiteboardRadialMenuSource,
  "PANORAMA_RADIAL_ITEMS",
  "Planning panorama radial menu must not keep a second panorama-only action set",
);
requireNotInSource(
  failures,
  whiteboardRadialMenuSource,
  'key: "import_action"',
  "Planning panorama radial menu must not expose an independent action card slot",
);
[
  "CURRENT_PLAN_FILTER_SQL",
  "p.status IS NULL OR p.status NOT IN ('done','farewell')",
  "p.start_date IS NULL OR p.start_date = '' OR p.start_date <= ?",
  "p.end_date IS NULL OR p.end_date = '' OR p.end_date >= ?",
].forEach((snippet) =>
  requireInSource(
    failures,
    planningProjectionReadSource,
    snippet,
    `Planning projection read must filter current planning nodes: ${snippet}`,
  ),
);
[
  "CURRENT_STAGE_FILTER_SQL",
  "status IS NULL OR status NOT IN ('completed','done','farewell')",
  "start_date IS NULL OR start_date = '' OR start_date <= ?",
  "end_date IS NULL OR end_date = '' OR end_date >= ?",
].forEach((snippet) =>
  requireInSource(
    failures,
    planningProjectionLayoutSource,
    snippet,
    `Planning projection layout must filter current stages/projects: ${snippet}`,
  ),
);
requireNotInSource(
  failures,
  whiteboardDragHandlersSource,
  "clearPlanningCardProjection",
  "Planning panorama must not clear planning_board_items from selected-card deletion",
);
requireNotInSource(
  failures,
  planningProjectionMutationsSource,
  "clearPlanningCardProjection",
  "Planning projection mutations must not expose a card-hiding helper for active planning nodes",
);

const allowedLegacyGoalFiles = new Set([
  "src/shared/navigation/openWhiteboard.js",
  "src/features/Thought/components/whiteboard/WhiteboardCanvas.js",
  "src/features/Thought/components/whiteboard/WhiteboardHeader.js",
  "src/features/Thought/hooks/useBoardType.ts",
  "src/features/Thought/hooks/useWhiteboardData.ts",
  "src/features/Thought/hooks/useWhiteboardLifecycle.ts",
  "src/features/Thought/hooks/whiteboard.types.ts",
  "src/features/Thought/screens/WhiteboardScreen.js",
]);

collectSourceFiles(srcDir).forEach((filePath) => {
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

exitIfFailures(
  "Planning projection contract audit",
  failures,
  "Planning projection contract OK.",
);
