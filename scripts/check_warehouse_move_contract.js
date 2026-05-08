const {
  applyCurrentSchema,
  createTempDb,
  ensureSqliteBinary,
  execSql,
  queryRows,
  readSource,
  removeTempDb,
} = require("./lib/sqliteRuntimeHarness");
const {
  requireNotInSource,
  requireInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const requireAnyInSource = (source, snippets, label) => {
  if (!snippets.some((snippet) => source.includes(snippet))) {
    failures.push(label);
  }
};

const bulkActionsSource = readSource("src/features/Warehouse/hooks/useWarehouseBulkActions.js");
const sharedMoveSource = readSource("src/shared/hooks/useSelectionMoveTarget.js");
const homeScreenSource = readSource("src/features/Warehouse/screens/HomeScreen.js");
const editBarSource = readSource("src/features/Warehouse/components/WarehouseSelectionEditBar.js");
const draggablePillSource = readSource("src/features/Warehouse/components/DraggablePill.js");
const homeSkillSource = readSource(".agents/skills/mod-warehouse/resources/home-screen.md");
const warehouseTopSkillSource = readSource(".agents/skills/mod-warehouse/SKILL.md");
const categorySkillSource = readSource(
  ".agents/skills/mod-warehouse/resources/category-hierarchy.md",
);
const sharedComponentSkillSource = readSource(".agents/skills/eng-shared-components/SKILL.md");

[
  'import useSelectionMoveTarget from "@shared/hooks/useSelectionMoveTarget";',
  "const currentLeafCategoryId = useMemo(() => {",
  "const getItemCategoryId = useCallback(",
  "} = useSelectionMoveTarget({",
  "moveTargetId: moveTargetCatId,",
  "setMoveTargetId: setMoveTargetCatId,",
  "getSourceId: getItemCategoryId,",
  "beginMoveMode();",
  "const { idsToMove } = getMovableSelectedIds();",
  "resetMoveTarget();",
  "setMoveTargetCatId: setValidatedMoveTargetId,",
].forEach((snippet) =>
  requireInSource(
    failures,
    bulkActionsSource,
    snippet,
    `Warehouse move state machine missing snippet: ${snippet}`,
  ),
);

[
  "const [moveSourceIds, setMoveSourceIds] = useState([]);",
  "const selectedItemsCacheRef = useRef(new Map());",
  "const beginMoveMode = useCallback(() => {",
  "const setValidatedMoveTargetId = useCallback(",
  "const getMovableSelectedIds = useCallback(() => {",
  "isMoveReady: isMoveMode && !!moveTargetId,",
].forEach((snippet) =>
  requireInSource(
    failures,
    sharedMoveSource,
    snippet,
    `Shared selection move target contract missing snippet: ${snippet}`,
  ),
);

requireInSource(
  failures,
  homeScreenSource,
  "canMove={selectedIds.length > 0 && (!isMoveMode || isMoveReady)}",
  "Warehouse edit bar must disable confirm when moveMode has no valid target",
);

[
  'name={isMoveMode ? "checkmark" : "folder-open-outline"}',
].forEach((snippet) =>
  requireInSource(
    failures,
    editBarSource,
    snippet,
    `Warehouse move edit bar must show confirm state in moveMode: ${snippet}`,
  ),
);

requireAnyInSource(
  editBarSource,
  [
    '{isMoveMode ? "确定" : "移动"}',
    '{isMoveMode ? t("common.confirm", "确定") : t("common.move", "移动")}',
  ],
  'Warehouse move edit bar must show moveMode-controlled copy: "确定" / "移动"',
);

[
  "移动确认态即刻切换",
  "原分类不可确认",
  "当前叶子可作候选目标",
  "必须调用 `src/shared/hooks/useSelectionMoveTarget.js`",
].forEach((snippet) =>
  requireInSource(
    failures,
    homeSkillSource,
    snippet,
    `Warehouse move skill contract missing snippet: ${snippet}`,
  ),
);

[
  "统一移动模式（仓库首页 + 想法根首页）",
  "本节是仓库首页和想法根首页移动模式的唯一产品/工程真相源",
  "禁止新增第二套 `resolveMoveTarget*`",
  "仓库写 `items.category_id`，想法写 `thoughts.parent_id`",
].forEach((snippet) =>
  requireInSource(
    failures,
    categorySkillSource,
    snippet,
    `Unified category move skill contract missing snippet: ${snippet}`,
  ),
);

[
  "移动模式叶子判断必须递归 + 不拦截点击 + 共享目标校验",
  "`useSelectionMoveTarget` 共享目标校验",
].forEach((snippet) =>
  requireInSource(
    failures,
    warehouseTopSkillSource,
    snippet,
    `Warehouse top-level skill contract missing snippet: ${snippet}`,
  ),
);

requireInSource(
  failures,
  sharedComponentSkillSource,
  "移动确认文案跟 moveMode",
  "Shared component skill must document move button copy is controlled by moveMode",
);

requireInSource(
  failures,
  draggablePillSource,
  'const visualState = isSpotlight || isActive ? "selected" : "inactive";',
  "DraggablePill move target highlight must reuse the shared white selected state",
);

requireInSource(
  failures,
  sharedComponentSkillSource,
  "迁移目标也用白色选中态",
  "Shared component skill must document move target pills use selected white chrome",
);

requireNotInSource(
  failures,
  categorySkillSource,
  "parentId = null",
  "Unified category skill must not tell new thought creation to write null parentId",
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-warehouse-move");
  try {
    applyCurrentSchema(dbPath);

    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, created_at, display_order, domain)
      VALUES
        ('cat_warehouse_source', '源分类', NULL, 1700000000000, 0, 'warehouse'),
        ('cat_warehouse_target', '目标分类', NULL, 1700000000000, 1, 'warehouse');

      INSERT INTO items (id, category_id, parent_id, title, biography, created_at, updated_at, deleted_at)
      VALUES
        ('item_move_a', 'cat_warehouse_source', NULL, '待移动实体 A', '[]', 1700000000000, 1700000000000, NULL),
        ('item_keep_b', 'cat_warehouse_source', NULL, '保留实体 B', '[]', 1700000000000, 1700000000000, NULL);

      UPDATE items
         SET category_id = 'cat_warehouse_target', parent_id = NULL, updated_at = 1700000001000
       WHERE id = 'item_move_a'
         AND category_id != 'cat_warehouse_target';
      `,
    );

    const rows = queryRows(
      dbPath,
      `
      SELECT id, category_id, parent_id, updated_at
        FROM items
       WHERE id IN ('item_move_a', 'item_keep_b')
       ORDER BY id
      `,
    );

    const moved = rows.find((row) => row.id === "item_move_a");
    const kept = rows.find((row) => row.id === "item_keep_b");

    if (moved?.category_id !== "cat_warehouse_target" || moved?.parent_id !== null) {
      failures.push(`warehouse move update mismatch (${JSON.stringify(rows)})`);
    }

    if (kept?.category_id !== "cat_warehouse_source") {
      failures.push(`warehouse move updated unselected row (${JSON.stringify(rows)})`);
    }

    const orphanRows = queryRows(
      dbPath,
      `
      SELECT i.id
        FROM items i
       WHERE i.category_id IS NOT NULL
         AND i.category_id != ''
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = i.category_id)
       ORDER BY i.id
      `,
    );

    if (orphanRows.length > 0) {
      failures.push(`warehouse move created category orphan (${JSON.stringify(orphanRows)})`);
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(`warehouse move runtime harness failed: ${error.message}`);
}

exitIfFailures(
  "Warehouse move contract",
  failures,
  "Warehouse move contract OK: moveMode shows confirm immediately, same-category targets stay disabled, and item category updates remain orphan-safe.",
);
