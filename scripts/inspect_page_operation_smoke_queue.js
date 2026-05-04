const { readSource } = require("./lib/sqliteRuntimeHarness");

const registry = JSON.parse(readSource("docs/release/page_operation_registry.json"));
const smokeMatrix = readSource("docs/device-smoke/page_operation_smoke_matrix.md");
const args = process.argv.slice(2);
const allIndex = args.indexOf("--all");
const showAll = allIndex !== -1;
if (allIndex !== -1) args.splice(allIndex, 1);

let categoryFilter = null;
const categoryIndex = args.indexOf("--category");
if (categoryIndex !== -1) {
  categoryFilter = args[categoryIndex + 1] || null;
  args.splice(categoryIndex, 2);
}

let statusFilter = null;
const statusIndex = args.indexOf("--status");
if (statusIndex !== -1) {
  statusFilter = args[statusIndex + 1] || null;
  args.splice(statusIndex, 2);
}

const query = args.join(" ").trim().toLowerCase();
const operations = Array.isArray(registry.operations) ? registry.operations : [];
const smokeRows = new Map();

smokeMatrix.split(/\r?\n/).forEach((line) => {
  const match = line.match(/^- `(?<token>device-smoke:[a-z0-9-]+)` — (?<status>[a-z-]+)(?: — (?<meta>.*))?$/);
  if (!match) {
    return;
  }

  smokeRows.set(match.groups.token, {
    meta: match.groups.meta || "",
    status: match.groups.status,
  });
});

const categoryOrder = [
  "P0 data-safety",
  "P0 gesture-system",
  "P1 release-flow",
  "P2 follow-up",
];

const dataRiskPattern =
  /(backup|restore|delete|discard|harddelete|softdelete|permanent-delete|import|export|永久删除|删除|恢复|备份|导入|导出|放弃|清空回收站)/i;
const gestureSystemPattern =
  /(gesture|haptic|threshold|camera|library|picker|document|sharing|permission|keyboard|actionsheet|alert|system|calendar|reminder|long press|swipe|pull|drag|drop|zoom|权限|相机|相册|文档|分享|键盘|手势|长按|上拉|下拉|震动|系统弹窗)/i;
const nonMutatingDataImpacts = new Set(["none", "read"]);

const classifyOperation = (operation) => {
  const identityHaystack = JSON.stringify({
    id: operation.id,
    domain: operation.domain,
    page: operation.page,
    surface: operation.surface,
    control: operation.control,
    trigger: operation.trigger,
    dataImpact: operation.dataImpact,
  });
  const mutatesData =
    operation.dataImpact && !nonMutatingDataImpacts.has(operation.dataImpact);

  if (operation.releaseBlocker && (mutatesData || dataRiskPattern.test(identityHaystack))) {
    return "P0 data-safety";
  }
  if (operation.releaseBlocker && gestureSystemPattern.test(identityHaystack)) {
    return "P0 gesture-system";
  }
  if (operation.releaseBlocker) {
    return "P1 release-flow";
  }
  return "P2 follow-up";
};

const rows = operations.flatMap((operation) =>
  (operation.manualEvidence || []).map((token) => {
    const smoke = smokeRows.get(token) || { status: "missing", meta: "" };
    return {
      category: classifyOperation(operation),
      operation,
      smoke,
      token,
    };
  }),
);

const summary = categoryOrder.map((category) => {
  const entries = rows.filter((row) => row.category === category);
  const planned = entries.filter((row) => row.smoke.status === "planned").length;
  const passed = entries.filter((row) => row.smoke.status === "passed").length;
  const failed = entries.filter((row) => row.smoke.status === "failed").length;
  const blocked = entries.filter((row) => row.smoke.status === "blocked").length;
  const missing = entries.filter((row) => row.smoke.status === "missing").length;
  return { blocked, category, failed, missing, passed, planned, total: entries.length };
});

let matches = rows.filter((row) => {
  if (categoryFilter && row.category !== categoryFilter) {
    return false;
  }
  if (statusFilter && row.smoke.status !== statusFilter) {
    return false;
  }
  if (!query) {
    return true;
  }
  return JSON.stringify(row).toLowerCase().includes(query);
});

matches = matches.sort((a, b) => {
  const categoryDiff = categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category);
  if (categoryDiff !== 0) {
    return categoryDiff;
  }
  return a.operation.id.localeCompare(b.operation.id);
});

console.log("Page operation smoke queue summary:");
summary.forEach((entry) => {
  console.log(
    `- ${entry.category}: ${entry.total} total, ${entry.planned} planned, ${entry.passed} passed, ${entry.failed} failed, ${entry.blocked} blocked, ${entry.missing} missing`,
  );
});

if (matches.length === 0) {
  console.log(`Matched 0 of ${rows.length} smoke evidence rows.`);
  process.exit(0);
}

console.log("");
console.log(`Matched ${matches.length} of ${rows.length} smoke evidence rows.`);
const limit = showAll ? matches.length : 80;
matches.slice(0, limit).forEach((row) => {
  console.log(
    `${row.category} [${row.smoke.status}] ${row.token} -> ${row.operation.id} (${row.operation.page} / ${row.operation.surface})`,
  );
});

if (matches.length > limit) {
  console.log(`... ${matches.length - limit} more. Refine the query or pass --all.`);
}
