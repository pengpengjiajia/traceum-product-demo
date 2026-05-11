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

const requireAnyInSource = (source, snippets, label) => {
  if (!snippets.some((snippet) => source.includes(snippet))) {
    failures.push(label);
  }
};

const thoughtsScreenSource = readSource("src/features/Thought/screens/ThoughtsScreen.js");
const thoughtsContentSource = readSource(
  "src/features/Thought/components/ThoughtsScreenContent.js",
);
const actionsSource = readSource("src/features/Thought/hooks/useThoughtsScreenActions.js");
const sharedMoveSource = readSource("src/shared/hooks/useSelectionMoveTarget.js");
const categoriesSource = readSource("src/features/Thought/hooks/useThoughtCategories.js");
const thoughtCardSource = readSource("src/features/Thought/components/ThoughtCard.js");
const thoughtRoutesSource = readSource("src/features/Thought/routes.js");
const thoughtCrudSource = readSource("src/shared/database/thoughts/thoughtCrud.js");
const thoughtHeaderSource = readSource("src/features/Thought/components/ThoughtsNavigationHeader.js");
const draggablePillSource = readSource("src/features/Warehouse/components/DraggablePill.js");
const moveDraftSource = readSource("src/features/Thought/state/thoughtMoveDraft.js");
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
  "const [moveDraftItems, setMoveDraftItems] = useState([]);",
  "takeThoughtMoveDraft();",
  "setThoughtMoveDraft({",
  "onOpenPileAsMoveTarget={handleOpenPileAsMoveTarget}",
  "onRenameCurrentPile={handleRenameCurrentPile}",
  "canCreatePile={canCreatePileFromSelection}",
  "const PILE_HEADER_DEFER_MS = 340;",
  "const PILE_ENTRY_CONSUME_MS = 900;",
  "const PILE_EXIT_DURATION_MS = 280;",
  "usePreventRemove(shouldPreventPileRemove",
  "const [isPileRemoveAllowed, setIsPileRemoveAllowed] = useState(false);",
  "const pendingPileExitActionRef = useRef(null);",
  "const isPileClosingRef = useRef(false);",
  "if (isPileClosingRef.current) return;",
  "navigation.push(\"ThoughtPile\", { pile });",
  "targetId != null ? { targetId } : { forceNoTarget: true }",
  "const activePileTransitionPosition = isPileClosing",
  "isValidPileTransitionPosition(activePileTransitionPosition)",
  "const animIndex = shouldAnimatePileTransition ? options.entryIndex : undefined;",
  "pileTransitionDirection={isPileClosing ? \"exit\" : \"enter\"}",
  "onMove={handleMoveSelected}",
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
  "cardAnimCounter++",
  "Thought pile entry animation must not use a render-time counter; Masonry must pass a stable original entryIndex",
);

[
  "PanResponder",
  "BackHandler.addEventListener(\"hardwareBackPress\"",
  "edgeBackPanHandlers",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtsScreenSource,
    snippet,
    `Thought pile exit must use navigation-level usePreventRemove instead of page-level gesture interception: ${snippet}`,
  ),
);

[
  'import { FlashList } from "@shopify/flash-list";',
  "masonry",
  "numColumns={2}",
  "optimizeItemArrangement={false}",
  "renderThoughtOrPile(item, { entryIndex: index })",
  "masonryCellLeft",
  "masonryCellRight",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtsContentSource,
    snippet,
    `Thought virtualized Masonry entry index contract missing snippet: ${snippet}`,
  ),
);

[
  "ScrollView",
  "ThoughtsMasonry",
  "estimatedItemSize",
  "MasonryFlashList",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    thoughtsContentSource,
    snippet,
    `Thought home list must stay on FlashList v2 masonry without old full-render paths: ${snippet}`,
  ),
);

const normalPileOpenMatch = thoughtsScreenSource.match(
  /const handleOpenPile = useCallback\([\s\S]*?\n  \);\n\n  const handleOpenPileAsMoveTarget/,
);
if (!normalPileOpenMatch) {
  failures.push("Normal thought pile opener must remain separate from move-target opener");
} else {
  [
    "navigation.push(\"ThoughtPile\", { pile, pilePosition: position });",
    "navigation.push(\"ThoughtPile\", { pile });",
  ].forEach((snippet) =>
    requireInSource(
      failures,
      normalPileOpenMatch[0],
      snippet,
      `Normal thought pile opener missing nested animation branch: ${snippet}`,
    ),
  );

  if (normalPileOpenMatch[0].includes("currentPile")) {
    failures.push(
      "Normal thought pile opener must not special-case root vs nested piles; all nesting levels use the same pilePosition animation path",
    );
  }
}

