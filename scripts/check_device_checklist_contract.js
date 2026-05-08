const { readSource } = require("./lib/sqliteRuntimeHarness");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const checklistSource = readSource("docs/device-smoke/device_smoke_checklist_2026-04-21.md");
const dualPlatformReadinessSource = readSource("docs/platform/dual_platform_readiness_2026-04-20.md");
const docsReadmeSource = readSource("docs/README.md");
const activeFeatureMapSource = readSource("docs/active_feature_map.md");
const appNavigatorSource = readSource("src/navigation/AppNavigator.js");

[
  "## 0. 记录信息",
  "## 1. M0 — 安装与启动",
  "## 2. M1 — 主导航与全局壳层",
  "## 3. Warehouse 域",
  "## 4. Thoughts 域",
  "## 5. Schedule 域",
  "## 6. Whiteboard / Graph 域",
  "## 7. Profile / 设置域",
  "## 8. M2 — 结果记录",
  "`@新建实体 -> 仓库未分类`",
  "DayRecord / Diary / BioDetail 联动",
  "Android 与 iOS 的白板头部入口一致",
].forEach((snippet) =>
  requireInSource(
    checklistSource,
    snippet,
    `device checklist missing snippet: ${snippet}`,
  ),
);

[
  "[device_smoke_checklist_2026-04-21.md](./device-smoke/device_smoke_checklist_2026-04-21.md)",
].forEach((snippet) =>
  requireInSource(
    docsReadmeSource,
    snippet,
    `docs/README missing device checklist index: ${snippet}`,
  ),
);

[
  "[device_smoke_checklist_2026-04-21.md](../device-smoke/device_smoke_checklist_2026-04-21.md)",
  "Android",
  "iOS",
  "白板标题、头部动作入口、点阵背景、定位与新增入口和 iOS 一致",
].forEach((snippet) =>
  requireInSource(
    dualPlatformReadinessSource,
    snippet,
    `dual_platform_readiness missing device-checklist contract snippet: ${snippet}`,
  ),
);

[
  "| Tab | Warehouse |",
  "| Tab | Schedule |",
  "| Tab | Thoughts |",
  "| `Profile` | 导出/恢复、回收站、回望馆入口、未分类实体保留期限、Apple 同步 |",
  "深色模式",
].forEach((snippet) =>
  requireInSource(
    activeFeatureMapSource,
    snippet,
    `active_feature_map missing feature inventory snippet: ${snippet}`,
  ),
);

[
  "HomeScreen",
  "ThoughtsScreen",
  "ScheduleScreen",
  "ProfileScreen",
  "PlanPanoramaScreen",
].forEach((snippet) =>
  requireInSource(
    appNavigatorSource,
    snippet,
    `AppNavigator missing route snippet required by device checklist: ${snippet}`,
  ),
);

if (failures.length > 0) {
  console.error("Device checklist contract failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Device checklist contract OK: current route inventory, readiness doc, and README all point at the same device-level regression checklist.",
);
