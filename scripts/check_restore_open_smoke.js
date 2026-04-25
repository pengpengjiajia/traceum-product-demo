const {
  applyCurrentSchema,
  applyFixture,
  applyMigrationColumnGuards,
  createTempDb,
  ensurePlanningBoardThought,
  ensurePlanningGoalLinksData,
  ensureSqliteBinary,
  extractPlanningBoardId,
  extractStringArray,
  getPlanningBoardCardsData,
  getPlanningBoardLinksData,
  getPlanningGoalsData,
  getPlanningProjectActionsData,
  getPlanningProjectsByGoalData,
  loadRowsByTable,
  queryFirst,
  readSource,
  removeTempDb,
  restoreRowsByTable,
} = require("./lib/sqliteRuntimeHarness");

const backupSource = readSource("src/shared/database/backup.ts");
const projectionReadSource = readSource("src/shared/database/planningProjectionRead.ts");
const backupTables = extractStringArray(
  "src/shared/database/backupSchema.js",
  "BACKUP_TABLES",
);

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requirePattern = (source, pattern, label) => {
  if (!pattern.test(source)) {
    failures.push(label);
  }
};

[
  "deriveLegacyPlanningProjectionRows(",
  'addColumnIfNotExists(db, "plans", "date", "TEXT")',
  'addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT")',
].forEach((snippet) =>
  requireInSource(
    backupSource,
    snippet,
    `backup.ts missing restore-open smoke snippet: ${snippet}`,
  ),
);

requirePattern(
  backupSource,
  /for \(const table of (BACKUP_TABLES|backupTables)\)/,
  "backup.ts missing restore-open table replay loop",
);

[
  "LEFT JOIN planning_board_items projection",
  "FROM planning_board_items projection",
  "AND p.deleted_at IS NULL",
].forEach((snippet) =>
  requireInSource(
    projectionReadSource,
    snippet,
    `planningProjectionRead.ts missing restore-open snippet: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const sourceTemp = createTempDb("app-restore-open-source");
  const targetTemp = createTempDb("app-restore-open-target");

  try {
    applyCurrentSchema(sourceTemp.dbPath);
    applyMigrationColumnGuards(sourceTemp.dbPath);
    applyFixture(sourceTemp.dbPath, "fixtures/db/legacy_backup_source.sql");
    const sourceRows = loadRowsByTable(sourceTemp.dbPath, backupTables);

    applyCurrentSchema(targetTemp.dbPath);
    applyMigrationColumnGuards(targetTemp.dbPath);
    restoreRowsByTable(targetTemp.dbPath, sourceRows);
    ensurePlanningBoardThought(targetTemp.dbPath);
    ensurePlanningGoalLinksData(targetTemp.dbPath);

    const boardId = extractPlanningBoardId();
    const goals = getPlanningGoalsData(targetTemp.dbPath, boardId);
    const projects = getPlanningProjectsByGoalData(
      targetTemp.dbPath,
      "goal_backup_runtime",
      boardId,
    );
    const actions = getPlanningProjectActionsData(
      targetTemp.dbPath,
      "project_backup_runtime",
    );
    const cards = getPlanningBoardCardsData(targetTemp.dbPath, boardId);
    const links = getPlanningBoardLinksData(targetTemp.dbPath, boardId);

    const boardThought = queryFirst(
      targetTemp.dbPath,
      `SELECT id, status FROM thoughts WHERE id = '${boardId}'`,
    );
    if (boardThought?.status !== "__planning_board__") {
      failures.push(
        `restore-open smoke missing planning board thought (${JSON.stringify(boardThought)})`,
      );
    }

    if (goals.length !== 1 || goals[0].id !== "goal_backup_runtime") {
      failures.push(`restore-open goals smoke mismatch (${JSON.stringify(goals)})`);
    }

    if (projects.length !== 1 || projects[0].id !== "project_backup_runtime") {
      failures.push(
        `restore-open projects smoke mismatch (${JSON.stringify(projects)})`,
      );
    }

    if (actions.length !== 1 || actions[0].id !== "habit_backup_runtime") {
      failures.push(`restore-open actions smoke mismatch (${JSON.stringify(actions)})`);
    }

    const cardIds = cards.map((card) => card.id);
    if (JSON.stringify(cardIds) !== JSON.stringify([
      "goal_backup_runtime",
      "project_backup_runtime",
    ])) {
      failures.push(`restore-open cards smoke mismatch (${JSON.stringify(cards)})`);
    }

    if (
      links.length !== 1 ||
      links[0].source_id !== "plan_goal_backup_runtime" ||
      links[0].target_id !== "plan_project_backup_runtime"
    ) {
      failures.push(`restore-open links smoke mismatch (${JSON.stringify(links)})`);
    }

    const derivedProjection = queryFirst(
      targetTemp.dbPath,
      "SELECT COUNT(*) AS count FROM planning_board_items",
    );
    if ((derivedProjection?.count || 0) !== 2) {
      failures.push(
        `restore-open expected 2 derived planning projection rows, received ${derivedProjection?.count || 0}`,
      );
    }
  } finally {
    removeTempDb(sourceTemp.dir);
    removeTempDb(targetTemp.dir);
  }
} catch (error) {
  failures.push(error.message);
}

if (failures.length > 0) {
  console.error("Restore-open smoke failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Restore-open smoke OK: restored planning data can bootstrap the panorama board and produce readable goals/projects/actions/cards/links.",
);