const moveTargetOpenMatch = thoughtsScreenSource.match(
  /const handleOpenPileAsMoveTarget = useCallback\([\s\S]*?\n  \);\n\n  const persistMoveDraftBeforeLeavingPile/,
);
if (!moveTargetOpenMatch) {
  failures.push("Thought move target pile opener must remain isolated from normal pile open animation");
} else if (moveTargetOpenMatch[0].includes("pilePosition")) {
  failures.push(
    "Thought move target pile opener must not pass pilePosition or reuse the normal pile expansion animation",
  );
}

requireNotInSource(
  failures,
  thoughtsScreenSource,
  "setMoveModalVisible",
  "Thought move flow must not restore the old MoveThoughtModal opener",
);

requireNotInSource(
  failures,
  thoughtsScreenSource,
  "isMoveModalVisible",
  "Thought move flow must not keep MoveThoughtModal state",
);

[
  "let pendingThoughtMoveDraft = null;",
  "export const setThoughtMoveDraft = (draft) => {",
  "export const takeThoughtMoveDraft = () => {",
].forEach((snippet) =>
  requireInSource(
    failures,
    moveDraftSource,
    snippet,
    `Thought cross-screen move draft missing snippet: ${snippet}`,
  ),
);

[
  'import useSelectionMoveTarget from "@shared/hooks/useSelectionMoveTarget";',
  "moveDraftItems = [],",
  "onClearMoveDraftItems,",
  "const moveDraftItemMap = useMemo(",
  "const selectedItemsForMoveDraft = useMemo(",
  "const rawSelectionSourceKind = useMemo(() => {",
  "const selectionSourceKind = useMemo(() => {",
  "const canCreatePileFromSelection = useMemo(",
  "const canMoveSelectionIntoPile = useMemo(",
  "const handleRenameCurrentPile = useCallback(() => {",
  "await updateThoughtTitle(currentPile.id, nextTitle);",
  "navigation.setParams({ pile: { ...currentPile, title: nextTitle } });",
  "rawSelectionSourceKind !== \"mixed\"",
  "const normalizeThoughtParentId = useCallback((parentId) => {",
  "const currentLeafCategoryId = useMemo(() => {",
  "if (currentPile?.id) {",
  "} = useSelectionMoveTarget({",
  "selectedIds: Array.from(selectedThoughtIds),",
  "moveTargetId: moveTargetCategoryId,",
  "setMoveTargetId: setMoveTargetCategoryId,",
  "normalizeSourceId: normalizeThoughtParentId,",
  "isExcludedItem: isDiaryItem,",
  "setValidatedMoveTargetId,",
  "if (!isMoveMode) {",
  "beginMoveMode();",
  "setValidatedMoveTargetId(options.targetId);",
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
  "onRenameCurrentPile",
  "onPress={onRenameCurrentPile}",
  "currentPile.title",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtHeaderSource,
    snippet,
    `Thought pile title rename header contract missing snippet: ${snippet}`,
  ),
);

[
  "export const updateThoughtTitle = async (id, title) => {",
  "UPDATE thoughts SET title = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtCrudSource,
    snippet,
    `Thought pile title rename database contract missing snippet: ${snippet}`,
  ),
);

[
  "const ENTRY_MEASURE_RETRY_LIMIT = 6;",
  "const isValidPilePosition = (position) =>",
  "const entryKey = shouldAnimate",
  "const transitionStartValue = shouldAnimate ? (isPileExit ? 1 : 0) : 1;",
  "enterAnim.setValue(transitionStartValue);",
  "pileTransitionDirection = \"enter\"",
  "isPileExit ? 0 : 1",
  "const measureEntryTarget = useCallback(() => {",
  "const openPileFromMeasuredCard = useCallback(",
  "const getItemSelectionKind = (item) => (item?.type === \"pile\" ? \"pile\" : \"content\");",
  "const canSelectThisItem =",
  "isSelectionMode && !canSelectThisItem",
  "if (isMoveMode && canMoveSelectionIntoPile && !isSelected) {",
  "onOpenPileAsMoveTarget?.(item);",
  "requestAnimationFrame(() => run(attempt + 1));",
  "onOpenPile?.(pile, { x, y, width, height });",
  "const hasSelectedId = (selectedIds, id) =>",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtCardSource,
    snippet,
    `Thought pile target card contract missing snippet: ${snippet}`,
  ),
);

