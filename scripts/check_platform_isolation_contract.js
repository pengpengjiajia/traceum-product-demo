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
const skillsReadmeSource = readSource(".agents/skills/README.md");
const platformSkillSource = readSource(".agents/skills/sys-platform-layering/SKILL.md");
const devPrinciplesSource = readSource(".agents/skills/sys-dev-principles/SKILL.md");
const overviewSkillSource = readSource(".agents/skills/sys-overview/SKILL.md");
const whiteboardSkillSource = readSource(".agents/skills/eng-whiteboard/SKILL.md");
const sharedComponentsSkillSource = readSource(".agents/skills/eng-shared-components/SKILL.md");
const thoughtTemplateSkillSource = readSource(".agents/skills/eng-thought-template/SKILL.md");
const thoughtEditorSkillSource = readSource(".agents/skills/mod-thought-editor/SKILL.md");
const platformDocSource = readSource("docs/platform/platform_change_control_standard_2026-04-21.md");
const layeringPlanSource = readSource("docs/platform/platform_layering_plan_2026-04-21.md");
const glassAddButtonSource = readSource("src/shared/components/ui/GlassAddButton.js");
const glassAddButtonSharedSource = readSource(
  "src/shared/components/ui/GlassAddButton.shared.js",
);
const glassAddButtonIosSource = readSource(
  "src/shared/components/ui/GlassAddButton.ios.js",
);
const glassAddButtonAndroidSource = readSource(
  "src/shared/components/ui/GlassAddButton.android.js",
);
const floatingGlassPillSource = readSource("src/shared/components/ui/FloatingGlassPill.js");
const floatingGlassPillSharedSource = readSource(
  "src/shared/components/ui/FloatingGlassPill.shared.js",
);
const floatingGlassPillIosSource = readSource(
  "src/shared/components/ui/FloatingGlassPill.ios.js",
);
const floatingGlassPillAndroidSource = readSource(
  "src/shared/components/ui/FloatingGlassPill.android.js",
);
const glassEditBarSource = readSource("src/shared/components/ui/GlassEditBar.js");
const glassEditBarSharedSource = readSource(
  "src/shared/components/ui/GlassEditBar.shared.js",
);
const glassEditBarIosSource = readSource(
  "src/shared/components/ui/GlassEditBar.ios.js",
);
const glassEditBarAndroidSource = readSource(
  "src/shared/components/ui/GlassEditBar.android.js",
);
const glassCardSource = readSource("src/shared/components/ui/GlassCard.js");
const glassCardSharedSource = readSource("src/shared/components/ui/GlassCard.shared.js");
const glassCardIosSource = readSource("src/shared/components/ui/GlassCard.ios.js");
const glassCardAndroidSource = readSource(
  "src/shared/components/ui/GlassCard.android.js",
);
const bottomSheetSource = readSource("src/shared/components/ui/BottomSheet.js");
const bottomSheetSharedSource = readSource(
  "src/shared/components/ui/BottomSheet.shared.js",
);
const bottomSheetIosSource = readSource(
  "src/shared/components/ui/BottomSheet.ios.js",
);
const bottomSheetAndroidSource = readSource(
  "src/shared/components/ui/BottomSheet.android.js",
);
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

const trunkScreenPaths = [
  "src/features/Thought/screens/WhiteboardScreen.js",
  "src/features/Thought/screens/ThoughtsScreen.js",
  "src/features/Warehouse/screens/HomeScreen.js",
  "src/features/Schedule/screens/ScheduleScreen.js",
  "src/features/Schedule/screens/DiaryEditorScreen.js",
];

[
  '"audit:platform-isolation": "node scripts/check_platform_isolation_contract.js"',
].forEach((snippet) =>
  requireInSource(
    packageSource,
    snippet,
    `package.json missing platform isolation script: ${snippet}`,
  ),
);

const isolationGateMentions = packageSource.match(/npm run audit:platform-isolation/g) || [];
if (isolationGateMentions.length < 2) {
  failures.push(
    "package.json should run audit:platform-isolation in both health:android and health:all",
  );
}

