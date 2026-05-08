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

const platformCapabilitiesSource = readSource("src/shared/platform/platformCapabilities.js");
const keyboardAccessorySource = readSource(
  "src/shared/components/ui/KeyboardMarkdownAccessory.js",
);
const keyboardAccessorySharedSource = readSource(
  "src/shared/components/ui/KeyboardMarkdownAccessory.shared.js",
);
const keyboardAccessoryIosSource = readSource(
  "src/shared/components/ui/KeyboardMarkdownAccessory.ios.js",
);
const keyboardAccessoryAndroidSource = readSource(
  "src/shared/components/ui/KeyboardMarkdownAccessory.android.js",
);
const appleSyncSource = readSource("src/shared/services/appleSync.js");
const layoutAnimationSource = readSource("src/shared/platform/layoutAnimation.js");
const profileSettingsSource = readSource("src/features/Profile/hooks/useProfileSettings.js");
const actionDetailSource = readSource("src/features/Schedule/hooks/useActionDetail.ts");
const searchOverlaySource = readSource("src/shared/components/ui/SearchOverlay.js");
const bioDetailScreenSource = readSource("src/features/Thought/screens/BioDetailScreen.js");
const bioDetailMarkdownStylesSource = readSource(
  "src/features/Thought/screens/BioDetailScreen.markdownStyles.js",
);
const dayRecordCardSource = readSource("src/features/Schedule/components/DayRecordCard.js");
const momentBubbleSource = readSource("src/features/Schedule/components/MomentBubble.js");
const daseinViewContentSource = readSource("src/features/Schedule/components/DaseinViewContent.js");
const overlayGestureSource = readSource("src/features/Schedule/hooks/useOverlayGesture.js");
const schedulePlanPeriodSectionSource = readSource(
  "src/features/Schedule/components/SchedulePlanPeriodSection.js",
);
const planPanoramaScreenSource = readSource("src/features/Schedule/screens/PlanPanoramaScreen.js");
const draggablePillRowSource = readSource("src/features/Warehouse/components/DraggablePillRow.js");
const addItemScreenSource = readSource("src/features/Warehouse/screens/AddItemScreen.js");

[
  "export const supportsKeyboardAccessory = isIOS;",
  'export const screenKeyboardAvoidBehavior = isIOS ? "padding" : "height";',
  'export const modalKeyboardAvoidBehavior = isIOS ? "padding" : undefined;',
  "export const searchOverlaySearchBarPaddingTop = isAndroid ? 12 : 8;",
  "export const supportsScrollBounce = isIOS;",
  "export const prefersScrollViewDrivenOverlayPull = isIOS;",
  'export const platformMonospaceFontFamily = isIOS ? "Menlo" : "monospace";',
  "export const supportsOverlayTextPreview = isIOS;",
  "export const supportsAppleCalendarSync = isIOS;",
  "export const supportsAppleReminderSync = isIOS;",
  "export const canRenderAppleSyncSettings =",
  "export function getPlatformCapabilitySnapshot()",
].forEach((snippet) =>
  requireInSource(
    platformCapabilitiesSource,
    snippet,
    `platformCapabilities missing snippet: ${snippet}`,
  ),
);

[
  'import KeyboardMarkdownAccessoryBase from "./KeyboardMarkdownAccessory.shared";',
].forEach((snippet) =>
  requireInSource(
    keyboardAccessorySource,
    snippet,
    `KeyboardMarkdownAccessory missing snippet: ${snippet}`,
  ),
);

[
  'import MarkdownToolbar from "@engines/thought-template/MarkdownToolbar";',
  "renderAccessory = null",
  "if (!keyboardVisible) {",
].forEach((snippet) =>
  requireInSource(
    keyboardAccessorySharedSource,
    snippet,
    `KeyboardMarkdownAccessory.shared missing snippet: ${snippet}`,
  ),
);

[
  'import { InputAccessoryView } from "react-native";',
  'import { supportsKeyboardAccessory } from "@shared/platform/platformCapabilities";',
  "supportsKeyboardAccessory && iosAccessoryId",
].forEach((snippet) =>
  requireInSource(
    keyboardAccessoryIosSource,
    snippet,
    `KeyboardMarkdownAccessory.ios missing snippet: ${snippet}`,
  ),
);

requireInSource(
  keyboardAccessoryAndroidSource,
  "<KeyboardMarkdownAccessoryBase {...props} />",
  "KeyboardMarkdownAccessory.android should render shared fallback host",
);

[
  'import { UIManager } from "react-native";',
  "export function enableLayoutAnimationExperimental() {",
  "UIManager.setLayoutAnimationEnabledExperimental?.(true);",
].forEach((snippet) =>
  requireInSource(
    layoutAnimationSource,
    snippet,
    `layoutAnimation helper missing snippet: ${snippet}`,
  ),
);

[
  "supportsAppleCalendarSync",
  "supportsAppleReminderSync",
  "supportsSystemCalendarRoundtrip",
].forEach((snippet) =>
  requireInSource(
    appleSyncSource,
    snippet,
    `appleSync should read capability source: ${snippet}`,
  ),
);

requireNotInSource(
  appleSyncSource,
  "Platform.OS",
  "appleSync should not use direct Platform.OS after capability convergence",
);

[
  "import { canRenderAppleSyncSettings } from",
  "if (!canRenderAppleSyncSettings) {",
  'showAppleSyncSection: canRenderAppleSyncSettings,',
].forEach((snippet) =>
  requireInSource(
    profileSettingsSource,
    snippet,
    `useProfileSettings platform contract missing snippet: ${snippet}`,
  ),
);

