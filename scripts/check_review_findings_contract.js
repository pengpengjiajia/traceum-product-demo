const fs = require("fs");
const path = require("path");

const rootDir = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const walk = (directory) => {
  const absoluteDirectory = path.join(rootDir, directory);
  return fs.readdirSync(absoluteDirectory, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return walk(relativePath);
    }
    return /\.(js|jsx|ts|tsx)$/.test(entry.name) ? [relativePath] : [];
  });
};

const failures = [];
const requireInSource = (source, snippet, label) => {
  if (!source.includes(snippet)) {
    failures.push(label);
  }
};

const srcFiles = walk("src");
const forbiddenDatePatterns = [
  /\.toISOString\(\)\s*\.\s*split\(\s*['"]T['"]\s*\)\s*\[\s*0\s*\]/,
  /\.toISOString\(\)\s*\.\s*slice\(\s*0\s*,\s*10\s*\)/,
];

srcFiles.forEach((file) => {
  const source = read(file);
  forbiddenDatePatterns.forEach((pattern) => {
    if (pattern.test(source)) {
      failures.push(`${file} derives a local business date from UTC ISO output`);
    }
  });
});

const dateSource = read("src/shared/utils/date.js");
requireInSource(dateSource, "export const formatLocalDate", "date.js missing formatLocalDate");
requireInSource(dateSource, "getFullYear()", "formatLocalDate must use local year");
requireInSource(dateSource, "getMonth() + 1", "formatLocalDate must use local month");
requireInSource(dateSource, "getDate()", "formatLocalDate must use local day");
requireInSource(dateSource, "export const getTodayDate", "date.js missing getTodayDate");

const appleSyncSource = read("src/shared/services/appleSync.js");
requireInSource(appleSyncSource, "formatLocalDate(eventStart)", "appleSync must import calendar days as local dates");
requireInSource(appleSyncSource, "getTodayDate()", "appleSync must default payload dates locally");

const focusTimerSource = read("src/features/Schedule/components/FocusTimer.js");
requireInSource(focusTimerSource, "getTodayDate()", "FocusTimer must use local today");
if (/retroactive|retroStart|retroEnd/.test(focusTimerSource)) {
  failures.push("FocusTimer must not restore retroactive backfill; past focus belongs to action duration scrub");
}
if (fs.existsSync(path.join(rootDir, "src/features/Schedule/components/RetroactiveForm.js"))) {
  failures.push("RetroactiveForm must stay deleted; past focus belongs to action duration scrub");
}

const eslintSource = read("eslint.config.js");
requireInSource(eslintSource, '"import/core-modules": ["expo-blur"]', "eslint config must pin expo-blur resolver false positive");

const packageJson = JSON.parse(read("package.json"));
["health:all", "health:android", "health:ios-release"].forEach((scriptName) => {
  const script = packageJson.scripts?.[scriptName] || "";
  requireInSource(script, "npm run lint -- --quiet", `${scriptName} must keep lint as a release gate`);
  requireInSource(script, "npm run audit:review-findings", `${scriptName} must include review findings gate`);
});
requireInSource(packageJson.scripts?.["health:all"] || "", "npm run audit:structure", "health:all must include structure audit");
requireInSource(packageJson.scripts?.["health:ios-release"] || "", "npx expo export --platform ios", "health:ios-release must export iOS");

const deviceChecklistSource = read("scripts/check_device_checklist_contract.js");
requireInSource(deviceChecklistSource, "深色模式", "device checklist contract must cover Profile dark mode inventory");
requireInSource(deviceChecklistSource, "docs/active_feature_map.md", "device checklist must audit active feature map");

const activeFeatureMapSource = read("docs/active_feature_map.md");
requireInSource(activeFeatureMapSource, "深色模式", "active feature map must keep Profile dark mode inventory aligned");

const structureSource = read("scripts/check_structure_hotspots.js");
requireInSource(structureSource, "const HARD_LINE_LIMIT = 900;", "structure audit hard line limit changed unexpectedly");

const tidalTimelineLines = read("src/features/Schedule/components/TidalTimelinePane.js").split("\n").length;
if (tidalTimelineLines > 900) {
  failures.push(`TidalTimelinePane.js exceeds hard line limit (${tidalTimelineLines} > 900)`);
}

const standardSource = read("docs/contracts/review_findings_gate_standard.md");
[
  "Local-Day Date Integrity",
  "Release Lint Gate",
  "Device Checklist Contract",
  "Structural Hotspot Budget",
].forEach((snippet) =>
  requireInSource(standardSource, snippet, `review findings standard missing section: ${snippet}`),
);

if (failures.length > 0) {
  console.error("Review findings contract failed.");
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(
  "Review findings contract OK: local dates, lint release gates, device checklist, and structure budget are enforced.",
);
