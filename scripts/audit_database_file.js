const fs = require("fs");
const path = require("path");

const {
  applyCurrentSchema,
  createTempDb,
  ensureSqliteBinary,
  extractStringArray,
  loadRowsByTable,
  removeTempDb,
  restoreRowsByTable,
} = require("./lib/sqliteRuntimeHarness");
const {
  ORPHAN_CHECKS,
  collectViolations,
} = require("./lib/databaseOrphanAudit");

const BACKUP_FILE_PATTERN = /^backup_item_tracker_.*\.json$/;
const DATABASE_FILE_NAME = "item_tracker.db";

const args = process.argv.slice(2);

const usage = () => {
  console.error(`Usage:
  node scripts/audit_database_file.js --db <path/to/item_tracker.db>
  node scripts/audit_database_file.js --backup <path/to/backup_item_tracker_*.json>
  node scripts/audit_database_file.js --latest-sim-db
  node scripts/audit_database_file.js --latest-sim-backup
  node scripts/audit_database_file.js --self-test`);
};

const resolveExplicitPath = (rawPath) => {
  if (!rawPath) {
    throw new Error("Missing file path");
  }
  const resolved = path.resolve(process.cwd(), rawPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`File not found: ${resolved}`);
  }
  return resolved;
};

const collectFiles = (dirPath, predicate, sink) => {
  let entries = [];
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return;
  }

  entries.forEach((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, predicate, sink);
      return;
    }

    if (entry.isFile() && predicate(entry.name, fullPath)) {
      sink.push(fullPath);
    }
  });
};

const simulatorRoot = () =>
  path.join(process.env.HOME || "", "Library", "Developer", "CoreSimulator", "Devices");

const findLatestSimulatorFile = ({ pattern, label }) => {
  const root = simulatorRoot();
  const files = [];
  collectFiles(root, (name) => pattern.test(name), files);
  if (files.length === 0) {
    throw new Error(`No ${label} found under ${root}`);
  }

  return files
    .map((filePath) => ({
      filePath,
      mtimeMs: fs.statSync(filePath).mtimeMs,
    }))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)[0].filePath;
};

const readBackupRows = (backupPath) => {
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(backupPath, "utf8"));
  } catch (error) {
    throw new Error(`Failed to parse backup JSON: ${error.message}`);
  }

  const data = payload?.data;
  if (!data || typeof data !== "object") {
    throw new Error("Backup JSON missing data object");
  }

  return {
    payload,
    rowsByTable: data,
  };
};

const summarizeBackupRows = (rowsByTable) =>
  Object.fromEntries(
    Object.entries(rowsByTable)
      .filter(([, value]) => Array.isArray(value))
      .map(([table, rows]) => [table, rows.length])
      .sort((a, b) => a[0].localeCompare(b[0])),
  );

const reportAndExit = (report) => {
  console.log(JSON.stringify(report, null, 2));
  if (report.violationCount > 0) {
    process.exitCode = 1;
  }
};

const buildReport = ({ source, file, violations, extra = {} }) => ({
  source,
  file,
  status: violations.length === 0 ? "ok" : "failed",
  checkCount: ORPHAN_CHECKS.length,
  violationCount: violations.length,
  violations: violations.map(([label, count]) => ({ label, count })),
  ...extra,
});

const auditDatabasePath = ({ dbPath, source }) => {
  const violations = collectViolations(dbPath);
  reportAndExit(
    buildReport({
      source,
      file: dbPath,
      violations,
    }),
  );
};

const auditBackupPath = ({ backupPath, source }) => {
  const temp = createTempDb("app-backup-orphan-audit");
  try {
    const { payload, rowsByTable } = readBackupRows(backupPath);
    applyCurrentSchema(temp.dbPath);
    restoreRowsByTable(temp.dbPath, rowsByTable);
    const violations = collectViolations(temp.dbPath);
    reportAndExit(
      buildReport({
        source,
        file: backupPath,
        violations,
        extra: {
          version: payload?.version ?? null,
          timestamp: payload?.timestamp ?? null,
          tableCounts: summarizeBackupRows(rowsByTable),
        },
      }),
    );
  } finally {
    removeTempDb(temp.dir);
  }
};

const runSelfTest = () => {
  const temp = createTempDb("app-db-file-audit-self-test");
  try {
    applyCurrentSchema(temp.dbPath);
    auditDatabasePath({
      dbPath: temp.dbPath,
      source: "self-test-empty-current-schema",
    });
  } finally {
    removeTempDb(temp.dir);
  }
};

try {
  ensureSqliteBinary();

  if (args[0] === "--self-test") {
    runSelfTest();
  } else if (args[0] === "--db") {
    auditDatabasePath({
      dbPath: resolveExplicitPath(args[1]),
      source: "explicit-sqlite-db",
    });
  } else if (args[0] === "--backup") {
    auditBackupPath({
      backupPath: resolveExplicitPath(args[1]),
      source: "explicit-backup-json",
    });
  } else if (args[0] === "--latest-sim-db") {
    auditDatabasePath({
      dbPath: findLatestSimulatorFile({
        pattern: new RegExp(`^${DATABASE_FILE_NAME}$`),
        label: DATABASE_FILE_NAME,
      }),
      source: "latest-simulator-db",
    });
  } else if (args[0] === "--latest-sim-backup") {
    auditBackupPath({
      backupPath: findLatestSimulatorFile({
        pattern: BACKUP_FILE_PATTERN,
        label: "backup JSON",
      }),
      source: "latest-simulator-backup",
    });
  } else {
    usage();
    process.exitCode = 1;
  }
} catch (error) {
  console.error(`Database file audit failed: ${error.message}`);
  process.exit(1);
}
