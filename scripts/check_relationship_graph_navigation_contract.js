#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const searchRoots = ["src"];
const graphNavigationPath = path.join(
  rootDir,
  "src/features/Schedule/hooks/useGraphNodeNavigation.js",
);
const overlayGesturePath = path.join(
  rootDir,
  "src/features/Schedule/hooks/useOverlayGesture.js",
);
const relationshipGraphSkillPath = path.join(
  rootDir,
  ".agents/skills/eng-relationship-graph/SKILL.md",
);

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const walk = (dir, files = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, files);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
};

const files = searchRoots.flatMap((root) => walk(path.join(rootDir, root)));
const graphNavigationSource = fs.readFileSync(graphNavigationPath, "utf8");
const overlayGestureSource = fs.readFileSync(overlayGesturePath, "utf8");
const relationshipGraphSkill = fs.readFileSync(relationshipGraphSkillPath, "utf8");
const failures = [];

for (const file of files) {
  const source = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  if (!source.includes("GraphView")) continue;

  const graphViewTags = source.match(/<GraphView\b[\s\S]*?\/>/g) || [];
  graphViewTags.forEach((tag) => {
    if (!/\bonNodePress\s*=/.test(tag)) {
      failures.push(`${path.relative(rootDir, file)}: GraphView missing onNodePress`);
    }
  });
}

assert(
  failures.length === 0,
  `Every relationship GraphView must provide node navigation.\n${failures.join("\n")}`,
);

assert(
  graphNavigationSource.includes('source: "relationshipGraph"') &&
    graphNavigationSource.includes("returnToGraph: true"),
  "Graph node stack navigation must preserve relationship-graph source params.",
);
assert(
  graphNavigationSource.includes("navigation?.getParent?.()") &&
    graphNavigationSource.includes("stackNavigation.push(screenName, withGraphSourceParams(params))"),
  "Graph node navigation must push stack details through the nearest stack so Back returns to the graph context.",
);
assert(
  !graphNavigationSource.includes("onBeforeNavigate?.()") &&
    !overlayGestureSource.includes("onBeforeNavigate: handleCloseGraph"),
  "Graph node navigation must not close GraphOverlay before opening a detail page.",
);
assert(
  relationshipGraphSkill.includes("图谱来源返回图谱") &&
    relationshipGraphSkill.includes('source: "relationshipGraph"') &&
    relationshipGraphSkill.includes("returnToGraph: true"),
  "Relationship graph skill must document graph-origin back behavior.",
);

console.log("Relationship graph navigation contract passed.");
