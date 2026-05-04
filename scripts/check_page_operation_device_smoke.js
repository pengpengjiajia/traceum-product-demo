const { readSource } = require("./lib/sqliteRuntimeHarness");

const failures = [];

const registry = JSON.parse(readSource("docs/release/page_operation_registry.json"));
const smokeMatrix = readSource("docs/device-smoke/page_operation_smoke_matrix.md");
const packageSource = readSource("package.json");
const args = new Set(process.argv.slice(2));
const requireResults = args.has("--require-results") || args.has("--require-pass");
const requirePass = args.has("--require-pass");
const requireAll = args.has("--all");
const validStatuses = new Set(["planned", "passed", "failed", "blocked"]);

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const smokeRows = new Map();
smokeMatrix.split(/\r?\n/).forEach((line, index) => {
  const match = line.match(/^- `(?<token>device-smoke:[a-z0-9-]+)` — (?<status>[a-z-]+)(?: — (?<meta>.*))?$/);
  if (!match) {
    return;
  }

  const { token, status, meta = "" } = match.groups;
  if (smokeRows.has(token)) {
    failures.push(`duplicate smoke evidence token in matrix: ${token}`);
  }
  if (!validStatuses.has(status)) {
    failures.push(`smoke evidence ${token} has invalid status: ${status}`);
  }

  smokeRows.set(token, {
    line: index + 1,
    meta,
    status,
  });
});

const requireStructuredResult = (token, row) => {
  if (row.status === "planned") {
    failures.push(`smoke evidence ${token} remains planned; release evidence must be run and backfilled`);
    return;
  }

  ["device:", "build:", "date:"].forEach((field) => {
    if (!row.meta.includes(field)) {
      failures.push(`smoke evidence ${token} missing result field: ${field}`);
    }
  });

  if (!/\bdate:\s*20\d{2}-\d{2}-\d{2}\b/.test(row.meta)) {
    failures.push(`smoke evidence ${token} missing ISO date field: date: YYYY-MM-DD`);
  }

  if ((row.status === "failed" || row.status === "blocked") && !row.meta.includes("issue:")) {
    failures.push(`smoke evidence ${token} status ${row.status} must include issue:`);
  }

  if (requirePass && row.status !== "passed") {
    failures.push(`smoke evidence ${token} must be passed before release, got: ${row.status}`);
  }
};

[
  "# 减熵 App — Page Operation 真机 Smoke 矩阵",
  "## 阶段 6 口径",
  "## Evidence Tokens",
  "planned",
].forEach((snippet) =>
  requireInSource(
    smokeMatrix,
    snippet,
    `page operation smoke matrix missing structural snippet: ${snippet}`,
  ),
);

const operations = Array.isArray(registry.operations) ? registry.operations : [];
const evidenceTokens = new Set();
const releaseBlockerTokens = new Set();

operations.forEach((operation) => {
  (operation.manualEvidence || []).forEach((token) => {
    if (!/^device-smoke:[a-z0-9-]+$/.test(token)) {
      failures.push(`operation ${operation.id} has invalid manualEvidence token: ${token}`);
    }
    evidenceTokens.add(token);
    if (operation.releaseBlocker || requireAll) {
      releaseBlockerTokens.add(token);
    }
    requireInSource(
      smokeMatrix,
      token,
      `page operation smoke matrix missing evidence token: ${token}`,
    );
  });

  if (operation.releaseBlocker && (!operation.manualEvidence || operation.manualEvidence.length === 0)) {
    failures.push(`release blocker operation ${operation.id} has no manualEvidence token`);
  }
});

smokeRows.forEach((row, token) => {
  if (!evidenceTokens.has(token)) {
    failures.push(`page operation smoke matrix has stale evidence token not used by registry: ${token}`);
  }
});

if (requireResults) {
  releaseBlockerTokens.forEach((token) => {
    const row = smokeRows.get(token);
    if (!row) {
      failures.push(`release smoke evidence missing matrix row: ${token}`);
      return;
    }
    requireStructuredResult(token, row);
  });
}

[
  '"audit:page-device-smoke": "node scripts/check_page_operation_device_smoke.js"',
  '"audit:page-device-smoke:release": "node scripts/check_page_operation_device_smoke.js --require-pass"',
  '"health:app-store-submission": "npm run health:ios-release && npm run audit:page-device-smoke:release && npm run audit:app-store-submission"',
  "npm run audit:page-device-smoke",
  "npm run audit:page-device-smoke:release",
].forEach((snippet) =>
  requireInSource(
    packageSource,
    snippet,
    `package.json missing page device smoke wiring: ${snippet}`,
  ),
);

if (failures.length > 0) {
  console.error("Page operation device smoke failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  requireResults
    ? `Page operation device smoke release OK: ${releaseBlockerTokens.size} evidence tokens have release-ready results.`
    : `Page operation device smoke OK: ${evidenceTokens.size} evidence tokens are indexed; ${releaseBlockerTokens.size} release-blocking tokens require real device results before submission.`,
);
