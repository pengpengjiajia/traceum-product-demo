const fs = require("fs");
const path = require("path");
const { readSource } = require("./lib/sqliteRuntimeHarness");

const ROOT = process.cwd();
const SRC_ROOT = "src";
const registry = JSON.parse(readSource("docs/release/page_operation_registry.json"));
const coverage = JSON.parse(readSource("docs/release/page_interaction_coverage.json"));

const failures = [];

const INTERACTION_RE =
  /(onPress=|onLongPress=|onValueChange=|showActionSheetWithOptions\(|Alert\.alert\(|prompt\(|launchImageLibraryAsync|launchCameraAsync|DocumentPicker\.getDocumentAsync|Sharing\.shareAsync|navigation\.(navigate|push|goBack)\(|<Switch\b)/;
const SKIP_LINE_RE = /^\s*(import\b|\/\/|\/\*|\*|\{\/\*)/;

const LOW_RISK_LINE_PATTERNS = [
  /onPress=\{?on(Close|Back|Dismiss|Cancel|GoBack|Blur|Focus|Select|Toggle|Press|Open|Change|Submit|Confirm|PrimaryAction|SecondaryAction|NavigatePlanning|Add|BeginTitleEdit|StartFocus|Finish|Stop|Resume|Pause|SaveAndClose|OpenPlanDetail)\}?/,
  /onPress=\{?handle(Press|Close|Dismiss|Cancel|Back|Open|Toggle|Select|Confirm|Submit)\}?$/,
  /onPress=\{?toggle[A-Z]/,
  /onPress=\{?set[A-Z]/,
  /onLongPress=\{?on[A-Z]/,
  /onValueChange=\{?set[A-Z]/,
  /onPress=\{undefined\}/,
  /onPress=\{?on(Search|Close|Back|Dismiss|Cancel|GoBack|ToggleScope)\}?/,
  /onBack=\{\(\) => navigation\.goBack\(\)\}/,
  /onGoBack=\{\(\) => navigation\.goBack\(\)\}/,
  /onPress=\{?handle(Locate|Preview|ClosePreviewImage|OpenColorPicker)\}?$/,
  /<Bounceable onPress=\{handleLocate\}/,
  /onPress=\{\(\) => set[A-Z]/,
  /onPress=\{\(\) => on[A-Z]/,
  /onLongPress=\{\(\) => on[A-Z]/,
  /onPress=\{\(\) => \{?\s*set[A-Z]/,
  /onPress=\{\(\) => navigation\.goBack\(\)\}/,
  /onPress=\{\(\) => navigation\?\.navigate\('Thoughts'\)\}/,
];

const listSourceFiles = (dir) => {
  const absoluteDir = path.join(ROOT, dir);
  const entries = fs.readdirSync(absoluteDir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const relativePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return listSourceFiles(relativePath);
    }
    return /\.(js|jsx|ts|tsx)$/.test(entry.name) ? [relativePath] : [];
  });
};

const escapeRegExp = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ignoredPathPatterns = (coverage.ignoredInfrastructure || []).map((entry) =>
  entry.endsWith("/")
    ? new RegExp(`^${escapeRegExp(entry)}`)
    : new RegExp(`^${escapeRegExp(entry)}$`),
);

const domainBaselines = coverage.domainBaselines || [];

const operationAnchorsByPath = new Map();
for (const operation of registry.operations || []) {
  for (const anchor of operation.sourceAnchors || []) {
    const anchors = operationAnchorsByPath.get(anchor.path) || [];
    anchors.push({
      operationId: operation.id,
      snippets: anchor.snippets || [],
    });
    operationAnchorsByPath.set(anchor.path, anchors);
  }
}

const getRegisteredOperationIds = (relativePath, context) => {
  const anchors = operationAnchorsByPath.get(relativePath) || [];
  const ids = anchors
    .filter((anchor) => anchor.snippets.some((snippet) => context.includes(snippet)))
    .map((anchor) => anchor.operationId);
  return [...new Set(ids)];
};

const findDomainBaseline = (relativePath) =>
  domainBaselines.find((entry) => relativePath.startsWith(entry.pathPrefix));

if (coverage.schemaVersion !== 1) {
  failures.push("page_interaction_coverage.json schemaVersion must be 1");
}

if (!Array.isArray(domainBaselines) || domainBaselines.length === 0) {
  failures.push("page_interaction_coverage.json missing domainBaselines");
}

const stats = {
  totalInteractionEntrypoints: 0,
  registeredOperationAnchors: 0,
  lowRiskLocalUi: 0,
  ignoredInfrastructure: 0,
  domainTriagedEntrypoints: 0,
};
const domainCounts = new Map();
const untriaged = [];

for (const relativePath of listSourceFiles(SRC_ROOT)) {
  const lines = readSource(relativePath).split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!INTERACTION_RE.test(line) || SKIP_LINE_RE.test(line)) {
      return;
    }

    stats.totalInteractionEntrypoints += 1;
    const context = lines
      .slice(Math.max(0, index - 35), Math.min(lines.length, index + 36))
      .join("\n");
    const registeredIds = getRegisteredOperationIds(relativePath, context);
    if (registeredIds.length > 0) {
      stats.registeredOperationAnchors += 1;
      return;
    }

    if (ignoredPathPatterns.some((pattern) => pattern.test(relativePath))) {
      stats.ignoredInfrastructure += 1;
      return;
    }

    const trimmed = line.trim();
    if (LOW_RISK_LINE_PATTERNS.some((pattern) => pattern.test(trimmed))) {
      stats.lowRiskLocalUi += 1;
      return;
    }

    const domainBaseline = findDomainBaseline(relativePath);
    if (domainBaseline) {
      stats.domainTriagedEntrypoints += 1;
      domainCounts.set(domainBaseline.id, (domainCounts.get(domainBaseline.id) || 0) + 1);
      return;
    }

    untriaged.push({
      path: relativePath,
      line: index + 1,
      text: trimmed,
    });
  });
}

Object.entries(coverage.baseline || {}).forEach(([key, expected]) => {
  if (stats[key] !== expected) {
    failures.push(
      `interaction coverage baseline changed for ${key}: expected ${expected}, got ${stats[key]}`,
    );
  }
});

domainBaselines.forEach((entry) => {
  const count = domainCounts.get(entry.id) || 0;
  if (count !== entry.riskEntrypoints) {
    failures.push(
      `interaction coverage baseline changed for ${entry.id}: expected ${entry.riskEntrypoints}, got ${count}`,
    );
  }

  if (!Array.isArray(entry.operationFamilies) || entry.operationFamilies.length === 0) {
    failures.push(`domain baseline ${entry.id} missing operationFamilies`);
  }

  if (!entry.rationale) {
    failures.push(`domain baseline ${entry.id} missing rationale`);
  }
});

if (untriaged.length > 0) {
  failures.push("found interaction entrypoints outside registry, low-risk rules, ignored infrastructure, and domain baselines");
  untriaged.slice(0, 25).forEach((entry) => {
    failures.push(`${entry.path}:${entry.line} ${entry.text}`);
  });
}

if (failures.length > 0) {
  console.error("Page interaction coverage failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  [
    "Page interaction coverage OK:",
    `${stats.totalInteractionEntrypoints} interaction entrypoints scanned;`,
    `${stats.registeredOperationAnchors} tied to Operation IDs;`,
    `${stats.lowRiskLocalUi} low-risk local UI;`,
    `${stats.ignoredInfrastructure} infrastructure;`,
    `${stats.domainTriagedEntrypoints} domain-triaged for further Operation ID split.`,
  ].join(" "),
);
