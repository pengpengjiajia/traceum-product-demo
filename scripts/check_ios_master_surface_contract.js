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
const docsReadmeSource = readSource("docs/README.md");
const repoTruthSource = readSource("docs/repo_truth_map.md");
const iosPlanSource = readSource("docs/release/ios_release_master_plan.md");
const iosGateSource = readSource("docs/release/ios_release_gate_checklist.md");
const iosMasterSurfaceSource = readSource("docs/release/ios_master_surface_contract.md");
const platformSkillSource = readSource(".agents/skills/sys-platform-layering/SKILL.md");
const devSkillSource = readSource(".agents/skills/sys-dev-principles/SKILL.md");
const overviewSkillSource = readSource(".agents/skills/sys-overview/SKILL.md");

const homeScreenSource = readSource("src/features/Warehouse/screens/HomeScreen.js");
const warehouseHeaderSource = readSource("src/features/Warehouse/components/WarehouseHeader.js");
const thoughtsScreenSource = readSource("src/features/Thought/screens/ThoughtsScreen.js");
const thoughtsHeaderSource = readSource(
  "src/features/Thought/components/ThoughtsNavigationHeader.js",
);
const scheduleScreenSource = readSource("src/features/Schedule/screens/ScheduleScreen.js");
const daseinViewSource = readSource("src/features/Schedule/components/DaseinView.js");
const whiteboardScreenSource = readSource("src/features/Thought/screens/WhiteboardScreen.js");
const whiteboardHeaderSource = readSource(
  "src/features/Thought/components/whiteboard/WhiteboardHeader.js",
);
const diaryEditorSource = readSource("src/features/Schedule/screens/DiaryEditorScreen.js");
const dayRecordSource = readSource("src/features/Schedule/components/DayRecordCard.js");
const bioDetailBodySource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBody.js",
);
const pageSheetHeaderSource = readSource("src/shared/components/ui/PageSheetHeader.js");
const actionDetailContentSource = readSource(
  "src/features/Schedule/components/action-detail/ActionDetailContent.js",
);
const actionDetailStylesSource = readSource(
  "src/features/Schedule/components/ActionDetailModal.styles.js",
);

requireInSource(
  packageSource,
  '"audit:ios-master-surface": "node scripts/check_ios_master_surface_contract.js"',
  "package.json missing iOS master surface audit script",
);

requireInSource(
  packageSource,
  '"health:ios-release":',
  "package.json missing health:ios-release command",
);

[
  "npm run audit:ios-master-surface",
  "npm run audit:ios-release",
  "npm run audit:whiteboard-contract",
  "npm run audit:platform-isolation",
  "npm run audit:platform-branch-budget",
  "npm run audit:device-checklist",
  "npx expo export --platform ios",
].forEach((snippet) =>
  requireInSource(
    packageSource,
    snippet,
    `health:ios-release missing required gate snippet: ${snippet}`,
  ),
);

[
  "[ios_master_surface_contract.md](./release/ios_master_surface_contract.md)",
  "`npm run health:ios-release`",
].forEach((snippet) =>
  requireInSource(
    docsReadmeSource,
    snippet,
    `docs/README missing iOS mother-surface snippet: ${snippet}`,
  ),
);

requireInSource(
  repoTruthSource,
  "ios_master_surface_contract.md",
  "repo_truth_map missing iOS mother-surface truth source",
);

[
  "[ios_master_surface_contract.md](./ios_master_surface_contract.md)",
  "Phase I1 — iOS 母版统一",
].forEach((snippet) =>
  requireInSource(
    iosPlanSource,
    snippet,
    `ios_release_master_plan missing mother-surface snippet: ${snippet}`,
  ),
);

[
  "[ios_master_surface_contract.md](./ios_master_surface_contract.md)",
  "npm run health:ios-release",
].forEach((snippet) =>
  requireInSource(
    iosGateSource,
    snippet,
    `ios_release_gate_checklist missing mother-surface gate snippet: ${snippet}`,
  ),
);

[
  "Warehouse 首页",
  "WhiteboardScreen",
  "ToolbarIconButton",
  "GlassAddButton",
  "KeyboardMarkdownAccessory",
  "PageSheetHeader",
  "audit:ios-master-surface",
].forEach((snippet) =>
  requireInSource(
    iosMasterSurfaceSource,
    snippet,
    `ios_master_surface_contract missing core snippet: ${snippet}`,
  ),
);

[
  "docs/release/ios_master_surface_contract.md",
  "iOS 是产品母版",
].forEach((snippet) =>
  requireInSource(
    platformSkillSource,
    snippet,
    `sys-platform-layering missing mother-surface routing snippet: ${snippet}`,
  ),
);

[
  "ios_master_surface_contract.md",
  "iOS 母版合同优先",
].forEach((snippet) =>
  requireInSource(
    devSkillSource,
    snippet,
    `sys-dev-principles missing mother-surface snippet: ${snippet}`,
  ),
);

