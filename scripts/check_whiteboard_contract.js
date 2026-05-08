const { readSource } = require("./lib/sqliteRuntimeHarness");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const requireNotInSource = (source, snippet, label) => {
  if (source.includes(snippet)) {
    failures.push(label);
  }
};

const requireNotInSources = (sources, snippets, labelFor) => {
  sources.forEach(([name, source]) => {
    snippets.forEach((snippet) =>
      requireNotInSource(source, snippet, labelFor(name, snippet)),
    );
  });
};

const requireSectionNotInSource = (source, startSnippet, endSnippet, snippet, label) => {
  const start = source.indexOf(startSnippet);
  const end = source.indexOf(endSnippet, start + startSnippet.length);
  if (start === -1 || end === -1) {
    failures.push(`Cannot find guarded source section for ${label}`);
    return;
  }
  const section = source.slice(start, end);
  requireNotInSource(section, snippet, label);
};

const packageSource = readSource("package.json");
const headerSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardHeader.js",
);
const importCardModalSource = readSource("src/features/Thought/components/ImportCardModal.js");
const screenSource = readSource("src/features/Thought/screens/WhiteboardScreen.js");
const canvasSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardCanvas.js",
);
const canvasLayersSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardCanvasLayers.js",
);
const boardGroupFrameSource = readSource(
  "src/features/Thought/components/BoardGroupFrame.js",
);
const mentionBridgeSource = readSource("src/engines/thought-template/useMentionBridge.js");
const stickyNoteSource = readSource("src/features/Thought/components/StickyNote.js");
const canvasGestureSource = readSource("src/engines/whiteboard/hooks/useCanvasGesture.js");
const canvasGestureSharedSource = readSource(
  "src/engines/whiteboard/hooks/useCanvasGesture.shared.js",
);
const canvasGestureIosSource = readSource(
  "src/engines/whiteboard/hooks/useCanvasGesture.ios.js",
);
const canvasGestureAndroidSource = readSource(
  "src/engines/whiteboard/hooks/useCanvasGesture.android.js",
);
const floatingPillSource = readSource(
  "src/shared/components/ui/FloatingGlassPill.shared.js",
);
const thoughtCardSource = readSource("src/engines/whiteboard/cards/WhiteboardCard.js");
const entityCardSource = readSource(
  "src/engines/whiteboard/cards/EntityWhiteboardCard.js",
);
const planCardSource = readSource("src/engines/whiteboard/cards/PlanWhiteboardCard.js");
const cardDragSource = readSource("src/engines/whiteboard/hooks/useCardDrag.js");
const cardChromeSource = readSource("src/engines/whiteboard/cards/whiteboardCardChrome.js");
const geometrySource = readSource("src/engines/whiteboard/whiteboardGeometry.js");
const mediaSource = readSource("src/engines/whiteboard/whiteboardMedia.js");
const canvasConfigSource = readSource(
  "src/engines/whiteboard/whiteboardCanvasConfig.js",
);
const gestureConfigSource = readSource(
  "src/engines/whiteboard/whiteboardGestureConfig.js",
);
const subComponentsSource = readSource("src/engines/whiteboard/WhiteboardSubComponents.js");
const screenStylesSource = readSource(
  "src/features/Thought/screens/WhiteboardScreen.styles.js",
);
const linksSource = readSource("src/engines/whiteboard/hooks/useWhiteboardLinks.js");
const radialMenuSource = readSource(
  "src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js",
);
const dragHandlersSource = readSource(
  "src/features/Thought/hooks/useWhiteboardDragHandlers.ts",
);
const boardTypeSource = readSource("src/features/Thought/hooks/useBoardType.ts");
const whiteboardDataSource = readSource(
  "src/features/Thought/hooks/useWhiteboardData.ts",
);
const boardThoughtsSource = readSource("src/shared/database/board/boardThoughts.js");
const boardGroupsSource = readSource("src/shared/database/board/boardGroups.js");
const planningProjectionLinksSource = readSource(
  "src/shared/database/planningProjectionLinks.ts",
);
const databaseDdlSource = readSource("src/shared/database/schema/databaseDdl.js");
const locateButtonSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardLocateButton.js",
);
const lifecycleSource = readSource(
  "src/features/Thought/hooks/useWhiteboardLifecycle.ts",
);
const openWhiteboardSource = readSource("src/shared/navigation/openWhiteboard.js");
const whiteboardOpenSources = [
  ["usePileMenuAction", readSource("src/shared/hooks/usePileMenuAction.js")],
  [
    "useThoughtsScreenActions",
    readSource("src/features/Thought/hooks/useThoughtsScreenActions.js"),
  ],
  ["ThoughtCard", readSource("src/features/Thought/components/ThoughtCard.js")],
  [
    "useHomeScreenCategoryPills",
    readSource("src/features/Warehouse/hooks/useHomeScreenCategoryPills.js"),
  ],
  [
    "useGraphNodeNavigation",
    readSource("src/features/Schedule/hooks/useGraphNodeNavigation.js"),
  ],
  ["BioDetailScreen", readSource("src/features/Thought/screens/BioDetailScreen.js")],
  [
    "LinkedThoughtsSection",
    readSource("src/features/Schedule/components/LinkedThoughtsSection.js"),
  ],
  ["PlanPanoramaScreen", readSource("src/features/Schedule/screens/PlanPanoramaScreen.js")],
  ["useBioEditor", readSource("src/engines/thought-template/useBioEditor.js")],
];
const designTokensSource = readSource("src/shared/theme/designTokens.js");
const contractDocSource = readSource("docs/contracts/whiteboard_dual_platform_contract.md");
const docsReadmeSource = readSource("docs/README.md");
const whiteboardSkillSource = readSource(".agents/skills/eng-whiteboard/SKILL.md");
const whiteboardInteractionMapSource = readSource(
  ".agents/skills/eng-whiteboard/resources/interaction-map.md",
);
const whiteboardUiTreeSource = readSource(
  ".agents/skills/eng-whiteboard/resources/ui-tree.md",
);

[
  '"audit:whiteboard-contract": "node scripts/check_whiteboard_contract.js"',
].forEach((snippet) =>
  requireInSource(
    packageSource,
    snippet,
    `package.json missing whiteboard contract script: ${snippet}`,
  ),
);

const contractGateMentions = packageSource.match(/npm run audit:whiteboard-contract/g) || [];
if (contractGateMentions.length < 2) {
  failures.push(
    "package.json should run audit:whiteboard-contract in both health:android and health:all",
  );
}

