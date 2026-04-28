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
  requireInSource,
  requireNotInSource,
  exitIfFailures,
} = require("./lib/auditContractUtils");

const failures = [];

const thoughtsScreenSource = readSource("src/features/Thought/screens/ThoughtsScreen.js");
const actionsSource = readSource("src/features/Thought/hooks/useThoughtsScreenActions.js");
const sharedMoveSource = readSource("src/shared/hooks/useSelectionMoveTarget.js");
const categoriesSource = readSource("src/features/Thought/hooks/useThoughtCategories.js");
const editBarSource = readSource("src/features/Thought/components/ThoughtsSelectionEditBar.js");
const orphanAuditSource = readSource("scripts/check_database_orphan_contract.js");
const thoughtSkillSource = readSource(
  ".agents/skills/mod-thought-editor/resources/thoughts-screen.md",
);
const thoughtTopSkillSource = readSource(".agents/skills/mod-thought-editor/SKILL.md");
const categorySkillSource = readSource(
  ".agents/skills/mod-warehouse/resources/category-hierarchy.md",
);
const sharedComponentSkillSource = readSource(".agents/skills/eng-shared-components/SKILL.md");

[
  "const [isMoveMode, setIsMoveMode] = useState(false);",
  "const [moveTargetCategoryId, setMoveTargetCategoryId] = useState(null);",
  "onMove={currentPile ? () => setMoveModalVisible(true) : handleMoveSelected}",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtsScreenSource,
    snippet,
    `Thought home move flow missing screen snippet: ${snippet}`,
  ),
);

requireNotInSource(
  failures,
  thoughtsScreenSource,
  "onMove={() => setMoveModalVisible(true)}",
  "Thought home root move must not open MoveThoughtModal directly",
);

[
  'import useSelectionMoveTarget from "@shared/hooks/useSelectionMoveTarget";',
  "const normalizeThoughtParentId = useCallback((parentId) => {",
  "const currentLeafCategoryId = useMemo(() => {",
  "} = useSelectionMoveTarget({",
  "selectedIds: Array.from(selectedThoughtIds),",
  "moveTargetId: moveTargetCategoryId,",
  "setMoveTargetId: setMoveTargetCategoryId,",
  "normalizeSourceId: normalizeThoughtParentId,",
  "isExcludedItem: isDiaryItem,",
  "if (!isMoveMode) {",
  "beginMoveMode();",
  "const { idsToMove, excludedIds } = getMovableSelectedIds();",
  "await updateThoughtsParent(idsToMove, moveTargetCategoryId);",
  "setIsMoveMode(false);",
  "resetMoveTarget();",
  "isMoveReady,",
].forEach((snippet) =>
  requireInSource(
    failures,
    actionsSource,
    snippet,
    `Thought home move action missing database snippet: ${snippet}`,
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

[
  "const collectLeafIds = (nodes) => {",
  "setMoveTargetCategoryId?.(allLeafIds.has(normalizedId) ? pillId : null);",
  "setMoveTargetCategoryId?.(allLeafIds.has(normalizedId) ? categoryId : null);",
].forEach((snippet) =>
  requireInSource(
    failures,
    categoriesSource,
    snippet,
    `Thought category move target contract missing snippet: ${snippet}`,
  ),
);

[
  'name={isMoveMode ? "checkmark" : "folder-open-outline"}',
  '{isMoveMode ? "确定" : "移动"}',
  "const canMove = hasSelection && (!isMoveMode || isMoveReady);",
].forEach((snippet) =>
  requireInSource(
    failures,
    editBarSource,
    snippet,
    `Thought move edit bar contract missing snippet: ${snippet}`,
  ),
);

[
  "根首页移动模式（与仓库首页统一）",
  "目标等于原 parent_id 时灰显禁用",
  "必须调用 `src/shared/hooks/useSelectionMoveTarget.js`",
  "根首页不得打开该弹窗",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtSkillSource,
    snippet,
    `Thought move skill contract missing snippet: ${snippet}`,
  ),
);

[
  "统一移动模式（仓库首页 + 想法根首页）",
  "本节是仓库首页和想法根首页移动模式的唯一产品/工程真相源",
  "`moveMode` 只决定“按钮显示为确定”；`isMoveReady` 只决定“确定是否可点”",
  "禁止新增第二套 `resolveMoveTarget*`",
  "parentId = THOUGHT_UNCATEGORIZED_ID",
].forEach((snippet) =>
  requireInSource(
    failures,
    categorySkillSource,
    snippet,
    `Unified category move skill contract missing snippet: ${snippet}`,
  ),
);

[
  "根首页移动模式与仓库共享目标校验",
  "根首页移动是否继续调用 `useSelectionMoveTarget`",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtTopSkillSource,
    snippet,
    `Thought top-level skill contract missing snippet: ${snippet}`,
  ),
);

