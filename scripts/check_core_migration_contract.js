const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();

const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const migrationSource = read("src/shared/database/migrations/runCoreMigrations.js");
const compatibilitySource = read("src/shared/database/migrations/compatibilityColumns.js");
const helperSource = read("src/shared/database/migrations/addColumnIfNotExists.js");
const coreSource = read("src/shared/database/core.js");
const planningContractSource = read("docs/contracts/planning_database_contract.md");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

requireInSource(
  helperSource,
  "export const addColumnIfNotExists = async (db, table, column, definition) => {",
  "addColumnIfNotExists helper missing four-argument database signature",
);

[
  'await addColumnIfNotExists(db, "thoughts", "deleted_at", "INTEGER DEFAULT NULL");',
  'await addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT");',
  'await addColumnIfNotExists(db, "items", "deleted_at", "INTEGER DEFAULT NULL");',
  'await addColumnIfNotExists(db, "plans", "deleted_at", "INTEGER DEFAULT NULL");',
  'await addColumnIfNotExists(db, "items", "uncategorized_since", "INTEGER");',
  'await addColumnIfNotExists(db, "links", "source_port", "TEXT");',
  'await addColumnIfNotExists(db, "links", "target_port", "TEXT");',
  'await addColumnIfNotExists(db, "board_groups", "category_id", "TEXT");',
  'await addColumnIfNotExists(db, "board_groups", "stage_id", "TEXT");',
  'await addColumnIfNotExists(db, "stages", "sort_order", "INTEGER DEFAULT 0");',
  'await addColumnIfNotExists(db, "stages", "start_date", "TEXT");',
  'await addColumnIfNotExists(db, "stages", "end_date", "TEXT");',
  'await addColumnIfNotExists(db, "stages", "images", "TEXT");',
].forEach((snippet) => {
  requireInSource(
    compatibilitySource,
    snippet,
    `compatibilityColumns missing migration guard: ${snippet}`,
  );
});

if (/addColumnIfNotExists\(".*?"/.test(migrationSource)) {
  failures.push(
    "runCoreMigrations still contains legacy addColumnIfNotExists calls without db",
  );
}

if (/\bdb\.(runAsync|execAsync|getAllAsync|getFirstAsync)\b/.test(migrationSource)) {
  failures.push("runCoreMigrations must stay orchestration-only; move SQL into migration submodules");
}

[
  "ensureCompatibilityColumns(db)",
  "runEarlyLegacyDataMigrations(db)",
  "migratePlanningProjection(db, planningBoardId)",
].forEach((snippet) => {
  requireInSource(
    migrationSource,
    snippet,
    `runCoreMigrations missing migration orchestrator call: ${snippet}`,
  );
});

requireInSource(
  coreSource,
  "await runCoreMigrations({",
  "core.js missing runCoreMigrations bootstrap",
);
requireInSource(
  coreSource,
  "db,",
  "core.js does not pass db into runCoreMigrations bootstrap",
);
requireInSource(
  planningContractSource,
  "`npm run audit:core-migrations`",
  "planning_database_contract.md missing core migration audit command",
);

if (failures.length > 0) {
  console.error("Core migration contract audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Core migration contract OK: legacy databases receive required column guards before planning and backup flows run.",
);
