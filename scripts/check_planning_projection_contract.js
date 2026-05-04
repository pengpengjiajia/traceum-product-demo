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
  "const activeStageIds = new Set<string>();",
  "planningProjectionLayout must track active stage groups explicitly",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "if (projects.length === 0)",
  "planningProjectionLayout must skip empty stage groups",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "deleteInactiveStageGroups(resolvedBoardId, activeStageIds)",
  "planningProjectionLayout must clean empty/inactive stage group projections",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "cleanupBoardGroupProjection(group.id)",
  "planningProjectionLayout must remove duplicate stage groups through group cleanup",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "SELECT id, stage_id FROM board_groups WHERE board_id = ?",
  "planningProjectionLayout must inspect every planning board group during cleanup",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "if (!group.stage_id || !activeStageIds.has(group.stage_id))",
  "planningProjectionLayout must delete invalid or missing stage group projections",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "normalizeStageGroupTitle(stage.title) || stage.id",
  "planningProjectionLayout must dedupe same-title stages before creating groups",
);
requireInSource(
  failures,
  planningProjectionLayoutSource,
  "stageSlotByTitle",
  "planningProjectionLayout must merge same-title stage projects into one group slot",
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
  "UPDATE board_groups SET title = ? WHERE id = ?",
  "planningProjectionLayout must preserve existing stage group coordinates",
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
  /navigation\.replace\("Whiteboard",\s*\{[\s\S]{0,120}boardType:\s*"panorama"/,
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
  'if (paramGoalId) return "legacy_goal";',
  "useBoardType is missing legacy goal detection by paramGoalId",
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
  "空阶段不占画布",
  "mod-goal-system panorama contract is missing the empty-stage projection rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "同一个 `board_id + stage_id` 只能保留一个分组框",
  "mod-goal-system panorama contract is missing the stage-group dedupe rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "Stage 分组框复用普通白板中性灰分组框结构",
  "mod-goal-system panorama contract is missing the neutral stage-group rule",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "已有规划卡片坐标、Stage 分组框坐标/尺寸必须保留用户手动调整结果",
  "mod-goal-system panorama contract must preserve manual planning whiteboard coordinates",
);
requireInSource(
  failures,
  panoramaSkillSource,
  "统一规划白板不提供隐藏活跃目标 / 项目 / 阶段分组的能力",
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
  "canDeleteSelected={!isPanoramaBoard}",
  "WhiteboardScreen must hide selected-card deletion in planning panorama",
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
  'titleEditable={boardType !== "panorama"}',
  "Planning panorama stage group titles must not expose board-level rename/delete prompts",
);
requireInSource(
  failures,
  whiteboardDragHandlersSource,
  "规划空间是完整投影",
  "Planning panorama selected-card deletion must be blocked in the drag handler",
);
requireInSource(
  failures,
  whiteboardDragHandlersSource,
  "规划空间分组来自阶段",
  "Planning panorama group create/delete/rename must be blocked in the drag handler",
);
requireInSource(
  failures,
  whiteboardRadialMenuSource,
  "PANORAMA_RADIAL_ITEMS",
  "Planning panorama blank long-press menu must use explicit panorama radial actions",
);
requireInSource(
  failures,
  whiteboardRadialMenuSource,
  'key: "import_goal"',
  "Planning panorama radial menu must expose goal import",
);
requireInSource(
  failures,
  whiteboardRadialMenuSource,
  'key: "import_action"',
  "Planning panorama radial menu must expose action import",
);
requireInSource(
  failures,
  whiteboardRadialMenuSource,
  "规划空间分组来自阶段",
  "Planning panorama radial group action must not create manual stage groups",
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