[
  "canCreateGroup = true",
  "canDeleteSelected = true",
  "showGroupAction",
  "showDeleteAction",
  "const HEADER_CONTROL_SIZE = 40",
  "const HEADER_CONTROL_ICON_SIZE = 22",
  "const HEADER_ACTION_SIZE = 40",
  "const HEADER_ACTION_ICON_SIZE = 22",
  "HeaderActionButton",
  "icon={editIcon}",
  "size={HEADER_CONTROL_SIZE}",
  "iconSize={HEADER_CONTROL_ICON_SIZE}",
  "backgroundColor: \"transparent\"",
  "iconColor={actionIconColor}",
].forEach((snippet) =>
  requireInSource(
    headerSource,
    snippet,
    `WhiteboardHeader missing edit-mode toggle snippet: ${snippet}`,
  ),
);

[
  "onToggle={editMode ? onToggleEditMode : onQuickAdd}",
  "onQuickAdd",
  "inactiveBackgroundColor={HEADER_ACTION_SURFACE}",
  "HEADER_ACTION_SURFACE",
  "backgroundColor: \"rgba(60,60,67,0.06)\"",
].forEach((snippet) =>
  requireNotInSource(
    headerSource,
    snippet,
    `WhiteboardHeader must not route edit to add actions or reintroduce gray inner button fill: ${snippet}`,
  ),
);

[
  'color="#FF3B30"',
  'iconColor="#FF3B30"',
].forEach((snippet) =>
  requireNotInSource(
    headerSource,
    snippet,
    `WhiteboardHeader edit actions must not use a permanent red standalone icon: ${snippet}`,
  ),
);

const headerOverlayMentions = headerSource.match(/materialVariant="overlay"/g) || [];
if (headerOverlayMentions.length < 3) {
  failures.push(
    "WhiteboardHeader must use overlay glass material for back, title, and edit controls",
  );
}

[
  "materialVariant = \"default\"",
  "getFloatingGlassMaterial",
  "materialVariant,",
].forEach((snippet) =>
  requireInSource(
    floatingPillSource,
    snippet,
    `FloatingGlassPill missing overlay material support: ${snippet}`,
  ),
);

[
  "export const getFloatingGlassMaterial",
  "const isOverlayMaterial = materialVariant === \"overlay\"",
  "FLOATING_PILL.overlaySurfaceLight",
  "FLOATING_PILL.overlayBlurIntensityLight",
].forEach((snippet) =>
  requireInSource(
    designTokensSource,
    snippet,
    `FloatingGlassPill material helper missing overlay material support: ${snippet}`,
  ),
);

[
  "overlayBlurIntensityLight",
  "overlaySurfaceLight",
  "overlayWashLight",
  "overlayBorderColor",
  "overlayFallbackSurfaceLight",
  "overlayFallbackBorderColor",
].forEach((snippet) =>
  requireInSource(
    designTokensSource,
    snippet,
    `FLOATING_PILL token missing overlay glass material value: ${snippet}`,
  ),
);

[
  "useWhiteboardRadialMenu({",
  "openRadialMenuAt",
  "handleRadialSelect",
  "handleRadialGestureMove",
  "handleRadialGestureEnd",
].forEach((snippet) =>
  requireInSource(
    screenSource,
    snippet,
    `WhiteboardScreen missing unified whiteboard action hook snippet: ${snippet}`,
  ),
);

[
  "canCreateGroup={!isPanoramaBoard}",
  "canDeleteSelected={canDeleteSelectedCards}",
  "const canDeleteSelectedCards = useMemo",
].forEach((snippet) =>
  requireInSource(
    screenSource,
    snippet,
    `WhiteboardScreen must keep panorama projection-safe edit actions: ${snippet}`,
  ),
);

[
  "resolveExplicitBoardType",
  "setBoardType(resolveExplicitBoardType(paramCategoryId, paramGoalId, paramBoardType))",
  "setCategoryId(paramCategoryId || null)",
  "setCategoryId(null)",
  "paramBoardType === \"legacy_goal\" || paramGoalId",
].forEach((snippet) =>
  requireInSource(
    boardTypeSource,
    snippet,
    `useBoardType must resync latest route params when Whiteboard route is reused: ${snippet}`,
  ),
);

[
  "export const openWhiteboard",
  "export const resolveWhiteboardRouteType",
  "export const getWhiteboardRouteKey",
  "export const buildWhiteboardRouteParams",
  'return "thought"',
  "boardType: resolveWhiteboardRouteType({ boardType, categoryId, goalId })",
  "wb_panorama_",
  "wb_warehouse_",
  "wb_thought_",
  "boardId == null || boardId === \"\"",
  'navigation.push(WHITEBOARD_ROUTE_NAME, params)',
  "Date.now()",
  "merge: false",
].forEach((snippet) =>
  requireInSource(
    openWhiteboardSource,
    snippet,
    `openWhiteboard helper must push a fresh route before falling back to navigate: ${snippet}`,
  ),
);

[
  "WHITEBOARD_ROUTE_NAME",
  "buildWhiteboardRouteParams({",
  'boardType: "panorama"',
].forEach((snippet) =>
  requireInSource(
    screenSource,
    snippet,
    `WhiteboardScreen legacy redirect must reuse unified route params: ${snippet}`,
  ),
);

whiteboardOpenSources.forEach(([name, source]) =>
  requireInSource(
    source,
    "openWhiteboard(navigation",
    `${name} must open Whiteboard through the unified helper`,
  ),
);

requireNotInSources(
  whiteboardOpenSources,
  [
    'navigation.navigate("Whiteboard"',
    "navigation.navigate('Whiteboard'",
    'name: "Whiteboard"',
    "name: 'Whiteboard'",
  ],
  (name, snippet) =>
    `${name} must not hand-write Whiteboard navigation after route helper consolidation: ${snippet}`,
);

[
  'label: "编辑"',
  'key: "edit"',
  "onToggleEditMode",
].forEach((snippet) =>
  requireNotInSource(
    radialMenuSource,
    snippet,
    `Whiteboard blank long-press menu must stay add-only: ${snippet}`,
  ),
);

[
  "searchMentionCandidates,",
  "importItemToBoard,",
  "upsertPlanningCardProjection,",
  "const IMPORT_SEARCH_DEBOUNCE_MS = MENTION_SEARCH_DEBOUNCE_MS",
  "const IMPORTABLE_NODE_TYPES = new Set([\"thought\", \"item\", \"goal\", \"project\", \"habit\"])",
  "const PLAN_NODE_TYPES = new Set([\"goal\", \"project\", \"habit\"])",
  "const PANORAMA_NODE_TYPES = new Set([\"thought\", \"item\", \"goal\", \"project\"])",
  "isCurrentPlanningNode",
  "searchSeqRef",
  "searchTimerRef",
  "const nodes = await searchMentionCandidates(queryText)",
  "return filterAlreadyImported(nodes)",
  "if (!queryText) return []",
  "sheetBodyHeight",
  "keyboardShouldPersistTaps=\"handled\"",
  "keyboardDismissMode=\"on-drag\"",
  "isNodeTypeAllowedForBoard",
  "const hasQuery = query.trim().length > 0",
  "Unsupported import node type",
].forEach((snippet) =>
  requireInSource(
    importCardModalSource,
    snippet,
    `ImportCardModal must reuse @ mention global search semantics: ${snippet}`,
  ),
);

