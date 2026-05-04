const childProcess = require("child_process");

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

const requireRegexAbsent = (source, regex, label) => {
  if (regex.test(source)) {
    failures.push(label);
  }
};

const packageSource = readSource("package.json");
const easSource = readSource("eas.json");
const modalContractsSource = readSource("src/shared/platform/modalContracts.js");
const profileScreenSource = readSource("src/features/Profile/screens/ProfileScreen.js");
const thoughtRoutesSource = readSource("src/features/Thought/routes.js");
const diaryEditorSource = readSource("src/features/Schedule/screens/DiaryEditorScreen.js");
const dayRecordSource = readSource("src/features/Schedule/components/DayRecordCard.js");
const momentBubbleSource = readSource("src/features/Schedule/components/MomentBubble.js");
const bioDetailScreenSource = readSource("src/features/Thought/screens/BioDetailScreen.js");
const bioDetailBodySource = readSource(
  "src/features/Thought/components/bio-detail/BioDetailBody.js",
);
const searchOverlaySource = readSource("src/shared/components/ui/SearchOverlay.js");
const androidHealthSource = readSource("docs/platform/android_health_standard.md");
const androidMatrixSource = readSource("docs/platform/android_feature_matrix.md");
const dualPlatformReadinessSource = readSource("docs/platform/dual_platform_readiness_2026-04-20.md");
const docsReadmeSource = readSource("docs/README.md");

const runRg = (pattern, target = "src") => {
  try {
    return childProcess.execFileSync("rg", ["-n", pattern, target], {
      encoding: "utf8",
    }).trim();
  } catch (error) {
    if (error.status === 1) {
      return "";
    }
    throw error;
  }
};

[
  '"audit:platform-capabilities": "node scripts/check_platform_capability_contract.js"',
  '"audit:android-surface": "node scripts/check_android_surface_contract.js"',
  "npx expo export --platform android",
  '"doctor:android-local": "node scripts/check_android_local_build_env.js"',
  '"build:android:local-debug": "node scripts/build_android_local_debug.js"',
  '"build:android:preview": "npx eas-cli build --platform android --profile preview"',
  '"build:android:production": "npx eas-cli build --platform android --profile production"',
].forEach((snippet) =>
  requireInSource(
    packageSource,
    snippet,
    `package.json Android health gate missing snippet: ${snippet}`,
  ),
);

[
  '"android": {',
  '"buildType": "apk"',
  '"buildType": "app-bundle"',
].forEach((snippet) =>
  requireInSource(
    easSource,
    snippet,
    `eas.json dual-platform build contract missing snippet: ${snippet}`,
  ),
);

[
  'presentation: "modal"',
  'animation: "slide_from_bottom"',
].forEach((snippet) =>
  requireInSource(
    modalContractsSource,
    snippet,
    `modalContracts missing snippet: ${snippet}`,
  ),
);

requireInSource(
  profileScreenSource,
  "{showAppleSyncSection && (",
  "ProfileScreen should gate Apple sync section behind showAppleSyncSection",
);

requireInSource(
  thoughtRoutesSource,
  "createCrossPlatformStackModalOptions",
  "Thought routes should use shared cross-platform modal contract",
);

[
  "KeyboardMarkdownAccessory",
  "supportsKeyboardAccessory",
  "<KeyboardMarkdownAccessory",
].forEach((snippet) =>
  requireInSource(
    diaryEditorSource,
    snippet,
    `DiaryEditorScreen Android toolbar contract missing snippet: ${snippet}`,
  ),
);

[
  "KeyboardMarkdownAccessory",
  "<KeyboardMarkdownAccessory",
].forEach((snippet) =>
  requireInSource(
    dayRecordSource,
    snippet,
    `DayRecordCard Android toolbar contract missing snippet: ${snippet}`,
  ),
);

[
  "KeyboardMarkdownAccessory",
  "<KeyboardMarkdownAccessory",
].forEach((snippet) =>
  requireInSource(
    bioDetailBodySource,
    snippet,
    `BioDetailBody Android toolbar contract missing snippet: ${snippet}`,
  ),
);

[
  "screenKeyboardAvoidBehavior",
  "behavior={screenKeyboardAvoidBehavior}",
].forEach((snippet) =>
  requireInSource(
    bioDetailScreenSource,
    snippet,
    `BioDetailScreen Android host contract missing snippet: ${snippet}`,
  ),
);

