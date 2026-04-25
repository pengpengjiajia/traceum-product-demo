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

const graphNodesSource = readSource("src/shared/database/graphNodes.js");
const itemCrudSource = readSource("src/shared/database/items/itemCrud.js");
const itemLifecycleSource = readSource("src/shared/database/items/itemLifecycle.js");
const categoriesSource = readSource("src/shared/database/categories.js");
const boardCategoryItemsSource = readSource(
  "src/shared/database/board/categoryBoardItems.js",
);

[
  'import { insertItem } from "./items";',
  "await insertItem(WAREHOUSE_UNCATEGORIZED_ID, {",
].forEach((snippet) =>
  requireInSource(
    failures,
    graphNodesSource,
    snippet,
    `Uncategorized item creation contract missing snippet: ${snippet}`,
  ),
);

requireNotInSource(
  failures,
  graphNodesSource,
  "INSERT INTO items",
  "graphNodes should not hand-write item INSERT after lifecycle convergence",
);

[
  "const uncategorizedSince = resolveUncategorizedSince({",
  "const nextUncategorizedSince = resolveUncategorizedSince({",
  "uncategorized_since = ?,",
  "return id;",
].forEach((snippet) =>
  requireInSource(
    failures,
    itemCrudSource,
    snippet,
    `itemCrud uncategorized lifecycle contract missing snippet: ${snippet}`,
  ),
);

[
  "const nextUncategorizedSince = resolveUncategorizedSince({",
  "UPDATE items SET category_id = ?, uncategorized_since = ? WHERE category_id = ? AND deleted_at IS NULL AND parent_id IS NULL",
  "UPDATE items SET category_id = ?, parent_id = NULL, display_order = ?, uncategorized_since = ?, updated_at = ? WHERE id = ?",
].forEach((snippet) =>
  requireInSource(
    failures,
    categoriesSource,
    snippet,
    `categories uncategorized lifecycle contract missing snippet: ${snippet}`,
  ),
);

[
  "const nextUncategorizedSince = resolveUncategorizedSince({",
  "UPDATE items SET category_id = ?, uncategorized_since = ?, updated_at = ? WHERE id = ?",
].forEach((snippet) =>
  requireInSource(
    failures,
    boardCategoryItemsSource,
    snippet,
    `board item recategorization contract missing snippet: ${snippet}`,
  ),
);

[
  "i.uncategorized_since IS NOT NULL",
  "i.uncategorized_since <= ?",
  "i.category_id = ?",
  "UPDATE items SET deleted_at = ?, updated_at = ? WHERE id IN",
  "UPDATE items SET deleted_at = ?, updated_at = ? WHERE parent_id IN",
].forEach((snippet) =>
  requireInSource(
    failures,
    itemLifecycleSource,
    snippet,
    `itemLifecycle contract missing snippet: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-uncategorized-lifecycle");
  try {
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);

    const now = 1700001000000;
    const cutoff = now - 15 * 86400000;

    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, created_at, display_order, domain)
      VALUES
        ('cat_warehouse_uncategorized', '未分类', NULL, ${now}, -1, 'warehouse'),
        ('cat_runtime_tools', '工具', NULL, ${now}, 0, 'warehouse');

      INSERT INTO items (
        id, category_id, parent_id, title, biography, created_at, updated_at, uncategorized_since
      )
      VALUES
        ('item_expired_uncat', 'cat_warehouse_uncategorized', NULL, '过期未分类', '[]', ${now}, ${now}, ${cutoff - 1}),
        ('item_child_of_expired', NULL, 'item_expired_uncat', '过期子项', '[]', ${now}, ${now}, NULL),
        ('item_fresh_uncat', 'cat_warehouse_uncategorized', NULL, '新未分类', '[]', ${now}, ${now}, ${cutoff + 86400000}),
        ('item_categorized', 'cat_runtime_tools', NULL, '已分类', '[]', ${now}, ${now}, ${cutoff - 1});
      `,
    );

    const expiredRoots = queryRows(
      dbPath,
      `
      SELECT i.id
        FROM items i
        LEFT JOIN categories c ON i.category_id = c.id
       WHERE i.deleted_at IS NULL
         AND i.parent_id IS NULL
         AND i.uncategorized_since IS NOT NULL
         AND i.uncategorized_since <= ${cutoff}
         AND (
           i.category_id = 'cat_warehouse_uncategorized'
           OR i.category_id IS NULL
           OR c.id IS NULL
           OR c.title = '未分类'
         )
       ORDER BY i.id
      `,
    );

    if (
      expiredRoots.length !== 1 ||
      expiredRoots[0].id !== "item_expired_uncat"
    ) {
      failures.push(
        `uncategorized recycle root selection mismatch (${JSON.stringify(expiredRoots)})`,
      );
    }

    execSql(
      dbPath,
      `
      UPDATE items
         SET deleted_at = ${now}, updated_at = ${now}
       WHERE id IN ('item_expired_uncat');

      UPDATE items
         SET deleted_at = ${now}, updated_at = ${now}
       WHERE parent_id IN ('item_expired_uncat');
      `,
    );

    const deletionState = queryRows(
      dbPath,
      `
      SELECT id, deleted_at
        FROM items
       WHERE id IN (
         'item_expired_uncat',
         'item_child_of_expired',
         'item_fresh_uncat',
         'item_categorized'
       )
       ORDER BY id
      `,
    );

    const byId = Object.fromEntries(
      deletionState.map((row) => [row.id, row.deleted_at]),
    );

    if (!byId.item_expired_uncat || !byId.item_child_of_expired) {
      failures.push(
        `uncategorized recycle did not delete expired root + child (${JSON.stringify(deletionState)})`,
      );
    }

    if (byId.item_fresh_uncat || byId.item_categorized) {
      failures.push(
        `uncategorized recycle incorrectly deleted fresh/categorized items (${JSON.stringify(deletionState)})`,
      );
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(`uncategorized lifecycle runtime harness failed: ${error.message}`);
}

exitIfFailures(
  "Uncategorized item lifecycle smoke",
  failures,
  "Uncategorized item lifecycle smoke OK: creation, recategorization exits, and sediment recycle selection still share one lifecycle contract.",
);