[
  "export const MENTION_SEARCH_DEBOUNCE_MS = 120",
  "export async function searchMentionCandidates",
  "const results = await searchNodes(searchText)",
  "return rankMentionSuggestions(filteredResults, searchText)",
].forEach((snippet) =>
  requireInSource(
    mentionBridgeSource,
    snippet,
    `useMentionBridge must expose reusable @ mention search semantics: ${snippet}`,
  ),
);

[
  "title?.toLowerCase().includes",
  "searchThoughts(text)",
  "searchImportableItems(text",
  "searchThoughts,",
  "searchImportableItems,",
  "getAllGoals",
  "getAllPlans",
  "activeTab",
  "visibleTabs",
  "initialTab",
  "tabBar",
  "tabSelected",
  "typeDot",
  "searchPlaceholder",
  "placeholder=",
  "placeholderTextColor",
  "搜索\"",
  "搜索想法、实体、规划",
  "Keyboard.addListener",
  "keyboardHeight",
].forEach((snippet) =>
  requireNotInSource(
    importCardModalSource,
    snippet,
    `ImportCardModal must stay a simple global search without tab-local browsing/default lists: ${snippet}`,
  ),
);

[
  "CREATE TABLE IF NOT EXISTS board_item_items",
  "PRIMARY KEY (board_id, item_id)",
].forEach((snippet) =>
  requireInSource(
    databaseDdlSource,
    snippet,
    `databaseDdl must define entity board projection table: ${snippet}`,
  ),
);

[
  "idx_board_item_items_board",
  "idx_board_item_items_item",
].forEach((snippet) =>
  requireInSource(
    readSource("src/shared/database/schema/databaseIndexes.js"),
    snippet,
    `databaseIndexes must index entity board projection table: ${snippet}`,
  ),
);

[
  "getBoardItemProjections",
  "importItemToBoard",
  "updateItemBoardProjection",
  "removeItemProjectionFromBoard",
].forEach((snippet) =>
  requireInSource(
    readSource("src/shared/database/board/categoryBoardItems.js"),
    snippet,
    `categoryBoardItems must expose entity projection CRUD: ${snippet}`,
  ),
);

[
  "getBoardItemProjections",
  "projectedItems",
  'if (boardType === "panorama") {',
  "syncGroupPositions(cardPosMap.current, []);",
  "setGroups([]);",
].forEach((snippet) =>
  requireInSource(
    whiteboardDataSource,
    snippet,
    `useWhiteboardData must load entity projections and reject panorama groups: ${snippet}`,
  ),
);

[
  "isImportedBoardEntityCard",
  "updateItemBoardProjection",
  "removeItemProjectionFromBoard",
].forEach((snippet) =>
  requireInSource(
    dragHandlersSource,
    snippet,
    `useWhiteboardDragHandlers must move/delete imported entity projections: ${snippet}`,
  ),
);

[
  "WHITEBOARD_RADIAL_ITEMS",
  'key: "group"',
  'key: "photo"',
  'key: "camera"',
  'key: "import"',
  'fallback: "分组"',
  'boardTypeRef.current === "panorama"',
  "规划空间不使用分组框",
  "createBoardGroup(",
  "handleRadialGestureMove",
  "handleRadialGestureEnd",
  "getGestureSelectedKey",
  "triggerRadialSelectionHaptic",
  "Haptics.selectionAsync",
  "closeRadialMenu();",
  "radialAnimationTokenRef",
  "radialAnim.stopAnimation();",
].forEach((snippet) =>
  requireInSource(
    radialMenuSource,
    snippet,
    `Whiteboard radial menu missing hold-slide group add snippet: ${snippet}`,
  ),
);

[
  "WAREHOUSE_RADIAL_ITEMS",
  'key: "import_entity"',
  "warehouseGroupsTitle",
  "warehouseImageTitle",
  "PANORAMA_RADIAL_ITEMS",
  'key: "import_goal"',
  'key: "import_action"',
  "图片卡片只用于想法白板",
].forEach((snippet) =>
  requireNotInSource(
    radialMenuSource,
    snippet,
    `Whiteboard radial menu must not keep a special panorama-only action set: ${snippet}`,
  ),
);

[
  "RADIAL_ACTIVE_SURFACE",
  "RADIAL_ACTIVE_HALO",
  "RADIAL_ACTIVE_ICON",
  "active ? 1.08 : 1",
  "active ? '#4F46E5'",
  "active ? 'rgba(99,102,241,0.42)'",
  "active ? '#6366F1'",
].forEach((snippet) =>
  requireNotInSource(
    subComponentsSource,
    snippet,
    `Whiteboard radial menu active state must stay on shared selected chrome: ${snippet}`,
  ),
);

requireSectionNotInSource(
  subComponentsSource,
  "export const RadialMenu",
  "RadialMenu.displayName",
  "haptic",
  "Whiteboard radial menu visual component must not own haptics",
);

[
  "getFlatPillChrome({ isDark: ac.isDark, state: 'selected', tintColor: ICON_COLOR })",
  "activeProgress.interpolate",
  "activeChrome.shadowLayers || []",
  "activeChrome.backgroundColor",
  "activeChrome.borderTopColor",
  "activeChrome.borderBottomColor",
  "activeChrome.textColor",
].forEach((snippet) =>
  requireInSource(
    subComponentsSource,
    snippet,
    `Whiteboard radial menu missing shared selected chrome snippet: ${snippet}`,
  ),
);

[
  'phase: "start"',
  'phase: "move"',
  'phase: "end"',
  'phase: "cancel"',
].forEach((snippet) => {
  requireInSource(
    canvasGestureSharedSource,
    snippet,
    `Shared canvas gesture missing blank hold-slide phase snippet: ${snippet}`,
  );
  requireInSource(
    canvasGestureIosSource,
    snippet,
    `iOS canvas gesture missing blank hold-slide phase snippet: ${snippet}`,
  );
});

[
  "radialMenu={radialMenu}",
  "radialAnim={radialAnim}",
  "highlightedKey={highlightedKey}",
  "closeRadialMenu={closeRadialMenu}",
  "radialPan={radialPan}",
].forEach((snippet) =>
  requireNotInSource(
    screenSource,
    snippet,
    `WhiteboardScreen should not pass removed background radial menu prop: ${snippet}`,
  ),
);

