const {
  exitIfFailures,
  readSource,
  requireInSource,
  requireNotInSource,
} = require("./lib/auditContractUtils");
const {
  applyCurrentSchema,
  createTempDb,
  ensureSqliteBinary,
  execSql,
  queryRows,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");

const failures = [];

const searchOverlaySource = readSource("src/shared/components/ui/SearchOverlay.js");
const thoughtsModalsSource = readSource(
  "src/features/Thought/components/ThoughtsModals.js",
);
const thoughtsScreenSource = readSource("src/features/Thought/screens/ThoughtsScreen.js");
const thoughtCardSource = readSource("src/features/Thought/components/ThoughtCard.js");
const warehouseHomeSource = readSource("src/features/Warehouse/screens/HomeScreen.js");
const warehouseItemCardSource = readSource("src/features/Warehouse/components/ItemCard.js");
const warehouseHomeConstantsSource = readSource(
  "src/features/Warehouse/screens/HomeScreen.constants.js",
);
const scheduleModalsSource = readSource("src/features/Schedule/components/ScheduleModals.js");
const homeLayoutSource = readSource("src/shared/theme/homeLayout.js");
const autocompleteInputSource = readSource(
  "src/engines/thought-template/AutocompleteInput.js",
);
const importCardModalSource = readSource(
  "src/features/Thought/components/ImportCardModal.js",
);
const graphNodesSource = readSource("src/shared/database/graphNodes.ts");
const thoughtQueriesSource = readSource(
  "src/shared/database/thoughts/thoughtQueries.js",
);
const itemQueriesSource = readSource("src/shared/database/items/itemQueries.js");
const sharedSkillSource = readSource(".agents/skills/eng-shared-components/SKILL.md");
const thoughtSkillSource = readSource(
  ".agents/skills/mod-thought-editor/resources/thoughts-screen.md",
);
const warehouseSkillSource = readSource(
  ".agents/skills/mod-warehouse/resources/home-screen.md",
);
const whiteboardSkillSource = readSource(".agents/skills/eng-whiteboard/SKILL.md");

const countMatches = (source, pattern) => (source.match(pattern) || []).length;

[
  "const DEFAULT_SEARCH_DEBOUNCE_MS = 120;",
  "searchFn,",
  "requestSeqRef",
  "const trimmedQuery = query.trim();",
  "const results = await searchFn(trimmedQuery);",
  "const filtered = searchFn ? asyncResults : syncFiltered;",
  "const renderSearchItem = useCallback(",
  "closeSearch: handleClose",
  "renderItem={renderSearchItem}",
].forEach((snippet) =>
  requireInSource(
    failures,
    searchOverlaySource,
    snippet,
    `SearchOverlay async search contract missing snippet: ${snippet}`,
  ),
);

[
  "function renderItemCard(item, categoryId, options = {})",
  "const navigateStart = options.onNavigateStart || onNavigateStart;",
  "navigateStart?.(item);",
].forEach((snippet) =>
  requireInSource(
    failures,
    warehouseItemCardSource,
    snippet,
    `Warehouse ItemCard search navigation must close overlay before navigating: ${snippet}`,
  ),
);

[
  "searchThoughtHomeCards",
  "const searchHomeThoughts = React.useCallback(",
  "searchFn={searchHomeThoughts}",
  'placeholder=""',
  "numColumns={2}",
  "renderItem={({ item, closeSearch }) =>",
  "renderThoughtOrPile(item, { onNavigateStart: closeSearch })",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtsModalsSource,
    snippet,
    `Thought home search must use global DB search: ${snippet}`,
  ),
);

[
  "const renderThoughtOrPile = (item, options = {}) =>",
  "onNavigateStart={options.onNavigateStart}",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtsScreenSource,
    snippet,
    `Thought search result navigation must pass closeSearch through card renderer: ${snippet}`,
  ),
);

[
  "onNavigateStart,",
  "startEditing(item);",
  'navigation.push("ThoughtPile", { pile: item });',
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtCardSource,
    snippet,
    `ThoughtCard navigation contract missing snippet: ${snippet}`,
  ),
);
if (countMatches(thoughtCardSource, /onNavigateStart\?\.\(item\);/g) < 3) {
  failures.push(
    "ThoughtCard must call onNavigateStart before opening BioDetail, ThoughtPile, or Whiteboard",
  );
}

[
  "renderItem={({ item, closeSearch }) =>",
  "closeSearch?.();",
  "handleOpenPlanDetail(item, item.type);",
].forEach((snippet) =>
  requireInSource(
    failures,
    scheduleModalsSource,
    snippet,
    `Schedule search result navigation must close SearchOverlay before detail navigation: ${snippet}`,
  ),
);