[
  "iOS-first 发布窗口",
  "ios_master_surface_contract.md",
].forEach((snippet) =>
  requireInSource(
    overviewSkillSource,
    snippet,
    `sys-overview missing iOS-first surface routing snippet: ${snippet}`,
  ),
);

[
  {
    source: homeScreenSource,
    required: [
      'import GlassIconButton from "@shared/components/ui/GlassAddButton";',
      "WarehouseHomeHeader",
      "<GlassIconButton",
    ],
    forbidden: ["Platform.OS", "Platform.select", ".ios", ".android"],
    label: "Warehouse HomeScreen",
  },
  {
    source: thoughtsScreenSource,
    required: [
      'import GlassIconButton from "@shared/components/ui/GlassAddButton";',
      "ThoughtsScreenContent",
      "<GlassIconButton",
    ],
    forbidden: ["Platform.OS", "Platform.select", ".ios", ".android"],
    label: "ThoughtsScreen",
  },
  {
    source: scheduleScreenSource,
    required: ["ScheduleView", "ScheduleModals"],
    forbidden: ["Platform.OS", "Platform.select", ".ios", ".android"],
    label: "ScheduleScreen",
  },
  {
    source: daseinViewSource,
    required: ["DaseinViewContent", "FocusTimer", "GraphOverlay", "SettingsOverlay"],
    forbidden: ["Platform.OS", "Platform.select", ".ios", ".android"],
    label: "DaseinView",
  },
  {
    source: whiteboardScreenSource,
    required: [
      'import useCanvasGesture from "@engines/whiteboard/hooks/useCanvasGesture";',
      "WhiteboardHeader",
      "WhiteboardLocateButton",
      "onToggleEditMode={toggleEditMode}",
      "openRadialMenuAt",
    ],
    forbidden: [
      "Platform.OS",
      "Platform.select",
      ".ios",
      ".android",
      "showActionSheetWithOptions",
    ],
    label: "WhiteboardScreen",
  },
].forEach(({ source, required, forbidden, label }) => {
  required.forEach((snippet) =>
    requireInSource(source, snippet, `${label} missing snippet: ${snippet}`),
  );
  forbidden.forEach((snippet) =>
    requireNotInSource(source, snippet, `${label} should not contain ${snippet}`),
  );
});

[
  {
    source: warehouseHeaderSource,
    required: ['import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";'],
    forbidden: ["GlassAddButton", "FloatingGlassPill", "Platform.OS"],
    label: "WarehouseHeader",
  },
  {
    source: thoughtsHeaderSource,
    required: ["WarehouseHeader", "ToolbarIconButton"],
    forbidden: ["GlassAddButton", "FloatingGlassPill", "Platform.OS"],
    label: "ThoughtsNavigationHeader",
  },
  {
    source: whiteboardHeaderSource,
    required: ["GlassAddButton", "FloatingGlassPill", "HEADER_CONTROL_SIZE = 40"],
    forbidden: ["ToolbarIconButton", "Platform.OS"],
    label: "WhiteboardHeader",
  },
].forEach(({ source, required, forbidden, label }) => {
  required.forEach((snippet) =>
    requireInSource(source, snippet, `${label} missing shared-shell snippet: ${snippet}`),
  );
  forbidden.forEach((snippet) =>
    requireNotInSource(source, snippet, `${label} should not contain ${snippet}`),
  );
});

[
  {
    source: diaryEditorSource,
    label: "DiaryEditorScreen",
  },
  {
    source: dayRecordSource,
    label: "DayRecordCard",
  },
  {
    source: bioDetailBodySource,
    label: "BioDetailBody",
  },
].forEach(({ source, label }) => {
  requireInSource(
    source,
    "KeyboardMarkdownAccessory",
    `${label} should use KeyboardMarkdownAccessory as the shared editor accessory host`,
  );
  requireNotInSource(
    source,
    "InputAccessoryView",
    `${label} should not own raw InputAccessoryView after mother-surface convergence`,
  );
});

[
  "useSafeAreaInsets",
  "paddingTop: Math.max(insets.top, 0) + 4",
  "paddingBottom: 6",
  "minHeight: 48",
].forEach((snippet) =>
  requireInSource(
    pageSheetHeaderSource,
    snippet,
    `PageSheetHeader missing compact safe-area header snippet: ${snippet}`,
  ),
);

requireInSource(
  actionDetailContentSource,
  "marginTop: 0",
  "ActionDetailContent first card must not add extra top spacer",
);
requireInSource(
  actionDetailStylesSource,
  "cardScrollContent: {",
  "ActionDetailModal must keep the measured white card as the scroll host",
);
requireInSource(
  actionDetailStylesSource,
  "paddingTop: SCHEDULE_DETAIL_CARD_SPACING.contentTop",
  "ActionDetailModal scroll content must use the shared detail-card top spacing token",
);

if (failures.length > 0) {
  console.error("iOS master surface contract FAILED:");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(
  "iOS master surface contract OK: mother screens stay shared, top-level shells are converged, and iOS-first release gates are wired into docs, skills, and package scripts.",
);
