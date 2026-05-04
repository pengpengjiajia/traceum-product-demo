const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();

const read = (relativePath) =>
  fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const parseExportedStringArray = (source, exportName) => {
  const match = source.match(
    new RegExp(`export const ${exportName} = \\[(.*?)\\];`, "s"),
  );

  if (!match) {
    throw new Error(`Cannot find exported array ${exportName}`);
  }

  return [...match[1].matchAll(/["']([^"']+)["']/g)].map((entry) => entry[1]);
};

const backupSource = read("src/shared/database/backup.ts");
const backupSchemaSource = read("src/shared/database/backupSchema.js");
const planningContractSource = read("docs/contracts/planning_database_contract.md");
const smokeChecklistSource = read("docs/contracts/planning_smoke_checklist.md");

const requiredPlanningTables = [
  "plans",
  "stages",
  "goal_milestones",
  "links",
  "habit_logs",
  "plan_logs",
  "focus_sessions",
  "habit_items",
  "board_groups",
  "board_notes",
  "planning_board_items",
];

const requiredAppSettingKeys = [
  "user_theme_preference",
  "apple_sync_calendar",
  "apple_sync_reminders",
  "uncategorized_sediment_days",
  "user_wallpaper_id",
  "custom_wallpaper_colors",
];

const backupTables = new Set(
  parseExportedStringArray(backupSchemaSource, "BACKUP_TABLES"),
);
const backupAppSettingKeys = new Set(
  parseExportedStringArray(backupSchemaSource, "BACKUP_APP_SETTINGS_KEYS"),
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

requiredPlanningTables.forEach((table) => {
  if (!backupTables.has(table)) {
    failures.push(`BACKUP_TABLES missing planning table: ${table}`);
  }
});

requiredAppSettingKeys.forEach((key) => {
  if (!backupAppSettingKeys.has(key)) {
    failures.push(`BACKUP_APP_SETTINGS_KEYS missing app setting key: ${key}`);
  }
});

requireInSource(
  backupSource,
  "await initDatabase();",
  "backup.ts missing initDatabase() bootstrap before import",
);
requirePattern(
  backupSource,
  /const buildBackupPayload = async \(\): Promise<BackupPayload> => \{[\s\S]*?await initDatabase\(\);/,
  "backup.ts missing initDatabase() bootstrap before export",
);
requirePattern(
  backupSource,
  /const imagesBase64(?::[\s\S]*?)? = \{\};/,
  "backup.ts missing imagesBase64 export payload",
);
requirePattern(
  backupSource,
  /const appSettings(?::[\s\S]*?)? = Object\.fromEntries\(\s*await AsyncStorage\.multiGet/,
  "backup.ts missing AsyncStorage app settings export payload",
);
requireInSource(
  backupSource,
  "collectScalarImageUris",
  "backup.ts missing scalar image export collection",
);
requireInSource(
  backupSource,
  "collectJsonImageUris",
  "backup.ts missing json image export collection",
);
requireInSource(
  backupSource,
  "collectEmbeddedStringUris",
  "backup.ts missing embedded file URI export collection",
);
requireInSource(
  backupSource,
  "materializeImageUriForBackup",
  "backup.ts missing export-time local URI materialization fallback",
);
requireInSource(
  backupSource,
  "resolveReadableFileUriForBackup",
  "backup.ts missing stale iOS Documents file URI fallback during export",
);
requireInSource(
  backupSource,
  'persistImageUri(uri, "backup_export")',
  "backup.ts missing export-time backup file materialization",
);
requireInSource(
  backupSource,
  "assets-library://",
  "backup.ts missing non-file local URI coverage for embedded images",
);
requireInSource(
  backupSource,
  "rewriteScalarUriFields",
  "backup.ts missing scalar image URI rewrite during import",
);
requireInSource(
  backupSource,
  "rewriteJsonUriFields",
  "backup.ts missing json image URI rewrite during import",
);
requireInSource(
  backupSource,
  "rewriteEmbeddedStringUris",
  "backup.ts missing embedded file URI rewrite during import",
);
requireInSource(
  backupSource,
  "await AsyncStorage.multiRemove(backupAppSettingKeys);",
  "backup.ts missing app settings clear-before-restore step",
);
requireInSource(
  backupSource,
  "await AsyncStorage.multiSet(nextAppSettingEntries);",
  "backup.ts missing app settings replay during restore",
);
requireInSource(
  backupSource,
  "db.withTransactionAsync",
  "backup.ts missing transactional import boundary",
);
requirePattern(
  backupSource,
  /for \(const table of (BACKUP_CLEAR_ORDER|backupClearOrder)\)/,
  "backup.ts missing clear-before-restore loop",
);
requirePattern(
  backupSource,
  /for \(const table of (BACKUP_TABLES|backupTables)\)/,
  "backup.ts missing full table replay loop",
);
requireInSource(
  backupSource,
  "deriveLegacyPlanningProjectionRows(",
  "backup.ts missing legacy planning projection fallback",
);
requireInSource(
  backupSource,
  "assertBackupReferentialIntegrity(rowsByTable);",
  "backup.ts must reject backup payloads with hard orphan relationships before restore",
);
requireInSource(
  backupSource,
  "THOUGHT_DIARY_CATEGORY_ID",
  "backup.ts must preserve legacy diary category during restore",
);
requireInSource(
  backupSource,
  "ensurePlanningBoardBackupRow(rowsByTable);",
  "backup.ts must preserve the unified planning board row during legacy restore",
);
requireInSource(
  backupSource,
  "normalizeLegacyDiaryPileRows(rowsByTable);",
  "backup.ts must fold legacy diary pile rows into the current diary category during restore",
);
requireInSource(
  backupSource,
  "normalizeBackupThoughtParents(rowsByTable);",
  "backup.ts must normalize orphaned legacy thought parents before restore integrity checks",
);
requireInSource(
  backupSource,
  "LEGACY_TABLE_ALIASES",
  "backup.ts must read legacy camelCase table names during restore",
);
requireInSource(
  backupSource,
  "diaryMentions",
  "backup.ts must read legacy camelCase diaryMentions during restore",
);
requireInSource(
  backupSource,
  "sanitizeBackupReferentialIntegrity(rowsByTable);",
  "backup.ts must repair safe legacy orphan relationships before restore integrity checks",
);
requireInSource(
  backupSource,
  "normalizeBackupRowsForRoundTrip(rowsByTable);",
  "backup.ts must normalize both export and restore rows through one round-trip path",
);
requirePattern(
  backupSource,
  /const buildBackupPayload = async \(\): Promise<BackupPayload> => \{[\s\S]*?const rowsByTable = await loadBackupRowsByTable\(\);[\s\S]*?normalizeBackupRowsForRoundTrip\(rowsByTable\);/,
  "backup.ts must sanitize exported rows before writing backup JSON",
);
requirePattern(
  backupSource,
  /rowsByTable\.planning_board_items[\s\S]{0,160}deriveLegacyPlanningProjectionRows/,
  "backup.ts does not rebuild planning_board_items when projection rows are absent",
);
requireInSource(
  backupSource,
  'addColumnIfNotExists(db, "plans", "date", "TEXT")',
  "backup.ts missing plans.date compatibility restore",
);
requireInSource(
  backupSource,
  'addColumnIfNotExists(db, "plans", "images", "TEXT")',
  "backup.ts missing plans.images compatibility restore",
);
requireInSource(
  backupSource,
  'addColumnIfNotExists(db, "thoughts", "tag_label", "TEXT")',
  "backup.ts missing thoughts.tag_label compatibility restore",
);
requireInSource(
  backupSchemaSource,
  'item_logs: ["images"]',
  "backupSchema.js missing item_logs.images backup coverage",
);
requireInSource(
  planningContractSource,
  "## 5. 导出恢复要求",
  "planning_database_contract.md missing export/restore contract section",
);
requireInSource(
  planningContractSource,
  "planning_board_items",
  "planning_database_contract.md missing planning projection backup contract",
);
requireInSource(
  smokeChecklistSource,
  "## 4. 导出与恢复",
  "planning_smoke_checklist.md missing export/restore smoke section",
);

if (failures.length > 0) {
  console.error("Export/restore round-trip contract audit failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  `Export/restore round-trip contract OK: ${requiredPlanningTables.length} planning tables covered, import/export safeguards are present.`,
);
