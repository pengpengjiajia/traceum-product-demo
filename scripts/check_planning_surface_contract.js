const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");

const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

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
const planPanoramaDataSource = read("src/features/Schedule/hooks/usePlanPanoramaData.js");
const planDetailSource = read("src/features/Schedule/components/PlanDetailModal.js");
const planDetailBodySource = read(
  "src/features/Schedule/components/plan-detail/PlanDetailBody.js",
);
const projectDetailSource = read("src/features/Schedule/components/ProjectDetailModal.js");
const projectDetailBodySource = read(
  "src/features/Schedule/components/project-detail/ProjectDetailBody.js",
);
const whiteboardScreenSource = read("src/features/Thought/screens/WhiteboardScreen.js");
const boardTypeSource = read("src/features/Thought/hooks/useBoardType.ts");
const legacyCompatSource = read("src/shared/database/legacyPlanningCompat.ts");
const planningContractSource = read("docs/planning_database_contract.md");
const panoramaSkillSource = read(".agents/skills/mod-goal-system/resources/panorama.md");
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
  "usePlanPanoramaData({ plans })",
  "PlanPanoramaScreen is not using the planning-specific panorama data hook",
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
    failures.push(`Unexpected legacy_goal usage outside compatibility boundary: ${relativePath}`);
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
  "Planning surface contract OK: panorama board is the active planning surface, detail modals route to BioDetail, and legacy goal boards are constrained to redirect-only compatibility paths.",
);