[
  "supportsWhiteboardBackgroundRadialMenu",
  "radialPan",
  "<RadialMenu",
].forEach((snippet) =>
  requireNotInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas should not render platform-split background radial menu path: ${snippet}`,
  ),
);

[
  "viewportPanHandlers",
  "backgroundPanHandlers",
  "<Animated.View",
  "nativeScrollView",
  "pinchGestureEnabled",
].forEach((snippet) =>
  requireInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas missing unified transform canvas snippet: ${snippet}`,
  ),
);

[
  "if (!canvasReady",
  "ActivityIndicator",
].forEach((snippet) =>
  requireNotInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas must not block the grid/canvas host behind initialization state: ${snippet}`,
  ),
);

[
  "canvasReady={canvasReady}",
  "const { canvasReady } = useWhiteboardLifecycle",
].forEach((snippet) =>
  requireNotInSource(
    screenSource,
    snippet,
    `WhiteboardScreen must not pass initialization readiness back into the canvas render path: ${snippet}`,
  ),
);

[
  'import useCanvasGesture from "./useCanvasGesture.shared";',
].forEach((snippet) =>
  requireInSource(
    canvasGestureSource,
    snippet,
    `useCanvasGesture fallback entry missing shared base snippet: ${snippet}`,
  ),
);

[
  "createCanvasGestureHook",
  "PanResponder.create({",
  "transformOrigin: \"top left\"",
  "onBlankLongPressRef",
  "getViewportCenter",
  "viewportBounds",
].forEach((snippet) =>
  requireInSource(
    canvasGestureSharedSource,
    snippet,
    `useCanvasGesture.shared missing cross-platform gesture base snippet: ${snippet}`,
  ),
);

[
  "native UIScrollView zoom",
  "nativeScrollView: true",
  "zoomScaleRef",
  "getViewportCenter",
  "viewportBounds",
  "backgroundPanHandlers",
  "onBlankLongPressRef",
  "onTouchStart",
  "zoomPercentRef",
].forEach((snippet) =>
  requireInSource(
    canvasGestureIosSource,
    snippet,
    `useCanvasGesture.ios missing native iOS viewport snippet: ${snippet}`,
  ),
);

[
  "canvasTouchLayer",
  "{...backgroundPanHandlers}",
].forEach((snippet) =>
  requireInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas missing iOS blank touch layer snippet: ${snippet}`,
  ),
);

[
  "canvasTouchLayer",
  "WHITEBOARD_CANVAS_SIZE",
].forEach((snippet) =>
  requireInSource(
    screenStylesSource,
    snippet,
    `Whiteboard styles missing iOS blank touch layer snippet: ${snippet}`,
  ),
);

[
  "onStartShouldSetResponder",
  "onResponderGrant",
  "isDirectCanvasTouch",
].forEach((snippet) =>
  requireNotInSource(
    canvasGestureIosSource,
    snippet,
    `useCanvasGesture.ios background long-press must not block native ScrollView pan: ${snippet}`,
  ),
);

[
  'platform: "android"',
  "createCanvasGestureHook",
].forEach((snippet) =>
  requireInSource(
    canvasGestureAndroidSource,
    snippet,
    `useCanvasGesture.android missing platform entry snippet: ${snippet}`,
  ),
);

[
  "getWhiteboardCardSurface",
  "getWhiteboardCardShadow",
  "getWhiteboardCardBorderStyle",
  "zoomScaleValue",
].forEach((snippet) => {
  requireInSource(
    thoughtCardSource,
    snippet,
    `WhiteboardCard missing shared chrome helper snippet: ${snippet}`,
  );
  requireInSource(
    entityCardSource,
    snippet,
    `EntityWhiteboardCard missing shared chrome helper snippet: ${snippet}`,
  );
  requireInSource(
    planCardSource,
    snippet,
    `PlanWhiteboardCard missing shared chrome helper snippet: ${snippet}`,
  );
});

[
  "parseWhiteboardImageUris",
  "isWhiteboardImageOnlyCard",
  "getWhiteboardTextPreview",
  "isImageOnlyCard",
  "styles.photoCardInner",
  "styles.photoImage",
  "contentFit=\"cover\"",
].forEach((snippet) =>
  requireInSource(
    thoughtCardSource,
    snippet,
    `WhiteboardCard missing direct photo-card rendering snippet: ${snippet}`,
  ),
);

[
  "export const WHITEBOARD_IMAGE_CARD_STATUS",
  "export const parseWhiteboardImageUris",
  "export const isWhiteboardImageOnlyCard",
  "item?.status === WHITEBOARD_IMAGE_CARD_STATUS",
  "BLANK_TITLES",
].forEach((snippet) =>
  requireInSource(
    mediaSource,
    snippet,
    `whiteboardMedia missing explicit image-card contract: ${snippet}`,
  ),
);

[
  "WHITEBOARD_IMAGE_CARD_STATUS",
  "insertImageCard",
  "persistImageUri",
].forEach((snippet) =>
  requireInSource(
    radialMenuSource,
    snippet,
    `useWhiteboardRadialMenu must create explicit image cards: ${snippet}`,
  ),
);

requireNotInSource(
  radialMenuSource,
  "WHITEBOARD_IMAGE_CARD_TAG",
  "useWhiteboardRadialMenu must not write image-card markers into user tag_label",
);

[
  "gestureCancelled",
  "onPanResponderTerminationRequest: () => !isDragging.current",
  "clearTimeout(longPressTimer.current)",
].forEach((snippet) =>
  requireInSource(
    cardDragSource,
    snippet,
    `useCardDrag must require a settled long press before moving cards: ${snippet}`,
  ),
);

[
  "WHITEBOARD_CARD_BORDER_SCREEN_WIDTH",
  "WHITEBOARD_CARD_SELECTED_BORDER_SCREEN_WIDTH",
  "export function getWhiteboardCardBorderStyle({",
  "screenWidth / safeScale",
  "StyleSheet.hairlineWidth",
].forEach((snippet) =>
  requireInSource(
    cardChromeSource,
    snippet,
    `whiteboardCardChrome missing scale-aware border snippet: ${snippet}`,
  ),
);

[
  "fallbackSurfaceLight: GLASS_CONTROL.fallbackSurfaceLight",
  "fallbackSurfaceDark: GLASS_CONTROL.fallbackSurfaceDark",
  "fallbackWashLight: GLASS_CONTROL.fallbackWashLight",
  "fallbackWashDark: GLASS_CONTROL.fallbackWashDark",
  "fallbackBorderColor: GLASS_CONTROL.fallbackBorderColor",
  "fallbackBorderColorDark: GLASS_CONTROL.fallbackBorderColorDark",
].forEach((snippet) =>
  requireInSource(
    designTokensSource,
    snippet,
    `GLASS token missing static whiteboard card material fallback: ${snippet}`,
  ),
);

