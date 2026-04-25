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

const packageSource = readSource("package.json");
const headerSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardHeader.js",
);
const screenSource = readSource("src/features/Thought/screens/WhiteboardScreen.js");
const canvasSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardCanvas.js",
);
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
const thoughtCardSource = readSource("src/engines/whiteboard/cards/WhiteboardCard.js");
const entityCardSource = readSource(
  "src/engines/whiteboard/cards/EntityWhiteboardCard.js",
);
const planCardSource = readSource("src/engines/whiteboard/cards/PlanWhiteboardCard.js");
const geometrySource = readSource("src/engines/whiteboard/whiteboardGeometry.js");
const subComponentsSource = readSource("src/engines/whiteboard/WhiteboardSubComponents.js");
const linksSource = readSource("src/engines/whiteboard/hooks/useWhiteboardLinks.js");
const dragHandlersSource = readSource(
  "src/features/Thought/hooks/useWhiteboardDragHandlers.ts",
);
const boardThoughtsSource = readSource("src/shared/database/board/boardThoughts.js");
const databaseDdlSource = readSource("src/shared/database/schema/databaseDdl.js");
const locateButtonSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardLocateButton.js",
);
const lifecycleSource = readSource(
  "src/features/Thought/hooks/useWhiteboardLifecycle.ts",
);
const contractDocSource = readSource("docs/whiteboard_dual_platform_contract.md");
const docsReadmeSource = readSource("docs/README.md");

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
  "onToggle={onToggleEditMode}",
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
].forEach((snippet) =>
  requireNotInSource(
    headerSource,
    snippet,
    `WhiteboardHeader must not route the edit button to add actions: ${snippet}`,
  ),
);

[
  "useWhiteboardRadialMenu({",
  "openRadialMenuAt",
  "handleRadialSelect",
].forEach((snippet) =>
  requireInSource(
    screenSource,
    snippet,
    `WhiteboardScreen missing unified whiteboard action hook snippet: ${snippet}`,
  ),
);

[
  'label: "编辑"',
  'key: "edit"',
  "onToggleEditMode",
].forEach((snippet) =>
  requireNotInSource(
    readSource("src/engines/whiteboard/hooks/useWhiteboardRadialMenu.js"),
    snippet,
    `Whiteboard blank long-press menu must stay add-only: ${snippet}`,
  ),
);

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
  "backgroundPanHandlers",
  "onBlankLongPressRef",
].forEach((snippet) =>
  requireInSource(
    canvasGestureIosSource,
    snippet,
    `useCanvasGesture.ios missing native iOS viewport snippet: ${snippet}`,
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
  "export function getWhiteboardCardWidth(cardId)",
  "export function getWhiteboardCardHeight(cardId, cardHeightMap)",
  "export function getWhiteboardCardFrame(cardId, cardPosMap, cardHeightMap)",
  "export function findWhiteboardCardAtPoint({",
  "export function buildWhiteboardViewportPositions(cardPosMap, cardHeightMap)",
  "export function getWhiteboardBounds(positions, groups = [])",
  "export function getWhiteboardViewportAnchor(bounds, mode = \"edge\")",
].forEach((snippet) =>
  requireInSource(
    geometrySource,
    snippet,
    `whiteboardGeometry missing shared geometry snippet: ${snippet}`,
  ),
);

[
  "const GRID_TILE_SIZE = 600;",
  "const GRID_TILES = Array.from(",
  "GRID_TILES.map((tile) => (",
].forEach((snippet) =>
  requireInSource(
    subComponentsSource,
    snippet,
    `WhiteboardSubComponents missing tiled grid snippet: ${snippet}`,
  ),
);

[
  "getWhiteboardCardHeight",
  "getWhiteboardCardWidth",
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
  "removeThoughtFromBoard(board?.id, cardId)",
  "updateThoughtBoardProjection(board?.id",
].forEach((snippet) =>
  requireInSource(
    dragHandlersSource,
    snippet,
    `useWhiteboardDragHandlers missing shared geometry snippet: ${snippet}`,
  ),
);

[
  "CREATE TABLE IF NOT EXISTS board_thought_items",
  "PRIMARY KEY (board_id, thought_id)",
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
  "## 统一目标",
  "## 视觉合同",
  "## 交互合同",
  "## 真机验收清单",
  "## 工程门",
].forEach((snippet) =>
  requireInSource(
    contractDocSource,
    snippet,
    `whiteboard_dual_platform_contract.md missing section: ${snippet}`,
  ),
);

requireInSource(
  docsReadmeSource,
  "[whiteboard_dual_platform_contract.md](./whiteboard_dual_platform_contract.md)",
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