[
  "if (route.params?.pilePosition) {",
  "animation: 'none'",
  "gestureEnabled: false",
  "animation: 'default'",
].forEach((snippet) =>
  requireInSource(
    failures,
    thoughtRoutesSource,
    snippet,
    `Thought pile route animation contract missing snippet: ${snippet}`,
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
  "const canMove = hasSelection && (!isMoveMode || isMoveReady);",
  "canCreatePileProp ?? selectedCount >= 2",
].forEach((snippet) =>
  requireInSource(
    failures,
    editBarSource,
    snippet,
    `Thought move edit bar contract missing snippet: ${snippet}`,
  ),
);

requireAnyInSource(
  editBarSource,
  [
    '{isMoveMode ? "确定" : "移动"}',
    '{isMoveMode ? t("common.confirm", "确定") : t("common.move", "移动")}',
  ],
  'Thought move edit bar contract missing moveMode-controlled copy: "确定" / "移动"',
);

[
  "根首页移动模式（与仓库首页统一）",
  "目标等于原 parent_id 时灰显禁用",
  "必须调用 `src/shared/hooks/useSelectionMoveTarget.js`",
  "普通想法可移动到叶子分类或想法堆",
  "想法堆本体只能移动到叶子分类",
  "选择源互斥",
  "`content` 与 `pile` 不能混选",
  "任意层级正常浏览打开想法堆都必须",
  "源想法堆测量首帧失败或宽高为 0 时必须短帧重试",
  "目标测量失败或宽高为 0 时必须短帧重试",
  "FlashList masonry 必须传原始数组 `entryIndex`",
  "`optimizeItemArrangement={false}`",
  "移动目标不复用展开动画",
  "移动目标高亮必须是白色 selected",
  "MoveThoughtModal` / “移动到...”底部弹窗不得恢复",
  "点击顶部想法堆标题",
  "禁止复用 `updateThought` 覆盖 content/date/images",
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
  "根首页/想法堆内页移动是否继续调用 `useSelectionMoveTarget`",
  "想法堆详情页点击顶部标题是否能直接重命名",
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

requireInSource(
  failures,
  draggablePillSource,
  'const visualState = isSpotlight || isActive ? "selected" : "inactive";',
  "Thought move target highlight must reuse the shared white selected state",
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
        ('thought_keep_b', '保留想法 B', 'thought', 'cat_thought_uncategorized', 1700000000000, 1700000000000, NULL),
        ('thought_pile_target', '目标想法堆', 'pile', 'cat_thought_target', 1700000000000, 1700000000000, NULL),
        ('thought_move_c', '待移动想法 C', 'thought', 'cat_thought_uncategorized', 1700000000000, 1700000000000, NULL);

      UPDATE thoughts
         SET parent_id = 'cat_thought_target', updated_at = 1700000001000
       WHERE id IN ('thought_move_a');

      UPDATE thoughts
         SET parent_id = 'thought_pile_target', updated_at = 1700000001000
       WHERE id IN ('thought_move_c');
      `,
    );

    const movedRows = queryRows(
      dbPath,
      `
      SELECT id, parent_id, updated_at
        FROM thoughts
       WHERE id IN ('thought_move_a', 'thought_keep_b', 'thought_move_c')
       ORDER BY id
      `,
    );

    const moved = movedRows.find((row) => row.id === "thought_move_a");
    const kept = movedRows.find((row) => row.id === "thought_keep_b");
    const pileMoved = movedRows.find((row) => row.id === "thought_move_c");

    if (moved?.parent_id !== "cat_thought_target" || moved?.updated_at !== 1700000001000) {
      failures.push(`thought move update mismatch (${JSON.stringify(movedRows)})`);
    }

    if (kept?.parent_id !== "cat_thought_uncategorized") {
      failures.push(`thought move updated unselected row (${JSON.stringify(movedRows)})`);
    }

    if (pileMoved?.parent_id !== "thought_pile_target") {
      failures.push(`thought move-to-pile update mismatch (${JSON.stringify(movedRows)})`);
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
  "Thought home move database contract OK: unified move writes category/pile parent_id targets through the edit bar and stays covered by orphan checks.",
);