[
  "GLASS.fallbackSurfaceLight",
  "GLASS.fallbackSurfaceDark",
  "GLASS.fallbackWashLight",
  "GLASS.fallbackWashDark",
  "GLASS.fallbackBorderColor",
  "GLASS.fallbackBorderColorDark",
].forEach((snippet) =>
  requireInSource(
    cardChromeSource,
    snippet,
    `whiteboardCardChrome must read static GLASS card material token: ${snippet}`,
  ),
);

[
  "export const WHITEBOARD_CANVAS_SIZE = 12000;",
  "export const WHITEBOARD_CANVAS_CENTER = WHITEBOARD_CANVAS_SIZE / 2;",
  "export const WHITEBOARD_GRID_TILE_SIZE = 600;",
  "export const WHITEBOARD_GRID_BUFFER_WORLD = 900;",
  "export function getWhiteboardTransformViewportBounds({",
  "export function getWhiteboardScrollViewportBounds({",
  "export function getWhiteboardViewportTileKey(",
].forEach((snippet) =>
  requireInSource(
    canvasConfigSource,
    snippet,
    `whiteboardCanvasConfig missing large logical canvas contract snippet: ${snippet}`,
  ),
);

[
  "getWhiteboardTransformViewportBounds",
  "getWhiteboardViewportTileKey",
].forEach((snippet) =>
  requireInSource(
    canvasGestureSharedSource,
    snippet,
    `useCanvasGesture.shared missing viewport-bounds grid window snippet: ${snippet}`,
  ),
);

[
  "getWhiteboardScrollViewportBounds",
  "getWhiteboardViewportTileKey",
].forEach((snippet) =>
  requireInSource(
    canvasGestureIosSource,
    snippet,
    `useCanvasGesture.ios missing native viewport-bounds grid window snippet: ${snippet}`,
  ),
);

[
  "WHITEBOARD_CANVAS_SIZE",
  "canvas: { width: WHITEBOARD_CANVAS_SIZE, height: WHITEBOARD_CANVAS_SIZE }",
].forEach((snippet) =>
  requireInSource(
    screenStylesSource,
    snippet,
    `WhiteboardScreen.styles missing shared canvas size snippet: ${snippet}`,
  ),
);

[
  "viewportBounds,",
  "viewportBounds={viewportBounds}",
].forEach((snippet) =>
  requireInSource(
    screenSource,
    snippet,
    `WhiteboardScreen missing viewport bounds propagation snippet: ${snippet}`,
  ),
);

[
  "viewportBounds",
  "WhiteboardGridLayer",
  "WhiteboardLinkLayer",
  "WhiteboardCardLayer",
  "WHITEBOARD_MIN_SCALE",
  "WHITEBOARD_MAX_SCALE",
].forEach((snippet) =>
  requireInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas missing viewport grid/large-canvas snippet: ${snippet}`,
  ),
);

[
  "React.memo(function WhiteboardGridLayer",
  "React.memo(function WhiteboardLinkLayer",
  "React.memo(function WhiteboardCardLayer",
  "<GridLines viewportBounds={viewportBounds} />",
  "groupDragPreview",
  "EMPTY_ACTIONS",
].forEach((snippet) =>
  requireInSource(
    canvasLayersSource,
    snippet,
    `WhiteboardCanvasLayers missing memoized canvas layer snippet: ${snippet}`,
  ),
);

[
  "zoomPercent",
  "const zoomScaleValue = useMemo(",
  "zoomScaleValue={zoomScaleValue}",
].forEach((snippet) =>
  requireInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas missing scale-aware card border propagation snippet: ${snippet}`,
  ),
);

[
  "groupDragPreview",
  "setGroupDragPreview",
  "handleGroupDragCancel",
  "resetGroupDragState",
  "commitGroupDragPreviewPositions",
  "setGroupDragPreview(null);",
  "isFrameFullyInsideGroup",
  "getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap)",
  "getWhiteboardCardFrame(card.id, cardPosMap, cardHeightMap)",
].forEach((snippet) =>
  requireInSource(
    dragHandlersSource,
    snippet,
    `useWhiteboardDragHandlers missing lightweight group-drag preview snippet: ${snippet}`,
  ),
);

[
  "setCards(",
  "setEntityCards(",
  "setPlanCards(",
].forEach((snippet) =>
  requireSectionNotInSource(
    dragHandlersSource,
    "const handleGroupDragMove = useCallback(",
    "const handleGroupDragCancel = useCallback(",
    snippet,
    `handleGroupDragMove must not mutate card arrays while dragging: ${snippet}`,
  ),
);

[
  "group?.category_id",
  "entityCard.category_id",
  "group?.stage_id",
  "planCard.stage_id",
].forEach((snippet) =>
  requireSectionNotInSource(
    dragHandlersSource,
    "const ensureGroupDragSnapshots = useCallback(",
    "const handleGroupDragEnd = useCallback(",
    snippet,
    `group drag membership must be visual, not semantic metadata: ${snippet}`,
  ),
);

[
  "export function getWhiteboardCardWidth(cardId)",
  "export function getWhiteboardGroupNodeId(groupId)",
  "export function isWhiteboardGroupNodeId(cardId)",
  "export function getWhiteboardCardHeight(cardId, cardHeightMap)",
  "export function getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap)",
  "export function findWhiteboardCardAtPoint({",
  "Number(isWhiteboardGroupNodeId(a)) - Number(isWhiteboardGroupNodeId(b))",
  "export function buildWhiteboardViewportPositions(cardPosMap, cardHeightMap)",
  "export function getWhiteboardBounds(positions, groups = [])",
  "export function getWhiteboardViewportAnchor(bounds, mode = \"edge\")",
  "WHITEBOARD_CANVAS_CENTER",
].forEach((snippet) =>
  requireInSource(
    geometrySource,
    snippet,
    `whiteboardGeometry missing shared geometry snippet: ${snippet}`,
  ),
);

[
  "WHITEBOARD_CANVAS_SIZE",
  "WHITEBOARD_GRID_TILE_SIZE",
  "const getVisibleGridTiles = (viewportBounds = WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS)",
  "tiles.map((tile) => (",
  "activeKey = null",
  "const active = item.key === activeKey",
].forEach((snippet) =>
  requireInSource(
    subComponentsSource,
    snippet,
    `WhiteboardSubComponents missing viewport-tiled grid snippet: ${snippet}`,
  ),
);