[
  "searchItems={displayItems}",
  "data={searchItems || thoughts}",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    `${thoughtsScreenSource}\n${thoughtsModalsSource}`,
    snippet,
    `Thought home search must not use current visible items: ${snippet}`,
  ),
);

[
  "searchWarehouseHomeItems",
  "const searchHomeItems = useCallback(",
  "searchFn={searchHomeItems}",
  'placeholder=""',
  "numColumns={CARD_COLUMNS}",
  "contentContainerStyle={SEARCH_CONTENT_CONTAINER}",
  "onNavigateStart: closeSearch,",
].forEach((snippet) =>
  requireInSource(
    failures,
    warehouseHomeSource,
    snippet,
    `Warehouse home search must use global DB search: ${snippet}`,
  ),
);

[
  "export const SEARCH_CONTENT_CONTAINER = {",
  "paddingHorizontal: 0,",
].forEach((snippet) =>
  requireInSource(
    failures,
    warehouseHomeConstantsSource,
    snippet,
    `Warehouse search 3-column layout must avoid double horizontal padding: ${snippet}`,
  ),
);

requireInSource(
  failures,
  homeLayoutSource,
  "columns: 3,",
  "Warehouse search must keep warehouse grid at 3 columns",
);

[
  "filterFn={searchFilterFn}",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    warehouseHomeSource,
    snippet,
    `Warehouse home search must not use current leaf filter: ${snippet}`,
  ),
);

[
  "searchMentionCandidates,",
  "results = await searchMentionCandidates(searchText, { ignoreTitle });",
  "groupedSuggestions: groupMentionSuggestions(results),",
].forEach((snippet) =>
  requireInSource(
    failures,
    autocompleteInputSource,
    snippet,
    `AutocompleteInput @mention search must reuse mention search service: ${snippet}`,
  ),
);

[
  "searchMentionCandidates,",
  "const IMPORT_SEARCH_DEBOUNCE_MS = MENTION_SEARCH_DEBOUNCE_MS;",
  "const nodes = await searchMentionCandidates(queryText);",
].forEach((snippet) =>
  requireInSource(
    failures,
    importCardModalSource,
    snippet,
    `Whiteboard import search must reuse mention search service: ${snippet}`,
  ),
);

[
  "import { searchNodes",
  "await searchNodes(searchText)",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    autocompleteInputSource,
    `AutocompleteInput must not bypass searchMentionCandidates: ${snippet}`,
  ),
);

[
  "searchNodes,",
  "rankMentionSuggestions",
  "await searchNodes(queryText)",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    importCardModalSource,
    `ImportCardModal must not bypass searchMentionCandidates: ${snippet}`,
  ),
);

[
  "export const searchThoughtHomeCards",
  "COALESCE(type, 'thought') IN ('thought', 'pile')",
  "board_parent.type = 'board'",
  "child_count",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtQueriesSource,
    snippet,
    `Thought global search query missing snippet: ${snippet}`,
  ),
);

[
  "export const searchWarehouseHomeItems",
  "i.parent_id IS NULL",
  "i.biography LIKE ?",
  "parentCategoryId:",
  "childrenByParent",
].forEach((snippet) =>
  requireInSource(
    failures,
    itemQueriesSource,
    snippet,
    `Warehouse global search query missing snippet: ${snippet}`,
  ),
);

[
  "content LIKE ?",
  "biography LIKE ?",
  "root_text LIKE ?",
  "description LIKE ?",
  "rankSearchNodes(rows, trimmedQuery)",
].forEach((snippet) =>
  requireInSource(
    failures,
    graphNodesSource,
    snippet,
    `Whiteboard/@ searchNodes must search real content fields: ${snippet}`,
  ),
);

const searchNodesSource = graphNodesSource.slice(
  graphNodesSource.indexOf("export const searchNodes"),
  graphNodesSource.indexOf("export const deleteNode"),
);
const searchNodesSql = searchNodesSource.match(/const sql = `([\s\S]*?)`;/)?.[1] || "";
const searchNodesArgs =
  searchNodesSource.match(/db\.getAllAsync\(\s*sql,([\s\S]*?)\)\) as/)?.[1] || "";
const placeholderCount = countMatches(searchNodesSql, /\?/g);
const wildcardArgCount = countMatches(searchNodesArgs, /\bwildcard\b/g);
if (placeholderCount !== wildcardArgCount) {
  failures.push(
    `searchNodes SQL placeholder count (${placeholderCount}) does not match wildcard args (${wildcardArgCount})`,
  );
}

