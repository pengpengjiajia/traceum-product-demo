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

const boardRegistrySource = readSource("src/shared/database/board/boardRegistry.js");
const categoryBoardItemsSource = readSource(
  "src/shared/database/board/categoryBoardItems.js",
);
const boardThoughtsSource = readSource("src/shared/database/board/boardThoughts.js");
const compatibilityColumnsSource = readSource(
  "src/shared/database/migrations/compatibilityColumns.js",
);
const lifecycleSource = readSource(
  "src/features/Thought/hooks/useWhiteboardLifecycle.ts",
);

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

[
  "拒绝为二级标题创建白板",
  "c.parent_id IS NULL",
].forEach((snippet) =>
  requireInSource(
    boardRegistrySource,
    snippet,
    `boardRegistry.js missing whiteboard smoke snippet: ${snippet}`,
  ),
);

[
  "collectDescendantCategoryIds",
  "category_id IN (${placeholders})",
  "getBoardItemProjections",
  "importItemToBoard",
  "ensureItemBoardPositions = async (categoryId, boardId = null)",
  "WHERE board_id = ? AND category_id = ?",
].forEach((snippet) =>
  requireInSource(
    categoryBoardItemsSource,
    snippet,
    `categoryBoardItems.js missing whiteboard smoke snippet: ${snippet}`,
  ),
);

[
  'await addColumnIfNotExists(db, "board_groups", "category_id", "TEXT");',
  'await addColumnIfNotExists(db, "board_groups", "stage_id", "TEXT");',
].forEach((snippet) =>
  requireInSource(
    compatibilityColumnsSource,
    snippet,
    `compatibilityColumns.js missing warehouse whiteboard group migration: ${snippet}`,
  ),
);

[
  "await ensureSubcategoryGroups(board.id, categoryId);",
  "await ensureItemBoardPositions(categoryId, board.id);",
].forEach((snippet) =>
  requireInSource(
    lifecycleSource,
    snippet,
    `useWhiteboardLifecycle missing warehouse board-scoped initialization snippet: ${snippet}`,
  ),
);

