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

const planPanoramaSource = read("src/features/Schedule/screens/PlanPanoramaScreen.js");
const planDetailSource = read("src/features/Schedule/components/PlanDetailModal.js");
const projectDetailSource = read("src/features/Schedule/components/ProjectDetailModal.js");
const whiteboardScreenSource = read("src/features/Thought/screens/WhiteboardScreen.js");
const boardTypeSource = read("src/features/Thought/hooks/useBoardType.ts");
const legacyCompatSource = read("src/shared/database/legacyPlanningCompat.ts");
const planningContractSource = read("docs/planning_database_contract.md");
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
  planDetailSource,
  "const board = await getOrCreatePlanningBoard();",
  "PlanDetailModal is not using getOrCreatePlanningBoard()",
  failures,
);
requireInSource(
  planDetailSource,
  'params: { board, boardType: "panorama" }',
  "PlanDetailModal is not routing project planning to panorama board",
  failures,
);

requireInSource(
  projectDetailSource,
  "const board = await getOrCreatePlanningBoard();",
  "ProjectDetailModal is not using getOrCreatePlanningBoard()",
  failures,
);
requireInSource(
  projectDetailSource,
  'boardType: "panorama"',
  "ProjectDetailModal is not routing project planning to panorama board",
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
  "Planning surface contract OK: panorama board is the active planning surface and legacy goal boards are constrained to redirect-only compatibility paths.",
);
