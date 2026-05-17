const {
  applyCurrentSchema,
  applyFixture,
  applyMigrationColumnGuards,
  applyPlanningRuntimeMigrations,
  createTempDb,
  ensurePlanningBoardThought,
  ensurePlanningGoalLinksData,
  ensureSqliteBinary,
  execSql,
  extractPlanningBoardId,
  getPlanningBoardCardsData,
  getPlanningBoardLinksData,
  getPlanningGoalsData,
  getPlanningProjectActionsData,
  getPlanningProjectsByGoalData,
  queryFirst,
  queryRows,
  readSource,
  removeTempDb,
  sqlLiteral,
} = require("./lib/sqliteRuntimeHarness");

const boardRegistrySource = readSource("src/shared/database/board/boardRegistry.js");
const projectionReadSource = readSource("src/shared/database/planningProjectionRead.ts");
const projectionLinksSource = readSource("src/shared/database/planningProjectionLinks.ts");
const projectionLayoutSource = readSource("src/shared/database/planningProjectionLayout.ts");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requireNotInSource = (source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

[
  "__planning_board__",
  "INSERT INTO thoughts (id, title, type, status, created_at, updated_at)",
  "DEFAULT_PLANNING_BOARD_ID",
  "mergeLegacyPlanningBoard",
  "UPDATE thoughts SET parent_id = ? WHERE parent_id = ?",
  "const PROTECTED_BOARD_IDS = new Set([",
  "UNCATEGORIZED_BOARD_ID",
  "const reservedBoardIds = new Set([",
  "...PROTECTED_BOARD_IDS",
].forEach((snippet) =>
  requireInSource(
    boardRegistrySource,
    snippet,
    `boardRegistry.js missing planning board bootstrap snippet: ${snippet}`,
  ),
);

[
  "const allBoards = await db.getAllAsync",
  "hardDeleteThoughtTree(db, board.id)",
].forEach((snippet) =>
  requireNotInSource(
    boardRegistrySource,
    snippet,
    `cleanupSubcategoryBoards must not sweep-delete the canonical planning board: ${snippet}`,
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

[
  "const deleteInactivePlanProjectionRows = async (boardId: string)",
  "AND NOT EXISTS (",
  "p.type IN ('goal','project')",
  "CURRENT_PLAN_FILTER_SQL_FOR_ROW",
].forEach((snippet) =>
  requireInSource(
    projectionLayoutSource,
    snippet,
    `planningProjectionLayout.ts missing projection-preservation snippet: ${snippet}`,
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

    const boardId = extractPlanningBoardId();
    const legacyBoardId = "legacy_plan_board_runtime";
    execSql(
      dbPath,
      `
      INSERT INTO thoughts (id, title, type, status, created_at, updated_at)
      VALUES (${sqlLiteral(legacyBoardId)}, '旧规划空间', 'board', '__planning_board__', 1700000008000, 1700000008000);
      INSERT INTO thoughts (id, title, type, parent_id, board_x, board_y, created_at, updated_at)
      VALUES ('thought_legacy_private', '旧白板本地卡', 'thought', ${sqlLiteral(legacyBoardId)}, 1660, 1880, 1700000008001, 1700000008001);
      INSERT INTO thoughts (id, title, type, parent_id, created_at, updated_at)
      VALUES ('thought_legacy_import_source', '旧白板导入源', 'thought', 'cat_thought_uncategorized', 1700000008002, 1700000008002);
      INSERT INTO board_thought_items (board_id, thought_id, x, y, created_at, updated_at)
      VALUES (${sqlLiteral(legacyBoardId)}, 'thought_legacy_import_source', 1760, 1980, 1700000008003, 1700000008003);
      INSERT INTO planning_board_items (board_id, plan_id, x, y, created_at, updated_at)
      VALUES (${sqlLiteral(legacyBoardId)}, 'project_runtime_panorama', 1880, 2080, 1700000008004, 1700000008004);
      `,
    );

    const planningBoard = ensurePlanningBoardThought(dbPath);
    ensurePlanningGoalLinksData(dbPath);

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

    const legacyBoard = queryFirst(
      dbPath,
      `SELECT status FROM thoughts WHERE id = ${sqlLiteral(legacyBoardId)}`,
    );
    if (legacyBoard?.status !== "__legacy_planning_board__") {
      failures.push(`legacy planning board was not retired (${JSON.stringify(legacyBoard)})`);
    }

    const migratedPrivateCard = queryFirst(
      dbPath,
      "SELECT parent_id FROM thoughts WHERE id = 'thought_legacy_private'",
    );
    if (migratedPrivateCard?.parent_id !== boardId) {
      failures.push(
        `legacy private thought card was not moved to canonical planning board (${JSON.stringify(migratedPrivateCard)})`,
      );
    }

    const legacyProjectionRows = queryRows(
      dbPath,
      `SELECT board_id, thought_id FROM board_thought_items WHERE thought_id = 'thought_legacy_import_source'`,
    );
    if (
      legacyProjectionRows.length !== 1 ||
      legacyProjectionRows[0]?.board_id !== boardId
    ) {
      failures.push(
        `legacy imported thought projection was not moved to canonical planning board (${JSON.stringify(legacyProjectionRows)})`,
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