[
  "[platform_change_control_standard_2026-04-21.md](./platform/platform_change_control_standard_2026-04-21.md)",
].forEach((snippet) =>
  requireInSource(
    docsReadmeSource,
    snippet,
    `docs/README missing platform isolation/control entry: ${snippet}`,
  ),
);

[
  "`sys-platform-layering`",
  "Android/iOS/Platform.OS/双端一致性",
].forEach((snippet) =>
  requireInSource(
    skillsReadmeSource,
    snippet,
    `skills README missing platform skill routing snippet: ${snippet}`,
  ),
);

[
  "name: sys-platform-layering",
  "一个仓库，一个共享产品层，一个平台适配层，少量高风险模块做平台分文件。",
  "禁止复制整页",
  "白板手势底座",
  "GlassAddButton",
  "BottomSheet",
  "KeyboardMarkdownAccessory",
].forEach((snippet) =>
  requireInSource(
    platformSkillSource,
    snippet,
    `sys-platform-layering missing core contract snippet: ${snippet}`,
  ),
);

[
  "平台边界优先",
  "sys-platform-layering",
].forEach((snippet) =>
  requireInSource(
    devPrinciplesSource,
    snippet,
    `sys-dev-principles missing platform isolation snippet: ${snippet}`,
  ),
);

[
  "sys-platform-layering",
  "Android / iOS 差异、`.ios/.android` 分文件、`Platform.OS`、双端一致性、平台构建",
].forEach((snippet) =>
  requireInSource(
    overviewSkillSource,
    snippet,
    `sys-overview missing platform routing snippet: ${snippet}`,
  ),
);

[
  "sys-platform-layering",
].forEach((snippet) => {
  requireInSource(
    whiteboardSkillSource,
    snippet,
    `eng-whiteboard missing platform dependency snippet: ${snippet}`,
  );
  requireInSource(
    sharedComponentsSkillSource,
    snippet,
    `eng-shared-components missing platform dependency snippet: ${snippet}`,
  );
  requireInSource(
    thoughtTemplateSkillSource,
    snippet,
    `eng-thought-template missing platform dependency snippet: ${snippet}`,
  );
  requireInSource(
    thoughtEditorSkillSource,
    snippet,
    `mod-thought-editor missing platform dependency snippet: ${snippet}`,
  );
});

[
  "页面不是平台补丁场",
  "禁止 2：页面级双份复制",
  "Diff Budget 规则",
  "平台改动提交模板",
].forEach((snippet) =>
  requireInSource(
    platformDocSource,
    snippet,
    `platform_change_control_standard missing section/snippet: ${snippet}`,
  ),
);

[
  "一个仓库",
  "一个共享产品层",
  "一个明确的平台适配层",
  "少量高风险模块做 `.ios.js` / `.android.js` 分文件",
].forEach((snippet) =>
  requireInSource(
    layeringPlanSource,
    snippet,
    `platform_layering_plan missing architecture snippet: ${snippet}`,
  ),
);

