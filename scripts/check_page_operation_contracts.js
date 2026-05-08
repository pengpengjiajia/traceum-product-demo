const { readSource } = require("./lib/sqliteRuntimeHarness");

const failures = [];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const normalizeSource = (source) =>
  source
    .replace(/\s+/g, "")
    .replace(/'/g, '"')
    .replace(/`/g, '"');

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const extractQuotedTexts = (snippet) => {
  const texts = [];
  const quotedRegex = /["'`]([^"'`]+)["'`]/g;
  let match;
  while ((match = quotedRegex.exec(snippet)) !== null) {
    if (/[\u4e00-\u9fff]/.test(match[1])) {
      texts.push(match[1]);
    }
  }
  return texts;
};

const extractCjkTextFragments = (snippet) => {
  const quotedTexts = extractQuotedTexts(snippet);
  if (quotedTexts.length > 0) {
    return quotedTexts;
  }

  return (snippet.match(/[\u4e00-\u9fff][\u4e00-\u9fff\s·、，。！？：「」【】（）/A-Za-z0-9_-]*/g) || [])
    .map((fragment) => fragment.trim())
    .filter((fragment) => fragment.length >= 2);
};

const collectStructuralRequirements = (snippet) => {
  const requirements = [];

  [
    "Alert.alert",
    "showOperationError",
    "showActionSheetWithOptions",
    "prompt(",
    "options:",
    "label:",
    "categoryTitle:",
    "onPress={",
  ].forEach((token) => {
    if (snippet.includes(token)) {
      requirements.push({
        token,
        passes: (source) => source.includes(token.replace(":", "")) || source.includes(token),
      });
    }
  });

  const navigationMatch = snippet.match(/navigation\.(navigate|push)\(["']([^"']+)["']/);
  if (navigationMatch) {
    const routeName = navigationMatch[2];
    requirements.push({
      token: `navigation route ${routeName}`,
      passes: (source) =>
        new RegExp(`navigation\\.(navigate|push)\\(\\s*["']${escapeRegex(routeName)}["']`).test(source),
    });
  }

  const identifierMatch = snippet.match(/onPress=\{([A-Za-z0-9_]+)\}/);
  if (identifierMatch) {
    const identifier = identifierMatch[1];
    requirements.push({
      token: `onPress handler ${identifier}`,
      passes: (source) => source.includes(identifier),
    });
  }

  return requirements;
};

const textExistsInRuntimeContract = (text, source, translationSource) =>
  source.includes(text) || translationSource.includes(text);

const requireAnchorInSource = (source, snippet, label, translationSource) => {
  if (source.includes(snippet) || normalizeSource(source).includes(normalizeSource(snippet))) {
    return;
  }

  const structuralRequirements = collectStructuralRequirements(snippet);
  const missingStructuralRequirements = structuralRequirements.filter(
    (requirement) => !requirement.passes(source),
  );
  if (missingStructuralRequirements.length > 0) {
    failures.push(`${label} (missing structural token: ${missingStructuralRequirements[0].token})`);
    return;
  }

  const cjkFragments = extractCjkTextFragments(snippet);
  if (cjkFragments.length === 0) {
    failures.push(label);
    return;
  }

  const missingText = cjkFragments.find(
    (fragment) => !textExistsInRuntimeContract(fragment, source, translationSource),
  );
  if (missingText) {
    failures.push(`${label} (missing runtime/i18n text: ${missingText})`);
  }
};

const pageContractSource = readSource("docs/release/page_operation_contracts.md");
const closurePlanSource = readSource("docs/release/page_operation_closure_7_stage_plan.md");
const pageOperationRegistry = JSON.parse(
  readSource("docs/release/page_operation_registry.json"),
);
const docsReadmeSource = readSource("docs/README.md");
const packageSource = readSource("package.json");
const appNavigatorSource = readSource("src/navigation/AppNavigator.js");
const warehouseRoutesSource = readSource("src/features/Warehouse/routes.js");
const thoughtRoutesSource = readSource("src/features/Thought/routes.js");
const profileRoutesSource = readSource("src/features/Profile/routes.js");
const scheduleRoutesSource = readSource("src/features/Schedule/routes.js");
const translationsSource = readSource("src/shared/i18n/translations.js");

[
  "# Traceum — 上架页面操作合同矩阵",
  "## 发布前总门",
  "## 追溯模型",
  "## Operation ID 首批登记",
  "## 页面操作矩阵",
  "## P0 缺口队列",
  "## 上架前验收口径",
  "docs/release/page_operation_registry.json",
  "自动门已覆盖",
  "需真机手测",
  "需补门",
].forEach((snippet) =>
  requireInSource(
    pageContractSource,
    snippet,
    `page operation contract missing structural snippet: ${snippet}`,
  ),
);

[
  "# Traceum — 全页面操作闭环七阶段执行计划",
  "## 阶段 1：数据伤害链路",
  "## 阶段 7：发布门和维护制度",
  "每完成一阶段，先重跑机器审计",
  "domainTriagedEntrypoints",
].forEach((snippet) =>
  requireInSource(
    closurePlanSource,
    snippet,
    `page operation closure plan missing structural snippet: ${snippet}`,
  ),
);

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const requireStringField = (operation, field) => {
  if (!isNonEmptyString(operation[field])) {
    failures.push(`operation ${operation.id || "(missing id)"} missing string field: ${field}`);
  }
};

const requireArrayField = (operation, field) => {
  if (!Array.isArray(operation[field]) || operation[field].length === 0) {
    failures.push(`operation ${operation.id || "(missing id)"} missing non-empty array field: ${field}`);
  }
};

if (pageOperationRegistry.schemaVersion !== 1) {
  failures.push("page_operation_registry.json schemaVersion must be 1");
}

if (!Array.isArray(pageOperationRegistry.operations)) {
  failures.push("page_operation_registry.json missing operations array");
}

[
  "写库、删除、恢复、永久删除、备份、恢复备份",
  "会改变用户可见状态或数据归属的按钮",
].forEach((snippet) =>
  requireInSource(
    JSON.stringify(pageOperationRegistry),
    snippet,
    `page operation registry missing coverage policy snippet: ${snippet}`,
  ),
);

const operations = Array.isArray(pageOperationRegistry.operations)
  ? pageOperationRegistry.operations
  : [];
const operationIds = new Set();
const operationsByPage = new Map();
const validPriorities = new Set(["P0", "P1", "P2"]);
const dataImpactsThatRequireAudit = new Set([
  "writes",
  "softDelete",
  "hardDelete",
  "restore",
  "backup",
  "systemPreference",
  "projection",
]);

operations.forEach((operation) => {
  [
    "id",
    "priority",
    "domain",
    "page",
    "surface",
    "control",
    "trigger",
    "dataImpact",
    "successState",
    "cancelState",
    "failureState",
  ].forEach((field) => requireStringField(operation, field));

  requireArrayField(operation, "autoGates");
  requireArrayField(operation, "manualEvidence");
  requireArrayField(operation, "sourceAnchors");

  if (operation.id && !/^[A-Z0-9_]+$/.test(operation.id)) {
    failures.push(`operation id must be uppercase snake case: ${operation.id}`);
  }

  if (operation.id && operationIds.has(operation.id)) {
    failures.push(`duplicate operation id: ${operation.id}`);
  }
  if (operation.id) {
    operationIds.add(operation.id);
  }

  if (operation.priority && !validPriorities.has(operation.priority)) {
    failures.push(`operation ${operation.id} has invalid priority: ${operation.priority}`);
  }

  if (typeof operation.releaseBlocker !== "boolean") {
    failures.push(`operation ${operation.id} missing boolean field: releaseBlocker`);
  }

  if (operation.id) {
    requireInSource(
      pageContractSource,
      `\`${operation.id}\``,
      `page operation contract missing operation id: ${operation.id}`,
    );
  }

  if (isNonEmptyString(operation.page)) {
    const pageOperations = operationsByPage.get(operation.page) || [];
    pageOperations.push(operation.id);
    operationsByPage.set(operation.page, pageOperations);
  }

  if (
    dataImpactsThatRequireAudit.has(operation.dataImpact) &&
    !operation.autoGates?.some((gate) => /^audit:/.test(gate))
  ) {
    failures.push(`operation ${operation.id} mutates data but has no audit gate`);
  }

  operation.sourceAnchors?.forEach((anchor, anchorIndex) => {
    if (!isNonEmptyString(anchor.path)) {
      failures.push(`operation ${operation.id} sourceAnchors[${anchorIndex}] missing path`);
      return;
    }
    if (!Array.isArray(anchor.snippets) || anchor.snippets.length === 0) {
      failures.push(`operation ${operation.id} sourceAnchors[${anchorIndex}] missing snippets`);
      return;
    }

    let source;
    try {
      source = readSource(anchor.path);
    } catch (error) {
      failures.push(`operation ${operation.id} source anchor cannot read ${anchor.path}: ${error.message}`);
      return;
    }

    anchor.snippets.forEach((snippet) => {
      requireAnchorInSource(
        source,
        snippet,
        `operation ${operation.id} source anchor ${anchor.path} missing snippet: ${snippet}`,
        translationsSource,
      );
    });
  });
});

[
  "NAV_TAB_SWITCH",
  "PROFILE_EXPORT_BACKUP",
  "PROFILE_SET_LANGUAGE",
  "PROFILE_IMPORT_BACKUP",
  "PROFILE_OPEN_RECYCLE_BIN",
  "PROFILE_SET_UNCATEGORIZED_SEDIMENT",
  "PROFILE_OPEN_ITEM_RECYCLE_BIN",
  "MUSEUM_DETAIL_OPEN_ACTIONS",
  "MUSEUM_DETAIL_RESTORE_ACTIVE",
  "MUSEUM_DETAIL_RESTORE_COOLING",
  "MUSEUM_DETAIL_DELETE_TO_RECYCLE_BIN",
  "MUSEUM_DETAIL_LOAD_ARCHIVE_MEMORY",
  "RECYCLE_BIN_LOAD_AND_AUTO_EXPIRE",
  "RECYCLE_BIN_RESTORE_ENTRY",
  "RECYCLE_BIN_PERMANENT_DELETE_ENTRY",
  "RECYCLE_BIN_EMPTY_FILTERED",
  "THOUGHT_BIO_SAVE_ON_BACK",
  "THOUGHT_BIO_DELETE_THOUGHT",
  "DAY_RECORD_COMMIT_AND_CLOSE",
  "DAY_RECORD_AUTOSAVE_AND_UNMOUNT_FLUSH",
  "SCHEDULE_PULL_DOWN_GRAPH",
  "SCHEDULE_PULL_UP_SETTINGS",
  "SCHEDULE_PULL_THRESHOLD_HAPTIC",
  "WHITEBOARD_LONG_PRESS_OPEN_RADIAL",
  "WHITEBOARD_RADIAL_ADD_CARD",
  "WHITEBOARD_RADIAL_IMPORT_EXISTING",
  "ACTION_DETAIL_OPEN_BIO_NOTE",
  "SCHEDULE_PLAN_DETAIL_SAVE",
  "SCHEDULE_PLAN_DETAIL_PUSH_CHILD",
  "PLAN_PANORAMA_OPEN_DETAIL",
].forEach((operationId) => {
  if (!operationIds.has(operationId)) {
    failures.push(`page operation registry missing required operation id: ${operationId}`);
  }
});

[
  "Main",
  "ProfileScreen",
  "MuseumDetail",
  "RecycleBin",
  "BioDetail",
  "Schedule",
  "Whiteboard",
  "SchedulePlanDetail",
  "PlanPanorama",
].forEach((page) => {
  if (!operationsByPage.has(page)) {
    failures.push(`page operation registry missing operation coverage for page: ${page}`);
  }
});

[
  "Main",
  "Warehouse",
  "Schedule",
  "Thoughts",
  "Profile",
  "PlanPanorama",
].forEach((routeName) => {
  requireInSource(
    appNavigatorSource,
    routeName,
    `AppNavigator missing expected root route: ${routeName}`,
  );
  requireInSource(
    pageContractSource,
    `| ${routeName} |`,
    `page operation contract missing root route row: ${routeName}`,
  );
});

[
  ["AddItem", warehouseRoutesSource],
  ["StackDetail", warehouseRoutesSource],
  ["Museum", warehouseRoutesSource],
  ["MuseumDetail", warehouseRoutesSource],
  ["BioDetail", thoughtRoutesSource],
  ["ActionThoughtDetail", thoughtRoutesSource],
  ["DiaryDetail", thoughtRoutesSource],
  ["ThoughtPile", thoughtRoutesSource],
  ["Whiteboard", thoughtRoutesSource],
  ["DataCenter", profileRoutesSource],
  ["RecycleBin", profileRoutesSource],
  ["SchedulePlanDetail", scheduleRoutesSource],
].forEach(([routeName, routeSource]) => {
  requireInSource(
    routeSource,
    `name: "${routeName}"`,
    `route source missing expected route: ${routeName}`,
  );
  requireInSource(
    pageContractSource,
    `| ${routeName} |`,
    `page operation contract missing feature route row: ${routeName}`,
  );
});

[
  "AddItem",
  "MuseumDetail",
  "BioDetail",
  "DiaryDetail",
  "Whiteboard",
  "SchedulePlanDetail",
  "PlanPanorama",
  "DataCenter",
  "RecycleBin",
  "ProfileScreen",
].forEach((screenOrSurface) =>
  requireInSource(
    pageContractSource,
    screenOrSurface,
    `page operation contract missing high-risk screen/surface: ${screenOrSurface}`,
  ),
);

[
  "audit:page-contracts",
  "audit:page-interactions",
  "audit:page-device-smoke",
  "audit:page-device-smoke:release",
  "audit:page-operations",
  "audit:core-experience",
  "audit:device-checklist",
  "audit:db-survival",
  "audit:db-integrity",
  "audit:db-orphans",
  "audit:backup-roundtrip",
  "audit:warehouse-detail",
  "audit:whiteboard-contract",
  "audit:planning-lifecycle",
  "health:ios-release",
  "health:all",
].forEach((command) =>
  requireInSource(
    pageContractSource,
    command,
    `page operation contract missing release gate command: ${command}`,
  ),
);

[
  "mod-warehouse/resources/museum.md",
  "eng-thought-template",
  "eng-whiteboard",
  "mod-goal-system",
  "mod-profile-review",
  "sys-ui-design",
].forEach((skillOrResource) =>
  requireInSource(
    pageContractSource,
    skillOrResource,
    `page operation contract missing skill/resource anchor: ${skillOrResource}`,
  ),
);

[
  "page_operation_contracts.md",
  "page_operation_registry.json",
  "page_operation_closure_7_stage_plan.md",
  "page_operation_smoke_matrix.md",
  "page_operation_smoke_queue.md",
  "PAGE CONTRACTS",
].forEach((snippet) =>
  requireInSource(
    docsReadmeSource,
    snippet,
    `docs/README missing page operation contract index snippet: ${snippet}`,
  ),
);

[
  '"audit:page-contracts": "node scripts/check_page_operation_contracts.js"',
  '"audit:page-interactions": "node scripts/check_page_interaction_coverage.js"',
  '"audit:page-device-smoke": "node scripts/check_page_operation_device_smoke.js"',
  '"audit:page-device-smoke:release": "node scripts/check_page_operation_device_smoke.js --require-pass"',
  '"audit:page-operations": "npm run audit:page-contracts && npm run audit:page-interactions && npm run audit:page-device-smoke"',
  '"health:app-store-submission": "npm run health:ios-release && npm run audit:page-device-smoke:release && npm run audit:app-store-submission"',
  "npm run audit:page-contracts",
  "npm run audit:page-interactions",
  "npm run audit:page-device-smoke",
  "npm run audit:page-device-smoke:release",
  "npm run audit:page-operations",
  '"inspect:page-smoke-queue": "node scripts/inspect_page_operation_smoke_queue.js"',
].forEach((snippet) =>
  requireInSource(
    packageSource,
    snippet,
    `package.json missing page contract audit wiring: ${snippet}`,
  ),
);

if (failures.length > 0) {
  console.error("Page operation contract failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Page operation contract OK: route inventory, Operation ID registry, source anchors, release gates, README index, and high-risk page matrix stay aligned.",
);
