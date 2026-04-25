const {
  applyCurrentSchema,
  applyFixture,
  createTempDb,
  ensureSqliteBinary,
  extractStringArray,
  loadRowsByTable,
  queryFirst,
  queryRows,
  readSource,
  removeTempDb,
  restoreRowsByTable,
} = require("./lib/sqliteRuntimeHarness");

const backupSource = readSource("src/shared/database/backup.ts");
const backupTables = extractStringArray(
  "src/shared/database/backupSchema.js",
  "BACKUP_TABLES",
);

const failures = [];

const requireInSource = (snippet, label) => {
  if (!backupSource.includes(snippet)) {
    failures.push(label);
  }
};

const requirePattern = (pattern, label) => {
  if (!pattern.test(backupSource)) {
    failures.push(label);
  }
};

[
  'addColumnIfNotExists(db, "plans", "date", "TEXT")',
  'addColumnIfNotExists(db, "plans", "images", "TEXT")',
  'addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT")',
  "deriveLegacyPlanningProjectionRows(",
].forEach((snippet) => {
  requireInSource(snippet, `backup.ts missing runtime restore snippet: ${snippet}`);
});

requirePattern(
  /for \(const table of (BACKUP_TABLES|backupTables)\)/,
  "backup.ts missing runtime restore table replay loop",
);
requirePattern(
  /for \(const table of (BACKUP_CLEAR_ORDER|backupClearOrder)\)/,
  "backup.ts missing runtime restore clear loop",
);

const assertCount = (dbPath, table, expected) => {
  const row = queryFirst(dbPath, `SELECT COUNT(*) AS count FROM ${table}`);
  if ((row?.count || 0) !== expected) {
    failures.push(`${table} expected ${expected} rows after restore, received ${row?.count || 0}`);
  }
};

try {
  ensureSqliteBinary();

  const sourceTemp = createTempDb("app-roundtrip-source");
  const targetTemp = createTempDb("app-roundtrip-target");

  try {
    applyCurrentSchema(sourceTemp.dbPath);
    applyFixture(sourceTemp.dbPath, "fixtures/db/legacy_backup_source.sql");

    const sourceRows = loadRowsByTable(sourceTemp.dbPath, backupTables);
    if ((sourceRows.planning_board_items || []).length !== 0) {
      failures.push("legacy backup fixture must start without planning_board_items rows");
    }

    applyCurrentSchema(targetTemp.dbPath);
    restoreRowsByTable(targetTemp.dbPath, sourceRows);

    const plansColumns = queryRows(targetTemp.dbPath, "PRAGMA table_info(plans)");
    const planColumnNames = new Set(plansColumns.map((column) => column.name));
    if (!planColumnNames.has("date")) {
      failures.push("restore target did not add plans.date compatibility column");
    }
    if (!planColumnNames.has("images")) {
      failures.push("restore target did not retain plans.images column");
    }

    assertCount(targetTemp.dbPath, "plans", 3);
    assertCount(targetTemp.dbPath, "stages", 1);
    assertCount(targetTemp.dbPath, "links", 1);
    assertCount(targetTemp.dbPath, "habit_logs", 1);
    assertCount(targetTemp.dbPath, "planning_board_items", 2);

    const restoredHabit = queryFirst(
      targetTemp.dbPath,
      "SELECT date, images FROM plans WHERE id = 'habit_backup_runtime'",
    );
    if (restoredHabit?.date !== "2026-04-17") {
      failures.push(
        `restored habit_backup_runtime lost legacy plans.date (${JSON.stringify(restoredHabit)})`,
      );
    }

    if (restoredHabit?.images !== '["file://habit-runtime.png"]') {
      failures.push(
        `restored habit_backup_runtime images drifted (${JSON.stringify(restoredHabit)})`,
      );
    }

    const restoredProjection = queryRows(
      targetTemp.dbPath,
      "SELECT plan_id FROM planning_board_items ORDER BY plan_id",
    ).map((row) => row.plan_id);
    const expectedProjection = ["goal_backup_runtime", "project_backup_runtime"];
    if (JSON.stringify(restoredProjection) !== JSON.stringify(expectedProjection)) {
      failures.push(
        `restored planning projection mismatch (${JSON.stringify(restoredProjection)})`,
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
  console.error("Migration round-trip runtime audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Migration round-trip runtime OK: legacy backup payload restores into current SQLite schema without losing planning projection or compat columns.",
);
