const {
  applyCurrentSchema,
  applyFixture,
  applyMigrationColumnGuards,
  applyPlanningRuntimeMigrations,
  createTempDb,
  ensurePlanningBoardThought,
  ensurePlanningGoalLinksData,
  ensureSqliteBinary,
  extractPlanningBoardId,
  getPlanningBoardCardsData,
  getPlanningBoardLinksData,
  getPlanningGoalsData,
  getPlanningProjectActionsData,
  getPlanningProjectsByGoalData,
  queryFirst,
  readSource,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");

const boardRegistrySource = readSource("src/shared/database/board/boardRegistry.js");
const projectionReadSource = readSource("src/shared/database/planningProjectionRead.ts");
const projectionLinksSource = readSource("src/shared/database/planningProjectionLinks.ts");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

[
  "__planning_board__",
  "INSERT INTO thoughts (id, title, type, status, created_at, updated_at)",
].forEach((snippet) =>
  requireInSource(
    boardRegistrySource,
    snippet,
    `boardRegistry.js missing planning board bootstrap snippet: ${snippet}`,
  ),
);

[
  "LEFT JOIN planning_board_items projection",
  "FROM planning_board_items projection",
  "AND p.deleted_at IS NULL",
  "p.type IN ('goal', 'project')",
].forEach((snippet) =>
  requireInSource(
    projectionReadSource,
    snippet,
    `planningProjectionRead.ts missing smoke snippet: ${snippet}`,
  ),
);

[
  "auto_goal_project",
  "plan_${goal.id}",
  "source_port, target_port",
].forEach((snippet) =>
  requireInSource(
    projectionLinksSource,
    snippet,
    `planningProjectionLinks.ts missing smoke snippet: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-planning-open");
  try {
    applyFixture(dbPath, "fixtures/db/legacy_planning_projection.sql");
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);
    applyPlanningRuntimeMigrations(dbPath);

    const planningBoard = ensurePlanningBoardThought(dbPath);
    ensurePlanningGoalLinksData(dbPath);

    const boardId = extractPlanningBoardId();
    const goals = getPlanningGoalsData(dbPath, boardId);
    const projects = getPlanningProjectsByGoalData(
      dbPath,
      "goal_runtime_panorama",
      boardId,
    );
    const actions = getPlanningProjectActionsData(
      dbPath,
      "project_runtime_panorama",
    );
    const cards = getPlanningBoardCardsData(dbPath, boardId);
    const links = getPlanningBoardLinksData(dbPath, boardId);

    if (planningBoard?.id !== boardId) {
      failures.push(
        `planning board bootstrap returned unexpected board id (${JSON.stringify(planningBoard)})`,
      );
    }

    const boardThought = queryFirst(
      dbPath,
      `SELECT id, status FROM thoughts WHERE id = '${boardId}'`,
    );
    if (boardThought?.status !== "__planning_board__") {
      failures.push(
        `planning board thought missing or invalid (${JSON.stringify(boardThought)})`,
      );
    }

    if (goals.length !== 1 || goals[0].id !== "goal_runtime_panorama") {
      failures.push(`planning goals smoke mismatch (${JSON.stringify(goals)})`);
    }

    if (projects.length !== 1 || projects[0].id !== "project_runtime_panorama") {
      failures.push(`planning projects smoke mismatch (${JSON.stringify(projects)})`);
    }

    if (actions.length !== 1 || actions[0].id !== "habit_runtime_panorama") {
      failures.push(`planning actions smoke mismatch (${JSON.stringify(actions)})`);
    }

    const cardIds = cards.map((card) => card.id);
    if (JSON.stringify(cardIds) !== JSON.stringify([
      "goal_runtime_panorama",
      "project_runtime_panorama",
    ])) {
      failures.push(`planning cards smoke mismatch (${JSON.stringify(cards)})`);
    }

    if (
      links.length !== 1 ||
      links[0].source_id !== "plan_goal_runtime_panorama" ||
      links[0].target_id !== "plan_project_runtime_panorama"
    ) {
      failures.push(`planning links smoke mismatch (${JSON.stringify(links)})`);
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(error.message);
}

if (failures.length > 0) {
  console.error("Planning open smoke failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Planning open smoke OK: panorama board bootstrap, goals/projects/actions queries, cards, and auto links are all readable from SQLite runtime fixtures.",
);