[
  "const CANVAS_SIZE = 3000;",
  "const GRID_TILES = Array.from(",
  "GRID_TILES.map((tile) => (",
].forEach((snippet) =>
  requireNotInSource(
    subComponentsSource,
    snippet,
    `WhiteboardSubComponents must not pre-render full-canvas grid snippet: ${snippet}`,
  ),
);

requireNotInSources(
  [
    ["WhiteboardScreen.styles", screenStylesSource],
    ["WhiteboardCanvas", canvasSource],
    ["useCanvasGesture.shared", canvasGestureSharedSource],
    ["useCanvasGesture.ios", canvasGestureIosSource],
    ["WhiteboardSubComponents", subComponentsSource],
    ["whiteboardGeometry", geometrySource],
  ],
  [
    "const CANVAS_SIZE = 3000",
    "CANVAS_CENTER = 1500",
    "width: 3000",
    "height: 3000",
    "?? 1500",
    "minimumZoomScale={0.35}",
    "maximumZoomScale={4}",
  ],
  (name, snippet) =>
    `${name} must read large-canvas constants from whiteboardCanvasConfig instead of hardcoding: ${snippet}`,
);

[
  "getWhiteboardCardHeight",
  "getWhiteboardCardWidth",
  "isWhiteboardGroupNodeId",
  "return 'group';",
  "if (end === 'source') {",
  "oldLink.source_port || ports.sp",
  "getLinkType(oldLink.target_id),\n            'whiteboard',",
  "getLinkType(oldLink.source_id),",
  "updateLinkLabel(\n                    String(link.source_id),\n                    String(link.target_id),\n                    text?.trim() || '',\n                    'whiteboard',",
].forEach((snippet) =>
  requireInSource(
    linksSource,
    snippet,
    `useWhiteboardLinks missing shared geometry snippet: ${snippet}`,
  ),
);

[
  "findWhiteboardCardAtPoint",
  "getWhiteboardCardFrame",
  "getWhiteboardGroupNodeId",
  "handleGroupFrameMetrics",
  "getWhiteboardLinkTargetType(fromId)",
  "removeThoughtFromBoard(board?.id, cardId)",
  "const deleteSelectedCard = async (cardId: WhiteboardCardId) => {",
  "for (const cardId of deletableIds) {",
  "await deleteSelectedCard(cardId);",
  "updateThoughtBoardProjection(board?.id",
  "type: planType",
  "return savedItem.id;",
].forEach((snippet) =>
  requireInSource(
    dragHandlersSource,
    snippet,
    `useWhiteboardDragHandlers missing shared geometry snippet: ${snippet}`,
  ),
);

requireNotInSource(
  dragHandlersSource,
  'type: "bio"',
  "Whiteboard plan cards must pass their semantic plan type into BioDetail, not the legacy bio type",
);

[
  "const deleteOps = deletableIds.map",
  "Promise.all(deleteOps)",
].forEach((snippet) =>
  requireNotInSource(
    dragHandlersSource,
    snippet,
    `Whiteboard selected-card delete must run serially because deleteThought opens its own SQLite transaction: ${snippet}`,
  ),
);

[
  "PortDot",
  "getPortPositions(size.w, size.h)",
  "getWhiteboardGroupNodeId(group.id)",
  "editMode && Object.entries(ports)",
  "onFrameMetricsChange",
  "GROUP_FRAME_BORDER",
  "GROUP_FRAME_WASH",
  "GROUP_FRAME_RIM",
  "titleEditable = true",
  "canDelete = true",
  "titlePan",
  "bodyTapPan",
  "createGroupDragResponder",
  "requestGroupDelete",
  "删除分组？",
  "GROUP_FRAME_SELECTED_BORDER",
  'pointerEvents="auto"',
].forEach((snippet) =>
  requireInSource(
    boardGroupFrameSource,
    snippet,
    `BoardGroupFrame missing edit-mode group linking snippet: ${snippet}`,
  ),
);

[
  "⋮⋮ 长按拖动",
  "dragHint",
  "GROUP_FRAME_HINT",
].forEach((snippet) =>
  requireNotInSource(
    boardGroupFrameSource,
    snippet,
    `BoardGroupFrame must not show title drag helper text: ${snippet}`,
  ),
);

[
  "NODE_LONG_PRESS_MS: 200",
  "NODE_MOVE_CANCEL_PX: 5",
  "CARD_LONG_PRESS_ACTION_MS: 250",
  "BLANK_LONG_PRESS_MS: 260",
  "BLANK_MOVE_CANCEL_PX: 6",
  "IOS_BLANK_MOVE_CANCEL_PX: 8",
].forEach((snippet) =>
  requireInSource(
    gestureConfigSource,
    snippet,
    `whiteboardGestureConfig missing gesture threshold: ${snippet}`,
  ),
);

[
  ["useCardDrag", cardDragSource],
  ["BoardGroupFrame", boardGroupFrameSource],
  ["StickyNote", stickyNoteSource],
  ["useCanvasGesture.shared", canvasGestureSharedSource],
  ["useCanvasGesture.ios", canvasGestureIosSource],
  ["useCanvasGesture.android", canvasGestureAndroidSource],
].forEach(([name, source]) =>
  requireInSource(
    source,
    "WHITEBOARD_GESTURE",
    `${name} must read thresholds from whiteboardGestureConfig`,
  ),
);

[
  "protectedPlanIds",
  "规划空间不使用分组框",
].forEach((snippet) =>
  requireInSource(
    dragHandlersSource,
    snippet,
    `useWhiteboardDragHandlers must block projection-breaking panorama action: ${snippet}`,
  ),
);

requireNotInSource(
  dragHandlersSource,
  "clearPlanningCardProjection",
  "Selected-card deletion must not hide active planning projections",
);

[
  "styles.planningFrame",
  "styles.planningTitleBar",
  "rgba(10,132,255,0.03)",
  "阶段分组",
  "getGroupFramePalette",
  "goal_color_type",
  "getSoulAttribute(group.goal_color_type)",
].forEach((snippet) =>
  requireNotInSource(
    boardGroupFrameSource,
    snippet,
    `BoardGroupFrame must not special-case stage groups: ${snippet}`,
  ),
);

[
  "getBoardLinks = async (boardId, categoryId = null)",
  "getVisibleWarehouseBoardItemRows(boardId, categoryId)",
  "getBoardItemProjections(boardId)",
  'effectiveCategoryId === "__uncategorized__"',
  "[...warehouseItems, ...projectedItems].forEach((item) =>",
  "groups.forEach((group) => boardCardIds.push(`group_${group.id}`));",
  "WHERE link_origin = 'whiteboard'",
  "AND source_id IN (${placeholders})",
  "AND target_id IN (${placeholders})",
].forEach((snippet) =>
  requireInSource(
    boardThoughtsSource,
    snippet,
    `boardThoughts missing group link board membership snippet: ${snippet}`,
  ),
);