[
  {
    entrySource: glassAddButtonSource,
    entrySnippet: 'import GlassAddButtonBase from "./GlassAddButton.shared";',
    sharedSource: glassAddButtonSharedSource,
    sharedSnippets: ["supportsDenseBlur = false", "BlurComponent = null"],
    iosSource: glassAddButtonIosSource,
    iosSnippets: [
      'import { BlurView } from "expo-blur";',
      "supportsDenseBlur={supportsDenseGlassBlur}",
    ],
    androidSource: glassAddButtonAndroidSource,
    androidSnippets: ["<GlassAddButtonBase {...props} />"],
    label: "GlassAddButton",
  },
  {
    entrySource: floatingGlassPillSource,
    entrySnippet: 'import FloatingGlassPillBase from "./FloatingGlassPill.shared";',
    sharedSource: floatingGlassPillSharedSource,
    sharedSnippets: ["supportsDenseBlur = false", "BlurComponent = null"],
    iosSource: floatingGlassPillIosSource,
    iosSnippets: [
      'import { BlurView } from "expo-blur";',
      "supportsDenseBlur={supportsDenseGlassBlur}",
    ],
    androidSource: floatingGlassPillAndroidSource,
    androidSnippets: ["<FloatingGlassPillBase {...props} />"],
    label: "FloatingGlassPill",
  },
  {
    entrySource: glassEditBarSource,
    entrySnippet: 'import GlassEditBarBase, {',
    sharedSource: glassEditBarSharedSource,
    sharedSnippets: ["BlurComponent = null", "includeSurfaceFill = false"],
    iosSource: glassEditBarIosSource,
    iosSnippets: ['import { BlurView } from "expo-blur";', "BlurComponent={BlurView}"],
    androidSource: glassEditBarAndroidSource,
    androidSnippets: ["includeSurfaceFill"],
    label: "GlassEditBar",
  },
  {
    entrySource: glassCardSource,
    entrySnippet: 'import GlassCardBase from "./GlassCard.shared";',
    sharedSource: glassCardSharedSource,
    sharedSnippets: ["BlurComponent = null", "backgroundColor: surfaceColor"],
    iosSource: glassCardIosSource,
    iosSnippets: ['import { BlurView } from "expo-blur";', "BlurComponent={BlurView}"],
    androidSource: glassCardAndroidSource,
    androidSnippets: ["<GlassCardBase {...props} />"],
    label: "GlassCard",
  },
  {
    entrySource: bottomSheetSource,
    entrySnippet: 'import BottomSheetBase from "./BottomSheet.shared";',
    sharedSource: bottomSheetSharedSource,
    sharedSnippets: [
      "keyboardEvents",
      "Keyboard.addListener(keyboardEvents.show",
      "style={styles.grabberWrap}",
      "collapsable={false}",
      "{...panResponder.panHandlers}",
    ],
    iosSource: bottomSheetIosSource,
    iosSnippets: ['show: "keyboardWillShow"', 'hide: "keyboardWillHide"'],
    androidSource: bottomSheetAndroidSource,
    androidSnippets: ['show: "keyboardDidShow"', 'hide: "keyboardDidHide"'],
    label: "BottomSheet",
  },
  {
    entrySource: keyboardAccessorySource,
    entrySnippet: 'import KeyboardMarkdownAccessoryBase from "./KeyboardMarkdownAccessory.shared";',
    sharedSource: keyboardAccessorySharedSource,
    sharedSnippets: [
      "renderAccessory = null",
      'import MarkdownToolbar from "@engines/thought-template/MarkdownToolbar";',
    ],
    iosSource: keyboardAccessoryIosSource,
    iosSnippets: [
      'import { InputAccessoryView } from "react-native";',
      "supportsKeyboardAccessory && iosAccessoryId",
    ],
    androidSource: keyboardAccessoryAndroidSource,
    androidSnippets: ["<KeyboardMarkdownAccessoryBase {...props} />"],
    label: "KeyboardMarkdownAccessory",
  },
].forEach(
  ({
    entrySource,
    entrySnippet,
    sharedSource,
    sharedSnippets,
    iosSource,
    iosSnippets,
    androidSource,
    androidSnippets,
    label,
  }) => {
    requireInSource(
      entrySource,
      entrySnippet,
      `${label} fallback entry should forward to shared shell`,
    );
    sharedSnippets.forEach((snippet) =>
      requireInSource(
        sharedSource,
        snippet,
        `${label}.shared missing shell contract snippet: ${snippet}`,
      ),
    );
    iosSnippets.forEach((snippet) =>
      requireInSource(
        iosSource,
        snippet,
        `${label}.ios missing platform entry snippet: ${snippet}`,
      ),
    );
    androidSnippets.forEach((snippet) =>
      requireInSource(
        androidSource,
        snippet,
        `${label}.android missing platform fallback snippet: ${snippet}`,
      ),
    );
  },
);

const forbiddenPlatformSnippets = ["Platform.OS", "Platform.select", "Platform.Version"];
for (const relativePath of trunkScreenPaths) {
  const source = readSource(relativePath);
  for (const snippet of forbiddenPlatformSnippets) {
    requireNotInSource(
      source,
      snippet,
      `${relativePath} should stay platform-neutral and not contain ${snippet}`,
    );
  }
}

if (failures.length > 0) {
  console.error("Platform isolation contract failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Platform isolation contract OK: shared product trunk stays platform-neutral, platform rules are routed through the dedicated skill/doc chain, and health gates include the isolation audit.",
);