[
  "screenKeyboardAvoidBehavior",
  "behavior={screenKeyboardAvoidBehavior}",
].forEach((snippet) =>
  requireInSource(
    dayRecordSource,
    snippet,
    `DayRecordCard Android host contract missing snippet: ${snippet}`,
  ),
);

[
  "modalKeyboardAvoidBehavior",
  "behavior={modalKeyboardAvoidBehavior}",
].forEach((snippet) =>
  requireInSource(
    momentBubbleSource,
    snippet,
    `MomentBubble Android host contract missing snippet: ${snippet}`,
  ),
);

[
  "searchOverlaySearchBarPaddingTop",
  "const searchBarTopPadding = insets.top + searchOverlaySearchBarPaddingTop;",
  "paddingTop: searchBarTopPadding,",
].forEach((snippet) =>
  requireInSource(
    searchOverlaySource,
    snippet,
    `SearchOverlay Android host contract missing snippet: ${snippet}`,
  ),
);

requireRegexAbsent(
  diaryEditorSource,
  /<InputAccessoryView|import\s+MarkdownToolbar\s+from/,
  "DiaryEditorScreen should not own raw toolbar branch anymore",
);

requireRegexAbsent(
  dayRecordSource,
  /<InputAccessoryView|import\s+MarkdownToolbar\s+from/,
  "DayRecordCard should not own raw toolbar branch anymore",
);

requireRegexAbsent(
  bioDetailBodySource,
  /import\s+MarkdownToolbar\s+from/,
  "BioDetailBody should use shared keyboard accessory instead of raw MarkdownToolbar",
);

requireRegexAbsent(
  bioDetailScreenSource,
  /Platform\.OS/,
  "BioDetailScreen should not own raw platform branch after host convergence",
);

requireRegexAbsent(
  dayRecordSource,
  /Platform\.OS/,
  "DayRecordCard should not own raw platform branch after host convergence",
);

requireRegexAbsent(
  momentBubbleSource,
  /Platform\.OS/,
  "MomentBubble should not own raw platform branch after host convergence",
);

requireRegexAbsent(
  searchOverlaySource,
  /Platform\.OS/,
  "SearchOverlay should not own raw platform branch after host convergence",
);

[
  "L1 — 健康可用",
  "L2 — 体验对齐",
  "L3 — 功能全对齐",
  "Apple 同步设置",
  "Markdown 编辑器具备双端统一工具栏合同",
].forEach((snippet) =>
  requireInSource(
    androidHealthSource,
    snippet,
    `android_health_standard missing snippet: ${snippet}`,
  ),
);

[
  "Apple 同步设置入口 | 隐藏",
  "Diary 全屏编辑 | 可用",
  "DayRecord 日记编辑 | 可用",
  "BioDetail Markdown 工具栏 | 可用",
].forEach((snippet) =>
  requireInSource(
    androidMatrixSource,
    snippet,
    `android_feature_matrix missing snippet: ${snippet}`,
  ),
);

[
  "[android_health_standard.md](./platform/android_health_standard.md)",
  "[android_feature_matrix.md](./platform/android_feature_matrix.md)",
  "[dual_platform_readiness_2026-04-20.md](./platform/dual_platform_readiness_2026-04-20.md)",
].forEach((snippet) =>
  requireInSource(
    docsReadmeSource,
    snippet,
    `docs/README missing Android doc index: ${snippet}`,
  ),
);

[
  "仓库级门禁",
  "分发 / 安装闭环",
  "设备级验收",
  "Android EAS build profile 已齐",
].forEach((snippet) =>
  requireInSource(
    dualPlatformReadinessSource,
    snippet,
    `dual_platform_readiness missing snippet: ${snippet}`,
  ),
);

const bannedModalApiMatches = runRg(
  "presentationStyle=|presentation:\\s*['\\\"]formSheet['\\\"]|sheetAllowedDetents|sheetGrabberVisible|sheetCornerRadius|sheetExpandsWhenScrolledToEdge|sheetLargestUndimmedDetentIndex",
);

if (bannedModalApiMatches) {
  failures.push(
    `Source still contains iOS-only modal APIs that should be removed:\\n${bannedModalApiMatches}`,
  );
}

if (failures.length > 0) {
  console.error("Android surface contract failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Android surface contract OK: platform-only entrypoints are gated, modal APIs stay inside the cross-platform subset, and core editor surfaces share the dual-platform toolbar contract.",
);