requireInSource(
  whiteboardDataSource,
  "getBoardLinks(board.id, categoryId)",
  "useWhiteboardData must pass current categoryId so warehouse entity-to-entity links read back",
);

[
  "dataKeyRef",
  "isCurrentLoad",
  "applyIfCurrent",
  "数据加载必须带当前 board/type/category 过期保护",
].forEach((snippet) =>
  requireInSource(
    whiteboardDataSource,
    snippet,
    `useWhiteboardData must prevent stale async loaders from overwriting a newly opened board: ${snippet}`,
  ),
);

[
  "DELETE FROM links WHERE link_origin = 'whiteboard' AND (source_id = ? OR target_id = ?)",
].forEach((snippet) =>
  requireInSource(
    boardGroupsSource,
    snippet,
    `boardGroups missing group link cleanup snippet: ${snippet}`,
  ),
);

[
  ["src/features/Thought/hooks/useWhiteboardData.ts", readSource("src/features/Thought/hooks/useWhiteboardData.ts")],
  ["src/shared/database/planningProjectionRead.ts", readSource("src/shared/database/planningProjectionRead.ts")],
  ["src/shared/database/board/boardTypes.ts", readSource("src/shared/database/board/boardTypes.ts")],
  ["src/features/Thought/hooks/whiteboard.types.ts", readSource("src/features/Thought/hooks/whiteboard.types.ts")],
].forEach(([name, source]) =>
  ["getPlanningBoardGroups", "goal_color_type", "goal_id"].forEach((snippet) =>
    requireNotInSource(
      source,
      snippet,
      `${name} must not carry special stage-group color data: ${snippet}`,
    ),
  ),
);

[
  "WHERE link_origin IN ('whiteboard', 'auto_goal_project')",
  "AND source_id IN (${placeholders})",
  "AND target_id IN (${placeholders})",
].forEach((snippet) =>
  requireInSource(
    planningProjectionLinksSource,
    snippet,
    `planningProjectionLinks missing panorama link snippet: ${snippet}`,
  ),
);
[
  "SELECT id FROM board_groups WHERE board_id = ?",
  "groups.map((group) => `group_${group.id}`)",
].forEach((snippet) =>
  requireNotInSource(
    planningProjectionLinksSource,
    snippet,
    `planningProjectionLinks must not include panorama group nodes: ${snippet}`,
  ),
);

[
  "CREATE TABLE IF NOT EXISTS board_thought_items",
  "PRIMARY KEY (board_id, thought_id)",
  "UNIQUE(source_id, source_type, target_id, target_type, link_origin)",
].forEach((snippet) =>
  requireInSource(
    databaseDdlSource,
    snippet,
    `databaseDdl missing whiteboard thought projection table snippet: ${snippet}`,
  ),
);

[
  "board_item_origin",
  "importCardToBoard",
  "INSERT INTO board_thought_items",
  "removeThoughtFromBoard",
  "DELETE FROM board_thought_items WHERE board_id = ? AND thought_id = ?",
].forEach((snippet) =>
  requireInSource(
    boardThoughtsSource,
    snippet,
    `boardThoughts missing thought projection lifecycle snippet: ${snippet}`,
  ),
);

[
  "buildWhiteboardViewportPositions",
  "getWhiteboardBounds",
  "getWhiteboardViewportAnchor",
].forEach((snippet) => {
  requireInSource(
    locateButtonSource,
    snippet,
    `WhiteboardLocateButton missing shared geometry snippet: ${snippet}`,
  );
  requireInSource(
    lifecycleSource,
    snippet,
    `useWhiteboardLifecycle missing shared geometry snippet: ${snippet}`,
  );
});

[
  "handleScrollBeginDrag",
  "onScrollBeginDrag={handleScrollBeginDrag}",
].forEach((snippet) =>
  requireInSource(
    canvasSource,
    snippet,
    `WhiteboardCanvas missing iOS scroll interruption guard snippet: ${snippet}`,
  ),
);

[
  "cancelPendingProgrammaticScroll",
  "userInterruptedJumpRef",
  "jumpTokenRef",
  "handleScrollBeginDrag",
].forEach((snippet) =>
  requireInSource(
    canvasGestureIosSource,
    snippet,
    `useCanvasGesture.ios missing initial jump cancellation snippet: ${snippet}`,
  ),
);

requireNotInSource(
  lifecycleSource.slice(lifecycleSource.indexOf("// ═══ Focus re-entry ═══")),
  "jumpTo?.(x, y)",
  "useWhiteboardLifecycle focus refresh must not recenter the viewport",
);

[
  "lifecycleRunSeqRef",
  "activeBoardKeyRef",
  "currentBoardIdentity",
  "prevBoardIdentity",
  "const isCurrentRun = ()",
  "activeBoardKeyRef.current !== focusBoardKey",
].forEach((snippet) =>
  requireInSource(
    lifecycleSource,
    snippet,
    `useWhiteboardLifecycle must guard stale init/focus refreshes: ${snippet}`,
  ),
);

[
  "## 统一目标",
  "## 视觉合同",
  "## 交互合同",
  "## 真机验收清单",
  "## 工程门",
  "分组框统一使用普通中性灰虚线框",
  "同名空分组",
  "focus 刷新只更新数据",
  "`openWhiteboard(navigation, options)`",
  "显式写入最终 `boardType`",
  "普通想法堆白板固定为 `thought`",
  '`navigation.push("Whiteboard", params)`',
  "不能靠 `navigate` 复用旧实例",
  "`merge: false`",
  "`useBoardType()` 必须按最新 route params 同步",
  "`useWhiteboardLifecycle` 初始化和 focus reload 必须有当前 board/type/category 过期保护",
  "`useWhiteboardData` 的异步 loaders 在 setState 前也必须确认当前 data key",
  "规划白板是普通白板交互层 + Plans / Stages 当前投影",
  "不得删除规划卡片或手动创建普通分组",
  "实体 `category_id` 与规划 `stage_id` 只是数据语义",
  "仓库白板的实体和实体之间也必须能连接",
  "`getBoardLinks(boardId, categoryId)` 必须按当前分类/未分类画布实际可见实体集合过滤",
  "创建时必须写入 `WHITEBOARD_IMAGE_CARD_STATUS`",
  "渲染时通过 `isWhiteboardImageOnlyCard` 强制显示照片本身",
  "禁止把图片卡标记写进用户语义字段 `tag_label`",
  "左/右圆形控件统一 `40 × 40`、图标 `22`",
  "右侧入口禁止再套灰色内底或灰色实心圆",
  "确认、分组、删除必须统一为 `40 × 40` 透明圆形命中面",
  "导入卡片弹窗输入搜索词后必须调用 @ 提及同源的 `searchMentionCandidates(query)`",
  "键盘弹起时结果列表必须保留稳定可见高度",
  "空搜索不展示默认列表、不加载默认想法、不显示 Tab / 类型筛选横条",
  "搜索框不显示 placeholder 文案",
  "`ImportCardModal` 禁止再监听 `Keyboard.addListener`",
  "导入必须落到当前白板实际会读取的投影",
  "item 走 `board_item_items`",
  "编辑模式批量删除选中卡片时必须逐个 `await` 删除",
  "禁止 `Promise.all` 并发删除",
  "点阵和画布宿主不能被 `canvasReady`",
  "`canvasReady` 只允许表达初始化定位是否完成",
  "`WhiteboardScreen` 禁止再把 `canvasReady` 作为 prop",
].forEach((snippet) =>
  requireInSource(
    contractDocSource,
    snippet,
    `whiteboard_dual_platform_contract.md missing section: ${snippet}`,
  ),
);

