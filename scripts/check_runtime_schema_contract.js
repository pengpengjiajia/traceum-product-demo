const path = require("path");

const {
  applyCurrentSchema,
  applyFixture,
  applyMigrationColumnGuards,
  applyPlanningRuntimeMigrations,
  createTempDb,
  ensureSqliteBinary,
  getTableColumns,
  queryFirst,
  queryRows,
  readSource,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");

const migrationSource = [
  readSource("src/shared/database/migrations/runCoreMigrations.js"),
  readSource("src/shared/database/migrations/planningRuntimeMigrations.js"),
].join("\n");

const failures = [];

const requireInSource = (snippet, label) => {
  if (!migrationSource.includes(snippet)) {
    failures.push(label);
  }
};

[
  "SELECT id, status FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
  '"默认阶段"',
  "SET stage_id = ?, updated_at = ?",
  'AND type = "project"',
  "INSERT OR IGNORE INTO planning_board_items",
  "UPDATE links SET target_type = (",
  "UPDATE links SET source_type = (",
].forEach((snippet) => {
  requireInSource(snippet, `runCoreMigrations missing planning runtime snippet: ${snippet}`);
});

const assertColumns = (dbPath, table, requiredColumns) => {
  const columns = new Set(getTableColumns(dbPath, table));
  requiredColumns.forEach((column) => {
    if (!columns.has(column)) {
      failures.push(`${table} missing runtime compatibility column: ${column}`);
    }
  });
};

const checkCompatibilityFixture = () => {
  const { dir, dbPath } = createTempDb("app-runtime-schema");
  try {
    applyFixture(dbPath, "fixtures/db/legacy_missing_runtime_columns.sql");
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);

    assertColumns(dbPath, "thoughts", ["deleted_at", "tag_label"]);
    assertColumns(dbPath, "items", ["uncategorized_since", "deleted_at"]);
    assertColumns(dbPath, "plans", ["deleted_at"]);
    assertColumns(dbPath, "links", ["source_port", "target_port"]);
    assertColumns(dbPath, "board_groups", ["category_id", "stage_id"]);
    assertColumns(dbPath, "stages", ["sort_order", "start_date", "end_date", "images"]);
  } finally {
    removeTempDb(dir);
  }
};

const checkPlanningFixture = () => {
  const { dir, dbPath } = createTempDb("app-runtime-planning");
  try {
    applyFixture(dbPath, "fixtures/db/legacy_planning_projection.sql");
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);
    applyPlanningRuntimeMigrations(dbPath);

    const stageCount = queryFirst(
      dbPath,
      "SELECT COUNT(*) AS count FROM stages WHERE plan_id = 'goal_runtime_panorama'",
    );
    if ((stageCount?.count || 0) !== 1) {
      failures.push(
        `planning fixture expected 1 seeded stage for goal_runtime_panorama, received ${stageCount?.count || 0}`,
      );
    }

    const project = queryFirst(
      dbPath,
      "SELECT stage_id FROM plans WHERE id = 'project_runtime_panorama'",
    );
    if (!project?.stage_id) {
      failures.push("planning fixture project_runtime_panorama was not reassigned to seeded stage");
    }

    const projectionRows = queryRows(
      dbPath,
      "SELECT plan_id, board_id FROM planning_board_items ORDER BY plan_id",
    );
    if (projectionRows.length !== 2) {
      failures.push(
        `planning fixture expected 2 planning_board_items rows, received ${projectionRows.length}`,
      );
    }

    const migratedLink = queryFirst(
      dbPath,
      "SELECT source_type, target_type FROM links WHERE id = 'link_runtime_plan_types'",
    );
    if (
      migratedLink?.source_type !== "goal" ||
      migratedLink?.target_type !== "project"
    ) {
      failures.push(
        `planning fixture link types did not migrate from plan → goal/project (${JSON.stringify(migratedLink)})`,
      );
    }
  } finally {
    removeTempDb(dir);
  }
};

try {
  ensureSqliteBinary();
  checkCompatibilityFixture();
  checkPlanningFixture();
} catch (error) {
  failures.push(error.message);
}

if (failures.length > 0) {
  console.error("Runtime schema contract audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Runtime schema contract OK: legacy compatibility columns and planning runtime migrations succeed on SQLite fixtures.",
);