[
  "supportsAppleCalendarSync",
  "supportsAppleReminderSync",
  't("planning.detail.appleSyncUnsupportedTitle", "当前平台暂不支持")',
  't("planning.detail.appleSyncUnsupportedMessage", "系统日历 / 提醒事项同步当前仅在 iOS 提供。")',
].forEach((snippet) =>
  requireInSource(
    actionDetailSource,
    snippet,
    `useActionDetail platform contract missing snippet: ${snippet}`,
  ),
);

[
  {
    source: searchOverlaySource,
    required: [
      "useSafeAreaInsets",
      'import { searchOverlaySearchBarPaddingTop } from "@shared/platform/platformCapabilities";',
      "const searchBarTopPadding = insets.top + searchOverlaySearchBarPaddingTop;",
      "paddingTop: searchBarTopPadding,",
    ],
    forbidden: ["Platform.OS"],
    label: "SearchOverlay",
  },
  {
    source: bioDetailScreenSource,
    required: [
      'import { screenKeyboardAvoidBehavior } from "@shared/platform/platformCapabilities";',
      "behavior={screenKeyboardAvoidBehavior}",
    ],
    forbidden: ["Platform.OS"],
    label: "BioDetailScreen",
  },
  {
    source: dayRecordCardSource,
    required: [
      "screenKeyboardAvoidBehavior,",
      "behavior={screenKeyboardAvoidBehavior}",
    ],
    forbidden: ["Platform.OS"],
    label: "DayRecordCard",
  },
  {
    source: momentBubbleSource,
    required: [
      'import { modalKeyboardAvoidBehavior } from "@shared/platform/platformCapabilities";',
      "behavior={modalKeyboardAvoidBehavior}",
    ],
    forbidden: ["Platform.OS"],
    label: "MomentBubble",
  },
].forEach(({ source, required, forbidden, label }) => {
  required.forEach((snippet) =>
    requireInSource(
      source,
      snippet,
      `${label} shared platform-host contract missing snippet: ${snippet}`,
    ),
  );
  forbidden.forEach((snippet) =>
    requireNotInSource(
      source,
      snippet,
      `${label} should not own direct ${snippet} after host convergence`,
    ),
  );
});

[
  {
    source: bioDetailMarkdownStylesSource,
    required: [
      'import { platformMonospaceFontFamily } from "@shared/platform/platformCapabilities";',
      "fontFamily: platformMonospaceFontFamily,",
    ],
    forbidden: ["Platform.OS"],
    label: "BioDetailScreen.markdownStyles",
  },
  {
    source: daseinViewContentSource,
    required: [
      'import { supportsScrollBounce } from "@shared/platform/platformCapabilities";',
      "bounces={supportsScrollBounce}",
    ],
    forbidden: ["Platform.OS"],
    label: "DaseinViewContent",
  },
  {
    source: overlayGestureSource,
    required: [
      'import { prefersScrollViewDrivenOverlayPull } from "@shared/platform/platformCapabilities";',
      "if (prefersScrollViewDrivenOverlayPull) return false;",
      "const getBottomPull = (offsetY, layoutHeight, contentHeight) => {",
      "const syncThresholdHaptic = (thresholdStateRef, direction, value, threshold) => {",
      "const thresholdState = useRef({",
      "const settingsPull = getBottomPull(offsetY, layoutMeasurement.height, contentSize.height);",
      "const direction = lastDirection.current;",
      "if (direction === PULL_DIRECTION.GRAPH) {",
      "if (direction === PULL_DIRECTION.SETTINGS) {",
    ],
    forbidden: [
      "Platform.OS",
      "gs.vy",
      "graphHinted",
      "settingsHinted",
      "offsetY + layoutMeasurement.height - contentSize.height",
    ],
    label: "useOverlayGesture",
  },
].forEach(({ source, required, forbidden, label }) => {
  required.forEach((snippet) =>
    requireInSource(
      source,
      snippet,
      `${label} shared platform-capability contract missing snippet: ${snippet}`,
    ),
  );
  forbidden.forEach((snippet) =>
    requireNotInSource(
      source,
      snippet,
      `${label} should not own direct ${snippet} after convergence`,
    ),
  );
});

requireNotInSource(
  schedulePlanPeriodSectionSource,
  "platformMonospaceFontFamily",
  "SchedulePlanPeriodSection should use schedule detail typography, not platform monospace dates",
);
requireNotInSource(
  schedulePlanPeriodSectionSource,
  "Platform.OS",
  "SchedulePlanPeriodSection should not own direct Platform.OS after host convergence",
);

const overlayImpactCount = (overlayGestureSource.match(/Haptics\.impactAsync/g) || []).length;
if (overlayImpactCount !== 1) {
  failures.push(
    "useOverlayGesture threshold haptics should flow through exactly one syncThresholdHaptic state machine",
  );
}

[
  {
    source: planPanoramaScreenSource,
    label: "PlanPanoramaScreen",
  },
  {
    source: draggablePillRowSource,
    label: "DraggablePillRow",
  },
  {
    source: addItemScreenSource,
    label: "AddItemScreen",
  },
].forEach(({ source, label }) => {
  [
    'import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";',
    "enableLayoutAnimationExperimental();",
  ].forEach((snippet) =>
    requireInSource(
      source,
      snippet,
      `${label} layoutAnimation helper contract missing snippet: ${snippet}`,
    ),
  );
  ["Platform.OS", "setLayoutAnimationEnabledExperimental(true);"].forEach((snippet) =>
    requireNotInSource(
      source,
      snippet,
      `${label} should not own raw ${snippet} after helper convergence`,
    ),
  );
});

if (failures.length > 0) {
  console.error("Platform capability contract failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Platform capability contract OK: high-risk platform branches converge through the shared capability source.",
);
