const fs = require("fs");
const path = require("path");
const { readSource } = require("./lib/sqliteRuntimeHarness");

const repoRoot = path.resolve(__dirname, "..");
const srcRoot = path.join(repoRoot, "src");
const failures = [];

const directPlatformWhitelist = new Set([
  "src/shared/services/platformDialogs.js",
  "src/shared/platform/platformCapabilities.js",
]);

const allowedPlatformFileRoots = [
  "src/engines/whiteboard/hooks/useCanvasGesture",
  "src/shared/components/ui/GlassAddButton",
  "src/shared/components/ui/FloatingGlassPill",
  "src/shared/components/ui/GlassEditBar",
  "src/shared/components/ui/GlassCard",
  "src/shared/components/ui/KeyboardMarkdownAccessory",
  "src/shared/components/ui/BottomSheet",
  "src/engines/thought-template/MarkdownToolbar",
  "src/engines/thought-template/LiveMarkdownEditor",
  "src/shared/services/appleSync",
  "src/shared/services/platformDialogs",
];

const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

function walk(dir) {
  const results = [];
  for (const name of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, name);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results.push(...walk(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

function repoRelative(fullPath) {
  return path.relative(repoRoot, fullPath).replace(/\\/g, "/");
}

function hasPlatformBranch(source) {
  return (
    source.includes("Platform.OS") ||
    source.includes("Platform.select") ||
    source.includes("Platform.Version")
  );
}

const packageSource = readSource("package.json");
const docsReadmeSource = readSource("docs/README.md");
const whitelistDocSource = readSource("docs/platform/platform_branch_whitelist_2026-04-21.md");
const platformSkillSource = readSource(".agents/skills/sys-platform-layering/SKILL.md");

requireInSource(
  packageSource,
  '"audit:platform-branch-budget": "node scripts/check_platform_branch_budget.js"',
  "package.json missing platform branch budget script",
);

const branchBudgetMentions = packageSource.match(/npm run audit:platform-branch-budget/g) || [];
if (branchBudgetMentions.length < 2) {
  failures.push(
    "package.json should run audit:platform-branch-budget in both health:android and health:all",
  );
}

requireInSource(
  docsReadmeSource,
  "[platform_branch_whitelist_2026-04-21.md](./platform/platform_branch_whitelist_2026-04-21.md)",
  "docs/README missing platform branch whitelist entry",
);

[
  "## B. 当前允许的 direct Platform 分支白名单",
  "## C. 以后允许新增 `.ios/.android` 分文件的根路径",
  "## D. 明确禁止新增平台分文件的区域",
  "audit:platform-branch-budget",
].forEach((snippet) =>
  requireInSource(
    whitelistDocSource,
    snippet,
    `platform_branch_whitelist doc missing snippet: ${snippet}`,
  ),
);

[
  "docs/platform/platform_branch_whitelist_2026-04-21.md",
  "白名单",
  "白板手势底座",
  "KeyboardMarkdownAccessory",
].forEach((snippet) =>
  requireInSource(
    platformSkillSource,
    snippet,
    `sys-platform-layering missing branch-budget/whitelist snippet: ${snippet}`,
  ),
);

for (const fullPath of walk(srcRoot)) {
  const relativePath = repoRelative(fullPath);
  if (!/\.(js|ts|tsx)$/.test(relativePath)) {
    continue;
  }

  const source = fs.readFileSync(fullPath, "utf8");
  if (hasPlatformBranch(source) && !directPlatformWhitelist.has(relativePath)) {
    failures.push(
      `${relativePath} contains direct platform branch but is outside the approved whitelist`,
    );
  }
}

for (const fullPath of walk(srcRoot)) {
  const relativePath = repoRelative(fullPath);
  if (!/\.(ios|android)\.(js|ts|tsx)$/.test(relativePath)) {
    continue;
  }

  const normalizedRoot = relativePath.replace(/\.(ios|android)\.(js|ts|tsx)$/, "");
  const isAllowed = allowedPlatformFileRoots.some((root) => normalizedRoot === root);
  if (!isAllowed) {
    failures.push(
      `${relativePath} is a platform-specific file outside the approved roots whitelist`,
    );
  }
}

if (failures.length > 0) {
  console.error("Platform branch budget failed.");
  failures.forEach((failure) => console.error(failure));
  process.exit(1);
}

console.log(
  "Platform branch budget OK: direct platform branches stay inside the approved whitelist, and future .ios/.android files are restricted to the allowed implementation roots.",
);
