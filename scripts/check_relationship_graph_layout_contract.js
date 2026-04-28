#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const graphHtmlPath = path.join(
  rootDir,
  "src/shared/components/charts/graphViewHtml.js",
);

const source = fs.readFileSync(graphHtmlPath, "utf8");

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const normalizeAngle = (angle) => {
  let nextAngle = angle;
  while (nextAngle > Math.PI) nextAngle -= Math.PI * 2;
  while (nextAngle < -Math.PI) nextAngle += Math.PI * 2;
  return nextAngle;
};

const angleOf = (node) => Math.atan2(node.y, node.x);
const angleDiff = (a, b) => Math.abs(normalizeAngle(a - b));

const createHarness = () => {
  const start = source.indexOf("const RINGS =");
  const end = source.indexOf("function createSimulation");

  assert(start !== -1, "Unable to find graph layout state block.");
  assert(end !== -1 && end > start, "Unable to find graph simulation block.");

  const layoutSource = source.slice(start, end);
  const factory = new Function(`
${layoutSource}
function createSimulation() {
  return {
    tick() {},
    restart() {},
    setAlpha() {},
  };
}
return {
  initGraph,
  getNodes: () => nodes.map((node) => ({ ...node })),
  getCamera: () => ({ camX, camY, camScale }),
  setCamera: (x, y, scale) => { camX = x; camY = y; camScale = scale; },
};
`);

  return factory();
};

const nodesById = (nodes) =>
  Object.fromEntries(nodes.map((node) => [String(node.id), node]));

const fullGraph = {
  nodes: [
    { id: "goal-1", title: "Goal", type: "goal" },
    { id: "thought-1", title: "Thought", type: "thought" },
    { id: "item-1", title: "Item", type: "item" },
    {
      id: "uncategorized-1",
      title: "Uncategorized",
      type: "item",
      isUncategorizedEmergent: true,
      uncategorizedProgress: 0.5,
    },
    { id: "thought-2", title: "Other", type: "thought" },
  ],
  links: [
    { source: "goal-1", target: "thought-1", relationKind: "plan_parent" },
    { source: "thought-1", target: "item-1", linkOrigin: "mention" },
  ],
};

const timeSliceGraph = {
  nodes: [
    { id: "goal-1", title: "Goal", type: "goal" },
    { id: "thought-1", title: "Thought", type: "thought" },
    {
      id: "uncategorized-1",
      title: "Uncategorized",
      type: "item",
      isUncategorizedEmergent: true,
      uncategorizedProgress: 0.5,
    },
    { id: "thought-2", title: "Other", type: "thought" },
  ],
  links: [
    { source: "goal-1", target: "thought-1", relationKind: "plan_parent" },
  ],
};

const harness = createHarness();
harness.initGraph(fullGraph);

const initial = nodesById(harness.getNodes());
assert(initial["goal-1"].ring === 40, "Planning node must stay in the core.");
assert(initial["thought-1"].ring === 120, "Thought node must stay on the first ring.");
assert(initial["item-1"].ring === 240, "Categorized item node must stay on the second ring.");
assert(
  initial["uncategorized-1"].ring > initial["item-1"].ring,
  "Uncategorized item node must stay on the third ring outside categorized items.",
);

const connectedSpread = Math.max(
  angleDiff(angleOf(initial["goal-1"]), angleOf(initial["thought-1"])),
  angleDiff(angleOf(initial["thought-1"]), angleOf(initial["item-1"])),
);
assert(
  connectedSpread < 0.1,
  `Connected nodes should share one angular sector. Spread=${connectedSpread}`,
);

const isolatedDiff = angleDiff(angleOf(initial["thought-1"]), angleOf(initial["thought-2"]));
assert(
  isolatedDiff > 1,
  `Disconnected components should occupy separate sectors. Diff=${isolatedDiff}`,
);

const itemAngleBefore = angleOf(initial["item-1"]);
harness.setCamera(24, -16, 1.7);
harness.initGraph(timeSliceGraph);

const cameraAfterSlice = harness.getCamera();
assert(cameraAfterSlice.camX === 24, "Time-slice refresh must not reset camera X.");
assert(cameraAfterSlice.camY === -16, "Time-slice refresh must not reset camera Y.");
assert(cameraAfterSlice.camScale === 1.7, "Time-slice refresh must not reset zoom.");

harness.initGraph(fullGraph);
const restored = nodesById(harness.getNodes());
const itemAngleAfter = angleOf(restored["item-1"]);
const reappearDiff = angleDiff(itemAngleBefore, itemAngleAfter);
assert(
  reappearDiff < 0.05,
  `Reappearing time-slice nodes should return to their cached angle. Diff=${reappearDiff}`,
);

console.log("Relationship graph layout contract passed.");
