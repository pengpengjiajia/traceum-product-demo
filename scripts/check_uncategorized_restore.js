const {
  applyCurrentSchema,
  applyMigrationColumnGuards,
  createTempDb,
  ensureSqliteBinary,
  execSql,
  queryRows,
  readSource,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");
const {
  requireInSource,
  requireNotInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const recycleBinSource = readSource("src/shared/database/recycleBin.js");

[
  "export const restoreRecycleItem = async (sourceTable, id) => {",
  "`UPDATE ${sourceTable} SET deleted_at = NULL WHERE id = ?`",
  "if (sourceTable === 'thoughts') {",
  "} else if (sourceTable === 'items') {",
  "} else if (sourceTable === 'plans') {",
  "await db.runAsync('UPDATE items SET deleted_at = NULL WHERE parent_id = ?', id);",
].forEach((snippet) =>
  requireInSource(
    failures,
    recycleBinSource,
    snippet,
    `Recycle restore contract missing snippet: ${snippet}`,
  ),
);

[
  "uncategorized_since = NULL",
  "category_id = NULL",
  "parent_id = NULL",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    recycleBinSource,
    snippet,
    `Recycle restore should not rewrite lifecycle fields: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-uncategorized-restore");
  try {
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);

    const now = 1700002000000;
    const uncategorizedSince = now - 15 * 86400000 - 1;

    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, created_at, display_order, domain)
      VALUES ('cat_warehouse_uncategorized', '未分类', NULL, ${now}, -1, 'warehouse');

      INSERT INTO items (
        id, category_id, parent_id, title, biography, created_at, updated_at, deleted_at, uncategorized_since
      )
      VALUES
        ('item_restore_root', 'cat_warehouse_uncategorized', NULL, '待恢复根项', '[]', ${now}, ${now}, ${now}, ${uncategorizedSince}),
        ('item_restore_child', NULL, 'item_restore_root', '待恢复子项', '[]', ${now}, ${now}, ${now}, NULL);
      `,
    );

    execSql(
      dbPath,
      `
      UPDATE items SET deleted_at = NULL WHERE id = 'item_restore_root';
      UPDATE items SET deleted_at = NULL WHERE parent_id = 'item_restore_root';
      `,
    );

    const restoredRows = queryRows(
      dbPath,
      `
      SELECT id, category_id, parent_id, deleted_at, uncategorized_since
        FROM items
       WHERE id IN ('item_restore_root', 'item_restore_child')
       ORDER BY id
      `,
    );

    const byId = Object.fromEntries(restoredRows.map((row) => [row.id, row]));
    const root = byId.item_restore_root;
    const child = byId.item_restore_child;

    if (!root || !child) {
      failures.push(`restore runtime rows missing (${JSON.stringify(restoredRows)})`);
    } else {
      if (root.deleted_at !== null || child.deleted_at !== null) {
        failures.push(
          `restore should clear deleted_at on root + child (${JSON.stringify(restoredRows)})`,
        );
      }

      if (root.category_id !== "cat_warehouse_uncategorized") {
        failures.push(
          `restore should keep root category in uncategorized (${JSON.stringify(root)})`,
        );
      }

      if (root.parent_id !== null) {
        failures.push(`restore should keep root parent_id stable (${JSON.stringify(root)})`);
      }

      if (root.uncategorized_since !== uncategorizedSince) {
        failures.push(
          `restore should preserve uncategorized_since (${JSON.stringify(root)})`,
        );
      }

      if (child.parent_id !== "item_restore_root") {
        failures.push(
          `restore should preserve child parent_id linkage (${JSON.stringify(child)})`,
        );
      }
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(`uncategorized restore runtime harness failed: ${error.message}`);
}

exitIfFailures(
  "Uncategorized restore smoke",
  failures,
  "Uncategorized restore smoke OK: recycle restore keeps parent/category/lifecycle fields stable while reopening deleted roots and children.",
);