requireInSource(
  failures,
  sharedComponentSkillSource,
  "移动确认文案跟 moveMode",
  "Shared component skill must document move button copy is controlled by moveMode",
);

requireNotInSource(
  failures,
  categorySkillSource,
  "parentId = null",
  "Unified category skill must not tell new thought creation to write null parentId",
);

[
  "AND NOT EXISTS (SELECT 1 FROM thoughts parent WHERE parent.id = t.parent_id)",
  "AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = t.parent_id)",
].forEach((snippet) =>
  requireInSource(
    failures,
    orphanAuditSource,
    snippet,
    `Thought parent_id orphan audit missing snippet: ${snippet}`,
  ),
);

try {
  ensureSqliteBinary();

  const { dir, dbPath } = createTempDb("app-thought-home-move");
  try {
    applyCurrentSchema(dbPath);

    execSql(
      dbPath,
      `
      INSERT INTO categories (id, title, parent_id, created_at, display_order, domain)
      VALUES
        ('cat_thought_uncategorized', '未分类', NULL, 1700000000000, -1, 'thought'),
        ('cat_thought_target', '目标分类', NULL, 1700000000000, 0, 'thought');

      INSERT INTO thoughts (id, title, type, parent_id, created_at, updated_at, deleted_at)
      VALUES
        ('thought_move_a', '待移动想法 A', 'thought', 'cat_thought_uncategorized', 1700000000000, 1700000000000, NULL),
        ('thought_keep_b', '保留想法 B', 'thought', 'cat_thought_uncategorized', 1700000000000, 1700000000000, NULL);

      UPDATE thoughts
         SET parent_id = 'cat_thought_target', updated_at = 1700000001000
       WHERE id IN ('thought_move_a');
      `,
    );

    const movedRows = queryRows(
      dbPath,
      `
      SELECT id, parent_id, updated_at
        FROM thoughts
       WHERE id IN ('thought_move_a', 'thought_keep_b')
       ORDER BY id
      `,
    );

    const moved = movedRows.find((row) => row.id === "thought_move_a");
    const kept = movedRows.find((row) => row.id === "thought_keep_b");

    if (moved?.parent_id !== "cat_thought_target" || moved?.updated_at !== 1700000001000) {
      failures.push(`thought move update mismatch (${JSON.stringify(movedRows)})`);
    }

    if (kept?.parent_id !== "cat_thought_uncategorized") {
      failures.push(`thought move updated unselected row (${JSON.stringify(movedRows)})`);
    }

    const orphanRows = queryRows(
      dbPath,
      `
      SELECT t.id
        FROM thoughts t
       WHERE t.parent_id IS NOT NULL
         AND t.parent_id != ''
         AND NOT EXISTS (SELECT 1 FROM thoughts parent WHERE parent.id = t.parent_id)
         AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = t.parent_id)
       ORDER BY t.id
      `,
    );

    if (orphanRows.length > 0) {
      failures.push(`thought move created parent_id orphan (${JSON.stringify(orphanRows)})`);
    }
  } finally {
    removeTempDb(dir);
  }
} catch (error) {
  failures.push(`thought home move runtime harness failed: ${error.message}`);
}

exitIfFailures(
  "Thought home move database contract",
  failures,
  "Thought home move database contract OK: root move uses category parent_id, confirms through the edit bar, and stays covered by orphan checks.",
);
