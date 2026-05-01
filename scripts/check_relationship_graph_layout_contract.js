#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const graphHtmlPath = path.join(
  rootDir,
  "src/shared/components/charts/graphViewHtml.js",
);
const relationshipGraphSkillPath = path.join(
  rootDir,
  ".agents/skills/eng-relationship-graph/SKILL.md",
);

const source = fs.readFileSync(graphHtmlPath, "utf8");
const relationshipGraphSkill = fs.readFileSync(relationshipGraphSkillPath, "utf8");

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
const unwrapAround = (angle, center) => center + normalizeAngle(angle - center);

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

const fanOutGraph = {
  nodes: [
    { id: "thought-hub", title: "Hub", type: "thought" },
    { id: "item-a", title: "Item A", type: "item" },
    { id: "item-b", title: "Item B", type: "item" },
    { id: "item-c", title: "Item C", type: "item" },
    { id: "item-d", title: "Item D", type: "item" },
  ],
  links: ["item-a", "item-b", "item-c", "item-d"].map((itemId) => ({
    source: "thought-hub",
    target: itemId,
    linkOrigin: "mention",
  })),
};

[
  "COMPONENT_DENSE_RING_WEIGHT",
  "RING_DENSITY_ANGLE_STEP",
  "RING_MIN_ANGLE_GAP",
  "NEIGHBOR_ANGLE_WEIGHT",
  "CACHE_ANGLE_WEIGHT",
  "FAN_OUT_ANGLE_STEP",
  "spreadRingAngles",
  "getFanOutOffset",
].forEach((snippet) => {
  assert(source.includes(snippet), `Graph layout must keep anti-overlap layout primitive: ${snippet}`);
});
[
  "图谱初始布局防纠缠",
  "同源多边 fan-out",
  "环内最小角距",
  "缓存角度不得压过防纠缠结果",
].forEach((snippet) => {
  assert(
    relationshipGraphSkill.includes(snippet),
    `Relationship graph skill must document anti-overlap layout contract: ${snippet}`,
  );
});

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

const fanHarness = createHarness();
fanHarness.initGraph(fanOutGraph);
const fanOut = nodesById(fanHarness.getNodes());
const hubAngle = angleOf(fanOut["thought-hub"]);
const fanOutAngles = ["item-a", "item-b", "item-c", "item-d"]
  .map((id) => unwrapAround(angleOf(fanOut[id]), hubAngle))
  .sort((a, b) => a - b);
const fanOutSpan = fanOutAngles[fanOutAngles.length - 1] - fanOutAngles[0];
const fanOutMinGap = fanOutAngles
  .slice(1)
  .reduce((minGap, angle, index) => Math.min(minGap, angle - fanOutAngles[index]), Infinity);
const fanOutMaxDrift = Math.max(
  ...fanOutAngles.map((angle) => Math.abs(angle - hubAngle)),
);

assert(
  fanOutSpan > 0.3,
  `Same-source item links should fan out instead of collapsing onto one ray. Span=${fanOutSpan}`,
);
assert(
  fanOutMinGap > 0.055,
  `Same-ring fan-out nodes should keep a visible minimum angular gap. Gap=${fanOutMinGap}`,
);
assert(
  fanOutMaxDrift < 0.65,
  `Fan-out must reduce overlap without breaking the connected angular sector. Drift=${fanOutMaxDrift}`,
);

console.log("Relationship graph layout contract passed.");