[
  "source_port, target_port",
  "FROM board_thought_items projection",
  "board_item_origin",
  "getBoardItemProjections(boardId)",
].forEach((snippet) =>
  requireInSource(
    boardThoughtsSource,
    snippet,
    `boardThoughts.js missing whiteboard smoke snippet: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-whiteboard-open");
  try {
    applyCurrentSchema(dbPath);
    applyMigrationColumnGuards(dbPath);

    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, created_at, display_order, domain, board_id)
      VALUES
        ('cat_runtime_board_root', '知识库', NULL, 1700000100000, 0, 'warehouse', 'board_runtime_open'),
        ('cat_runtime_board_child', '子分类', 'cat_runtime_board_root', 1700000100001, 0, 'warehouse', NULL);

      INSERT INTO thoughts (id, title, type, created_at, updated_at)
      VALUES ('board_runtime_open', '知识库白板', 'board', 1700000100002, 1700000100002);

      INSERT INTO thoughts (id, title, type, parent_id, board_x, board_y, created_at)
      VALUES
        ('thought_runtime_open', '白板想法', 'thought', 'board_runtime_open', 960, 920, 1700000100003),
        ('thought_runtime_imported', '原地想法', 'thought', 'cat_thought_uncategorized', NULL, NULL, 1700000100008);

      INSERT INTO board_thought_items (board_id, thought_id, x, y, created_at, updated_at)
      VALUES ('board_runtime_open', 'thought_runtime_imported', 1060, 1020, 1700000100009, 1700000100009);

      INSERT INTO items (
        id, category_id, title, biography, created_at, uncategorized_since,
        purchase_tags, expected_tags, custom_fields, basic_properties, board_x, board_y
      )
      VALUES
        ('item_runtime_root', 'cat_runtime_board_root', '主分类实体', '[]', 1700000100004, 1700000100004, '[]', '[]', '[]', '[]', 1180, 1120),
        ('item_runtime_child', 'cat_runtime_board_child', '子分类实体', '[]', 1700000100005, 1700000100005, '[]', '[]', '[]', '[]', NULL, NULL),
        ('item_runtime_imported', NULL, '投影实体', '[]', 1700000100006, 1700000100006, '[]', '[]', '[]', '[]', NULL, NULL);

      INSERT INTO board_item_items (board_id, item_id, x, y, created_at, updated_at)
      VALUES ('board_runtime_open', 'item_runtime_imported', 1260, 1200, 1700000100009, 1700000100009);

      INSERT INTO plans (id, type, title, status, created_at, board_parent_id, board_x, board_y)
      VALUES ('project_runtime_board', 'project', '白板项目', 'todo', 1700000100010, 'board_runtime_open', 1420, 980);

      INSERT INTO links (
        id, source_id, source_type, target_id, target_type, link_origin,
        source_port, target_port, created_at
      )
      VALUES
        (
          'lnk_runtime_whiteboard',
          'thought_runtime_open',
          'thought',
          'entity_item_runtime_root',
          'item',
          'whiteboard',
          'right',
          'left',
          1700000100007
        ),
        (
          'lnk_runtime_whiteboard_branch',
          'thought_runtime_open',
          'thought',
          'plan_project_runtime_board',
          'plan',
          'whiteboard',
          'right',
          'left',
          1700000100010
        );
      `,
    );

    const boardSummaries = queryRows(
      dbPath,
      `
      SELECT c.id AS categoryId, c.title AS categoryTitle,
             t.id AS boardId, t.title AS boardTitle,
             (SELECT COUNT(*) FROM items WHERE category_id = c.id
              OR category_id IN (SELECT id FROM categories WHERE parent_id = c.id)
             ) AS itemCount
        FROM categories c
        JOIN thoughts t ON c.board_id = t.id AND t.type = 'board'
       WHERE c.board_id IS NOT NULL AND c.parent_id IS NULL
       ORDER BY c.display_order ASC
      `,
    );

    const categoryItems = queryRows(
      dbPath,
      `
      WITH RECURSIVE category_tree(id) AS (
        SELECT 'cat_runtime_board_root'
        UNION ALL
        SELECT c.id FROM categories c
        JOIN category_tree tree ON c.parent_id = tree.id
      )
      SELECT id, title
        FROM items
       WHERE category_id IN (SELECT id FROM category_tree)
         AND deleted_at IS NULL
       ORDER BY created_at ASC
      `,
    );

    const boardThoughts = queryRows(
      dbPath,
      `
      SELECT id, title
        FROM thoughts
       WHERE parent_id = 'board_runtime_open'
         AND type = 'thought'
      UNION
      SELECT t.id, t.title
        FROM board_thought_items projection
        JOIN thoughts t ON t.id = projection.thought_id
       WHERE projection.board_id = 'board_runtime_open'
         AND t.type = 'thought'
       ORDER BY title ASC
      `,
    );

    const boardItemProjections = queryRows(
      dbPath,
      `
      SELECT i.id, projection.x, projection.y
        FROM board_item_items projection
        JOIN items i ON i.id = projection.item_id
       WHERE projection.board_id = 'board_runtime_open'
       ORDER BY i.id ASC
      `,
    );

    const importedSource = queryRows(
      dbPath,
      `
      SELECT parent_id
        FROM thoughts
       WHERE id = 'thought_runtime_imported'
      `,
    );

    const boardLinks = queryRows(
      dbPath,
      `
      SELECT source_id, target_id, source_port, target_port
        FROM links
       WHERE source_id IN ('thought_runtime_open', 'entity_item_runtime_root', 'plan_project_runtime_board')
         AND target_id IN ('thought_runtime_open', 'entity_item_runtime_root', 'plan_project_runtime_board')
       ORDER BY target_id ASC
      `,
    );

    if (
      boardSummaries.length !== 1 ||
      boardSummaries[0].categoryId !== "cat_runtime_board_root" ||
      boardSummaries[0].itemCount !== 2
    ) {
      failures.push(`whiteboard board summaries mismatch (${JSON.stringify(boardSummaries)})`);
    }

    const boardItemIds = categoryItems.map((item) => item.id);
    if (
      JSON.stringify(boardItemIds) !==
      JSON.stringify(["item_runtime_root", "item_runtime_child"])
    ) {
      failures.push(`whiteboard items mismatch (${JSON.stringify(categoryItems)})`);
    }

    const boardThoughtIds = boardThoughts.map((thought) => thought.id).sort();
    if (
      JSON.stringify(boardThoughtIds) !==
      JSON.stringify(["thought_runtime_imported", "thought_runtime_open"])
    ) {
      failures.push(`whiteboard thoughts mismatch (${JSON.stringify(boardThoughts)})`);
    }

    if (importedSource[0]?.parent_id !== "cat_thought_uncategorized") {
      failures.push(
        `imported thought source parent drifted (${JSON.stringify(importedSource)})`,
      );
    }

    if (
      boardItemProjections.length !== 1 ||
      boardItemProjections[0].id !== "item_runtime_imported" ||
      boardItemProjections[0].x !== 1260 ||
      boardItemProjections[0].y !== 1200
    ) {
      failures.push(
        `imported entity projection mismatch (${JSON.stringify(boardItemProjections)})`,
      );
    }

    if (
      boardLinks.length !== 2 ||
      boardLinks[0].source_id !== "thought_runtime_open" ||
      boardLinks[0].target_id !== "entity_item_runtime_root" ||
      boardLinks[0].source_port !== "right" ||
      boardLinks[0].target_port !== "left" ||
      boardLinks[1].source_id !== "thought_runtime_open" ||
      boardLinks[1].target_id !== "plan_project_runtime_board" ||
      boardLinks[1].source_port !== "right" ||
      boardLinks[1].target_port !== "left"
    ) {
      failures.push(`whiteboard links mismatch (${JSON.stringify(boardLinks)})`);
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(error.message);
}

if (failures.length > 0) {
  console.error("Whiteboard open smoke failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Whiteboard open smoke OK: top-level category boards, descendant entity projection, thought cards, same-source whiteboard branches, and whiteboard links remain readable from SQLite runtime fixtures.",
);