[
  "全局搜索走 `searchFn`",
  "首页搜索必须全局",
  "首页搜索框不写业务占位词",
  "首页搜索视觉固定",
  "结果点击先关闭搜索层",
  "搜索结果不留中间层",
  "searchMentionCandidates(query)",
  "标题 + 可检索正文/副标题/实体简介",
].forEach((snippet) =>
  requireInSource(
    failures,
    `${sharedSkillSource}\n${thoughtSkillSource}\n${warehouseSkillSource}\n${whiteboardSkillSource}`,
    snippet,
    `Search contract must be written into skills: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-search-contract");
  try {
    applyCurrentSchema(dbPath);
    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, domain, created_at, display_order)
      VALUES
        ('cat_thought_uncategorized', '未分类', NULL, 'thought', 1700000000000, -1),
        ('cat_warehouse_uncategorized', '未分类', NULL, 'warehouse', 1700000000000, -1);

      INSERT INTO thoughts (id, title, content, type, parent_id, created_at, updated_at, deleted_at)
      VALUES
        ('thought_content_hit', '不是标题命中', '正文里有跨页搜索命中词', 'thought', 'cat_thought_uncategorized', 1700000000000, 1700000000000, NULL),
        ('pile_title_hit', '搜索命中想法堆', '', 'pile', 'cat_thought_uncategorized', 1700000000001, 1700000000001, NULL),
        ('board_private_parent', '白板容器', '', 'board', NULL, 1700000000002, 1700000000002, NULL),
        ('board_private_hit', '私有搜索命中', '不应出现在首页搜索', 'thought', 'board_private_parent', 1700000000003, 1700000000003, NULL);

      INSERT INTO items (id, category_id, parent_id, title, subtitle, biography, status, is_stack, created_at, updated_at, deleted_at)
      VALUES
        ('item_subtitle_hit', 'cat_warehouse_uncategorized', NULL, '不是实体标题命中', '实体副标题命中词', '[]', NULL, 0, 1700000000000, 1700000000000, NULL),
        ('item_bio_hit', 'cat_warehouse_uncategorized', NULL, '另一个实体', '', '[{"content":"实体简介命中词"}]', NULL, 0, 1700000000001, 1700000000001, NULL),
        ('item_farewell_hit', 'cat_warehouse_uncategorized', NULL, '告别实体命中词', '', '[]', '告别', 0, 1700000000002, 1700000000002, NULL);
      `,
    );

    const thoughtRows = queryRows(
      dbPath,
      `
      SELECT id, type
        FROM thoughts
       WHERE (title LIKE '%搜索命中%' OR content LIKE '%搜索命中%')
         AND COALESCE(type, 'thought') IN ('thought', 'pile')
         AND deleted_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM thoughts board_parent
            WHERE board_parent.id = thoughts.parent_id
              AND board_parent.type = 'board'
         )
       ORDER BY id
      `,
    );
    const thoughtIds = thoughtRows.map((row) => row.id);
    if (!thoughtIds.includes("thought_content_hit")) {
      failures.push("runtime thought search did not match thought content");
    }
    if (!thoughtIds.includes("pile_title_hit")) {
      failures.push("runtime thought search did not include piles");
    }
    if (thoughtIds.includes("board_private_hit")) {
      failures.push("runtime thought search leaked board-private thoughts");
    }

    const itemRows = queryRows(
      dbPath,
      `
      SELECT id
        FROM items
       WHERE deleted_at IS NULL
         AND parent_id IS NULL
         AND (status IS NULL OR status != '告别')
         AND (
           title LIKE '%命中词%'
           OR subtitle LIKE '%命中词%'
           OR biography LIKE '%命中词%'
         )
       ORDER BY id
      `,
    );
    const itemIds = itemRows.map((row) => row.id);
    if (!itemIds.includes("item_subtitle_hit")) {
      failures.push("runtime warehouse search did not match item subtitle");
    }
    if (!itemIds.includes("item_bio_hit")) {
      failures.push("runtime warehouse search did not match item biography");
    }
    if (itemIds.includes("item_farewell_hit")) {
      failures.push("runtime warehouse search leaked farewell items");
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(`search runtime fixture failed: ${error.message}`);
}

exitIfFailures(
  "Search contract",
  failures,
  "Search contract OK: whiteboard import, thought home, and warehouse home search all use explicit global search contracts.",
);
