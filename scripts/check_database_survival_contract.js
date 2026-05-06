const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();

const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const listSourceFiles = (directory) => {
  const absoluteDirectory = path.join(rootDir, directory);
  const entries = fs.readdirSync(absoluteDirectory, { withFileTypes: true });

  return entries.flatMap((entry) => {
    const relativePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return listSourceFiles(relativePath);
    }

    return /\.(js|jsx|ts|tsx)$/.test(entry.name) ? [relativePath] : [];
  });
};

const normalizeSql = (sql) => sql.replace(/\s+/g, " ").trim().toUpperCase();

const failures = [];
const sourceFiles = listSourceFiles("src");
const sources = sourceFiles.map((file) => ({
  file,
  source: read(file),
}));

const forbiddenRuntimeSnippets = [
  "deleteDatabase",
  "deleteDatabaseAsync",
  "SQLite.deleteDatabase",
  "SQLite.deleteDatabaseAsync",
  "AsyncStorage.clear(",
];

sources.forEach(({ file, source }) => {
  forbiddenRuntimeSnippets.forEach((snippet) => {
    if (source.includes(snippet)) {
      failures.push(`${file} contains forbidden data-erasure API: ${snippet}`);
    }
  });

  const databaseFileDelete = /FileSystem\.deleteAsync\s*\([^)]*(?:\.db|DATABASE_NAME|item_tracker)/s;
  if (databaseFileDelete.test(source)) {
    failures.push(`${file} can delete a SQLite database file`);
  }

  [...source.matchAll(/\bDROP\s+TABLE\b[^;]*;/gi)].forEach((match) => {
    const statement = normalizeSql(match[0]);
    const isAllowedLinksRebuild =
      file === "src/shared/database/migrations/legacyDataMigrations.js" &&
      statement === "DROP TABLE LINKS;";
    const isAllowedTemporaryLinksRebuildCleanup =
      file === "src/shared/database/migrations/legacyDataMigrations.js" &&
      statement === "DROP TABLE IF EXISTS LINKS_NEW;";
    const removedLegacyConfigTable = ["DROP TABLE IF EXISTS TAG", 'WEIGHTS");'].join("_");
    const isAllowedLegacyConfigRemoval =
      file === "src/shared/database/migrations/legacyDataMigrations.js" &&
      statement === removedLegacyConfigTable;
    const isAllowedFocusSessionsNullableMigration =
      file === "src/shared/database/migrations/compatibilityColumns.js" &&
      [
        "DROP TABLE IF EXISTS FOCUS_SESSIONS_NEW;",
        "DROP TABLE FOCUS_SESSIONS;",
      ].includes(statement);

    if (
      !isAllowedLinksRebuild &&
      !isAllowedTemporaryLinksRebuildCleanup &&
      !isAllowedLegacyConfigRemoval &&
      !isAllowedFocusSessionsNullableMigration
    ) {
      failures.push(`${file} contains non-allowlisted DROP TABLE: ${match[0].trim()}`);
    }
  });
});

const ddlSource = read("src/shared/database/schema/databaseDdl.js");
const backupSchemaSource = read("src/shared/database/backupSchema.js");
const migrationSource = [
  read("src/shared/database/migrations/runCoreMigrations.js"),
  read("src/shared/database/migrations/legacyDataMigrations.js"),
].join("\n");
const guardSource = read("src/shared/database/migrations/migrationGuards.js");
const backupSource = read("src/shared/database/backup.ts");
const coreSource = read("src/shared/database/core.js");

[
  "CREATE TABLE IF NOT EXISTS migration_meta",
  "key TEXT PRIMARY KEY NOT NULL",
  "executed_at INTEGER NOT NULL",
].forEach((snippet) => {
  if (!ddlSource.includes(snippet)) {
    failures.push(`databaseDdl.js missing migration_meta contract: ${snippet}`);
  }
});

if (!backupSchemaSource.includes('"migration_meta"')) {
  failures.push("backupSchema.js must classify migration_meta as non-backup system data");
}

[
  "export const runOnceMigration = async (db, key, operation) => {",
  "SELECT key FROM migration_meta WHERE key = ? LIMIT 1",
  "INSERT OR REPLACE INTO migration_meta",
].forEach((snippet) => {
  if (!guardSource.includes(snippet)) {
    failures.push(`migrationGuards.js missing run-once guard: ${snippet}`);
  }
});

[
  'runOnceMigration(\n    db,\n    "20260425_prune_legacy_item_checkin_logs"',
  'runOnceMigration(db, "20260425_purge_legacy_dirty_rows"',
].forEach((snippet) => {
  if (!migrationSource.includes(snippet)) {
    failures.push(`runCoreMigrations.js missing guarded destructive migration: ${snippet}`);
  }
});

const restoreParseIndex = backupSource.indexOf("const parsed = JSON.parse(jsonString)");
const restoreValidationIndex = backupSource.indexOf("if (!parsed?.data)");
const restoreClearIndex = backupSource.indexOf("for (const table of backupClearOrder)");
const restoreTransactionIndex = backupSource.indexOf("await db.withTransactionAsync(async () => {");

if (restoreParseIndex < 0 || restoreValidationIndex < restoreParseIndex) {
  failures.push("backup.ts must parse and validate backup payload before restore cleanup");
}

if (!backupSource.includes("const hasRecognizedBackupTableShape =")) {
  failures.push("backup.ts must reject non-backup JSON before restore cleanup");
}

if (!backupSource.includes("throw new Error(\"Invalid backup table payload\")")) {
  failures.push("backup.ts must fail before cleanup when recognized backup tables are absent");
}

if (restoreClearIndex < restoreValidationIndex) {
  failures.push("backup.ts restore cleanup must happen only after backup validation");
}

if (restoreClearIndex < restoreTransactionIndex) {
  failures.push("backup.ts restore table cleanup must stay inside a transaction");
}

if (coreSource.includes("FileSystem.deleteAsync")) {
  failures.push("core.js must never delete the database file during initialization");
}

if (!coreSource.includes('const DATABASE_NAME = "item_tracker.db";')) {
  failures.push("core.js database filename changed without updating survival contract");
}

if (failures.length > 0) {
  console.error("Database survival contract audit failed.");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(
  "Database survival contract OK: runtime code cannot delete the DB file, destructive startup migrations are run-once, and restore cleanup remains validated + transactional.",
);