[
  "Stage 不进入分组框视觉层",
  "panorama 不生成 Stage 分组框",
  "历史 `board_groups` 只允许作为清理对象",
  "同名空分组",
  "panorama 是普通白板 + 当前规划投影",
  "不提供白板内隐藏/删除活跃规划节点入口",
  "手势阈值统一来源",
  "空白长按径向菜单必须是同一组六槽入口",
  "`thought` / `warehouse` / `panorama` 的空白区长按都必须复用同一组",
  "分组框交互四分区",
  "照片是白板一等内容",
  "必须写入 `WHITEBOARD_IMAGE_CARD_STATUS` 内部状态标记",
  "`isWhiteboardImageOnlyCard` 强制渲染照片本身",
  "禁止退化成显示“无题/日期”的普通想法模板",
  "禁止把图片卡标记写进用户语义字段 `tag_label`",
  "导入卡片搜索复用 @ 搜索",
  "`ImportCardModal` 输入搜索词后必须调用 `searchMentionCandidates(query)`",
  "结果列表必须在键盘弹起时保留稳定可见高度",
  "空搜索不展示默认列表、不加载默认想法、不显示 Tab / 类型筛选横条",
  "搜索框不显示 placeholder 文案",
  "`ImportCardModal` 禁止再监听 `Keyboard.addListener`",
  "导入必须落到当前白板投影",
  "导入 item 走 `board_item_items`",
  "多选删除禁止并发事务",
  "必须按选中列表逐个 `await` 删除",
  "必须先把成员卡片最终坐标提交到本地 state 并清掉 preview",
  "实体 `category_id` 和规划 `stage_id` 只是数据语义",
  "卡片拖出框后再次拖分组框必须不再跟随",
  "白板打开入口统一走 helper",
  "openWhiteboard(navigation, options)",
  "普通堆白板固定传 `thought`",
  "新的 route 实例",
  "二次打开必须重读路由类型",
  "生命周期刷新必须有过期保护",
  "`useWhiteboardData` 的异步 loaders 也必须在 setState 前确认当前 data key",
  "未分类白板也必须允许 `entity_ → entity_` 连线读回",
  "标题胶囊点击只负责重命名",
  "`legacy_goal` 只作为旧目标白板的兼容重定向",
  "不得新增活跃 `goal` 白板逻辑",
  "右上编辑态工具视觉统一",
  "同想法详情顶部按钮一致的圆形 `GlassAddButton`",
  "按钮内部禁止灰色底",
  "顶部三控件统一",
  "删除不常驻红色裸图标",
  "点阵不能被 canvasReady 阻断",
  "`canvasReady` 只表示初始化定位是否完成",
  "禁止再把 `canvasReady` 作为 prop",
].forEach((snippet) =>
  requireInSource(
    whiteboardSkillSource,
    snippet,
    `eng-whiteboard skill missing stage group contract: ${snippet}`,
  ),
);

requireNotInSource(
  whiteboardSkillSource,
  "实体/规划投影同理",
  "eng-whiteboard skill must not imply planning panorama can delete only a projection row",
);

[
  "规划全景投影",
  "普通白板交互层 + Plans / Stages 当前投影",
  "panorama 编辑工具",
  "不显示创建普通分组或删除规划卡片入口",
  "iOS 使用原生 `ScrollView` 缩放",
  "编辑工具 - 创建分组",
  "批量删除选中的卡片",
  "连线通过连线中点删除",
  "长按空白处 → 六槽径向菜单",
  "`boardType='thought'` / `boardType='warehouse'` / `boardType='panorama'` 必须都弹出同一组六槽径向菜单",
  "白板内新建照片",
  "`WHITEBOARD_IMAGE_CARD_STATUS` 内部状态标记",
  "画布上必须直接显示照片本身",
  "禁止把图片卡标记写进用户语义字段 `tag_label`",
  "仓库白板的实体与实体也必须能连接",
  "点击标题胶囊",
  "静止长按标题胶囊或框体空白到阈值后拖拽",
  "实体 `category_id` 与规划 `stage_id` 不能作为跟随依据",
  "拖拽右下角缩放手柄",
  "编辑模式短按分组框体",
].forEach((snippet) =>
  requireInSource(
    whiteboardInteractionMapSource,
    snippet,
    `eng-whiteboard interaction-map missing panorama full-projection rule: ${snippet}`,
  ),
);

requireNotInSource(
  whiteboardInteractionMapSource,
  "| 长按标题栏 | 普通分组弹出标题编辑/删除菜单",
  "eng-whiteboard interaction-map must not describe group title editing as long-press; long-press starts dragging",
);

[
  "点击标题栏空白处",
  "静止长按标题栏到阈值后拖拽",
].forEach((snippet) =>
  requireNotInSource(
    whiteboardInteractionMapSource,
    snippet,
    `eng-whiteboard interaction-map must use title capsule wording: ${snippet}`,
  ),
);

[
  "中性灰虚线框",
  "不显示“长按拖动”等说明文字",
  "规划白板不渲染 Stage 分组框",
  "无效 `stage_id`",
  "HeaderActionButton 40×40",
  "删除不在头部常驻红色裸图标",
].forEach((snippet) =>
  requireInSource(
    whiteboardUiTreeSource,
    snippet,
    `eng-whiteboard ui-tree missing stage group contract: ${snippet}`,
  ),
);

requireInSource(
  docsReadmeSource,
  "[whiteboard_dual_platform_contract.md](./contracts/whiteboard_dual_platform_contract.md)",
  "docs/README missing whiteboard dual-platform contract entry",
);

if (failures.length > 0) {
  console.error("Whiteboard contract failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Whiteboard contract OK: header edit entry, blank add menu, card chrome, geometry helpers, and dual-platform docs converge through one whiteboard contract.",
);
