const fs = require("fs");
const path = require("path");
const { readSource } = require("./lib/sqliteRuntimeHarness");

const ROOT = process.cwd();
const SRC_ROOT = "src";
const registry = JSON.parse(readSource("docs/release/page_operation_registry.json"));
const coverage = JSON.parse(readSource("docs/release/page_interaction_coverage.json"));
const args = process.argv.slice(2);
const allIndex = args.indexOf("--all");
const showAll = allIndex !== -1;
if (allIndex !== -1) args.splice(allIndex, 1);

let typeFilter = null;
const typeIndex = args.indexOf("--type");
if (typeIndex !== -1) {
  typeFilter = args[typeIndex + 1] || null;
  args.splice(typeIndex, 2);
}

const query = args.join(" ").trim().toLowerCase();

const INTERACTION_RE =
  /(onPress=|onLongPress=|onValueChange=|showActionSheetWithOptions\(|Alert\.alert\(|prompt\(|launchImageLibraryAsync|launchCameraAsync|DocumentPicker\.getDocumentAsync|Sharing\.shareAsync|navigation\.(navigate|push|goBack)\(|<Switch\b)/;
const SKIP_LINE_RE = /^\s*(import\b|\/\/|\/\*|\*|\{\/\*)/;
const LOW_RISK_LINE_PATTERNS = [
  /onPress=\{?on(Close|Back|Dismiss|Cancel|GoBack|Blur|Focus|Select|Toggle|Press|Open|Change|Submit|Confirm|PrimaryAction|SecondaryAction|NavigatePlanning|Add|StartFocus|Finish|Stop|Resume|Pause|SaveAndClose|OpenPlanDetail)\}?/,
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
  return fs.readdirSync(absoluteDir, { withFileTypes: true }).flatMap((entry) => {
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
  return [
    ...new Set(
      anchors
        .filter((anchor) => anchor.snippets.some((snippet) => context.includes(snippet)))
        .map((anchor) => anchor.operationId),
    ),
  ];
};

const findDomainBaseline = (relativePath) =>
  (coverage.domainBaselines || []).find((entry) => relativePath.startsWith(entry.pathPrefix));

const classify = (relativePath, line, context) => {
  const operationIds = getRegisteredOperationIds(relativePath, context);
  if (operationIds.length > 0) {
    return {
      type: "operation",
      label: operationIds.join(", "),
    };
  }
  if (ignoredPathPatterns.some((pattern) => pattern.test(relativePath))) {
    return { type: "infrastructure", label: "shared infrastructure" };
  }
  if (LOW_RISK_LINE_PATTERNS.some((pattern) => pattern.test(line.trim()))) {
    return { type: "low-risk", label: "local UI / delegated callback" };
  }
  const domainBaseline = findDomainBaseline(relativePath);
  if (domainBaseline) {
    return {
      type: "domain-baseline",
      label: domainBaseline.id,
    };
  }
  return { type: "untriaged", label: "missing coverage" };
};

const interactions = [];
for (const relativePath of listSourceFiles(SRC_ROOT)) {
  const lines = readSource(relativePath).split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!INTERACTION_RE.test(line) || SKIP_LINE_RE.test(line)) {
      return;
    }
    const context = lines
      .slice(Math.max(0, index - 35), Math.min(lines.length, index + 36))
      .join("\n");
    interactions.push({
      path: relativePath,
      line: index + 1,
      text: line.trim(),
      classification: classify(relativePath, line, context),
    });
  });
}

const matches = interactions.filter((entry) => {
  if (typeFilter && entry.classification.type !== typeFilter) {
    return false;
  }
  if (!query) {
    return true;
  }
  return JSON.stringify(entry).toLowerCase().includes(query);
});

if (matches.length === 0) {
  if (typeFilter && !query) {
    console.log(`Matched 0 of ${interactions.length} interaction entrypoints.`);
    process.exit(0);
  }
  console.error(`No page interaction matched query: ${query}`);
  process.exit(1);
}

console.log(`Matched ${matches.length} of ${interactions.length} interaction entrypoints.`);
const limit = showAll ? matches.length : 80;
matches.slice(0, limit).forEach((entry) => {
  console.log(
    `${entry.path}:${entry.line} [${entry.classification.type}: ${entry.classification.label}] ${entry.text}`,
  );
});

if (matches.length > limit) {
  console.log(`... ${matches.length - limit} more. Refine the query or pass --all.`);
}
