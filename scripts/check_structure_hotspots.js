const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");
const allowedExtensions = new Set([".js", ".ts", ".tsx"]);

const HARD_LINE_LIMIT = 900;
const REPORT_LINE_LIMIT = 650;
const TOP_HOTSPOT_COUNT = 12;
const disallowedSharedDatabaseImports = [
  "@features/",
  "@engines/",
  "../features/",
  "../../features/",
  "../../../features/",
  "../engines/",
  "../../engines/",
  "../../../engines/",
];

const failures = [];
const warnings = [];

const walk = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let results = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walk(fullPath));
      continue;
    }

    if (allowedExtensions.has(path.extname(entry.name))) {
      results.push(fullPath);
    }
  }

  return results;
};

const repoRelative = (filePath) => path.relative(rootDir, filePath);

const allSourceFiles = walk(srcDir);
const lineStats = allSourceFiles.map((filePath) => {
  const source = fs.readFileSync(filePath, "utf8");
  const lines = source.split("\n").length;

  return {
    filePath,
    relativePath: repoRelative(filePath),
    source,
    lines,
  };
});

for (const stat of lineStats) {
  if (stat.lines > HARD_LINE_LIMIT) {
    failures.push(
      `${stat.relativePath} exceeds hard hotspot limit (${stat.lines} > ${HARD_LINE_LIMIT})`,
    );
  }
}

for (const stat of lineStats) {
  if (!stat.relativePath.startsWith("src/shared/database/")) {
    continue;
  }

  const importMatches = stat.source.match(/from\s+["']([^"']+)["']/g) || [];
  for (const match of importMatches) {
    const importPath = match.replace(/^from\s+["']|["']$/g, "");
    if (
      disallowedSharedDatabaseImports.some((prefix) => importPath.startsWith(prefix))
    ) {
      failures.push(
        `${stat.relativePath} has disallowed shared/database dependency: ${importPath}`,
      );
    }
  }
}

const hotspots = [...lineStats]
  .filter((stat) => stat.lines >= REPORT_LINE_LIMIT)
  .sort((left, right) => right.lines - left.lines)
  .slice(0, TOP_HOTSPOT_COUNT);

if (hotspots.length > 0) {
  warnings.push(
    `Top hotspots (>= ${REPORT_LINE_LIMIT} lines):\n${hotspots
      .map((stat) => `- ${stat.relativePath}: ${stat.lines}`)
      .join("\n")}`,
  );
}

if (failures.length > 0) {
  console.error("Structure hotspot audit failed.");
  failures.forEach((failure) => console.error(failure));
  if (warnings.length > 0) {
    warnings.forEach((warning) => console.error(warning));
  }
  process.exit(1);
}

console.log("Structure hotspot audit OK.");
if (warnings.length > 0) {
  warnings.forEach((warning) => console.log(warning));
}
