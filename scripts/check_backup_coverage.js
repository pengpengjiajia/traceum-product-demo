const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const schemaPath = path.join(
  rootDir,
  "src/shared/database/schema/databaseDdl.js",
);
const backupSchemaPath = path.join(
  rootDir,
  "src/shared/database/backupSchema.js",
);

const readFile = (filePath) => fs.readFileSync(filePath, "utf8");

const parseExportedStringArray = (source, exportName) => {
  const match = source.match(
    new RegExp(`export const ${exportName} = \\[(.*?)\\];`, "s"),
  );

  if (!match) {
    throw new Error(`Cannot find exported array ${exportName}`);
  }

  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((entry) => entry[1]);
};

const uniqueSorted = (values) => [...new Set(values)].sort();

const schemaSource = readFile(schemaPath);
const backupSchemaSource = readFile(backupSchemaPath);

const coreTables = uniqueSorted(
  [...schemaSource.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-zA-Z_]+)/g)].map(
    (match) => match[1],
  ),
);
const persistedTables = uniqueSorted(
  parseExportedStringArray(backupSchemaSource, "PERSISTED_DATABASE_TABLES"),
);
const nonBackupTables = uniqueSorted(
  parseExportedStringArray(backupSchemaSource, "NON_BACKUP_DATABASE_TABLES"),
);
const backupTables = uniqueSorted(
  parseExportedStringArray(backupSchemaSource, "BACKUP_TABLES"),
);

const unexpectedCoreTables = coreTables.filter(
  (table) =>
    !persistedTables.includes(table) && !nonBackupTables.includes(table),
);
const missingCoreTables = persistedTables.filter(
  (table) => !coreTables.includes(table),
);
const missingBackupTables = persistedTables.filter(
  (table) => !backupTables.includes(table),
);
const extraBackupTables = backupTables.filter(
  (table) => !persistedTables.includes(table),
);

if (
  unexpectedCoreTables.length > 0 ||
  missingCoreTables.length > 0 ||
  missingBackupTables.length > 0 ||
  extraBackupTables.length > 0
) {
  console.error("Backup coverage audit failed.");

  if (unexpectedCoreTables.length > 0) {
    console.error(
      `Unclassified tables in databaseDdl.js: ${unexpectedCoreTables.join(", ")}`,
    );
  }

  if (missingCoreTables.length > 0) {
    console.error(
      `Persisted tables missing in databaseDdl.js: ${missingCoreTables.join(", ")}`,
    );
  }

  if (missingBackupTables.length > 0) {
    console.error(
      `Persisted tables missing in BACKUP_TABLES: ${missingBackupTables.join(", ")}`,
    );
  }

  if (extraBackupTables.length > 0) {
    console.error(
      `Non-persisted tables included in BACKUP_TABLES: ${extraBackupTables.join(", ")}`,
    );
  }

  process.exit(1);
}

console.log(
  `Backup coverage OK: ${backupTables.length} persisted tables, ${nonBackupTables.length} excluded migration tables.`,
);
