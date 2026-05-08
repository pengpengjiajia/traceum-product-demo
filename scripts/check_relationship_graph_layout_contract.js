#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const graphHtmlPath = path.join(rootDir, "src/shared/components/charts/graphViewHtml.js");
const graphViewPath = path.join(rootDir, "src/shared/components/charts/GraphView.js");
const relationshipGraphSkillPath = path.join(
  rootDir,
  ".agents/skills/eng-relationship-graph/SKILL.md",
);

const source = fs.readFileSync(graphHtmlPath, "utf8");
const graphViewSource = fs.readFileSync(graphViewPath, "utf8");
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
const radiusOf = (node) => Math.sqrt(node.x * node.x + node.y * node.y);
const angleDiff = (a, b) => Math.abs(normalizeAngle(a - b));
const nodesById = (nodes) =>
  Object.fromEntries(nodes.map((node) => [String(node.id), node]));
const maxNodeMovement = (before, after) => {
  const byId = nodesById(after);
  return Math.max(
    ...before.map((node) => {
      const next = byId[String(node.id)];
      if (!next) return 0;
      return Math.hypot(next.x - node.x, next.y - node.y);
    }),
  );
};
const getCircularGaps = (ringNodes) => {
  const angles = ringNodes
    .map(angleOf)
    .map((angle) => (angle < 0 ? angle + Math.PI * 2 : angle))
    .sort((a, b) => a - b);
  return angles.map((angle, index) => {
    const next = angles[(index + 1) % angles.length];
    return index === angles.length - 1
      ? next + Math.PI * 2 - angle
      : next - angle;
  });
};
const assertRingIsUniform = (nodes, label, maxGap, minGap) => {
  const gaps = getCircularGaps(nodes);
  assert(gaps.length === nodes.length, `${label} should expose every node gap.`);
  assert(
    Math.max(...gaps) < maxGap && Math.min(...gaps) > minGap,
    `${label} must stay full-circle uniform. Gaps=${gaps.join(",")}`,
  );
};
const assertRingHasNaturalBand = (nodes, label, minRange) => {
  const radii = nodes.map(radiusOf);
  const radiusRange = Math.max(...radii) - Math.min(...radii);
  assert(
    radiusRange > minRange,
    `${label} must render as a natural band, not a geometric circle. Radius range=${radiusRange}`,
  );
};
const segmentDirection = (a, b, c) =>
  (c.x - a.x) * (b.y - a.y) - (b.x - a.x) * (c.y - a.y);
const segmentsCross = (a, b, c, d) => {
  const d1 = segmentDirection(c, d, a);
  const d2 = segmentDirection(c, d, b);
  const d3 = segmentDirection(a, b, c);
  const d4 = segmentDirection(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
};
const countLinkCrossings = (nodes, links) => {
  const byId = nodesById(nodes);
  let count = 0;
  for (let i = 0; i < links.length; i += 1) {
    for (let j = i + 1; j < links.length; j += 1) {
      const first = links[i];
      const second = links[j];
      const firstIds = [String(first.source), String(first.target)];
      const secondIds = [String(second.source), String(second.target)];
      if (firstIds.some((id) => secondIds.includes(id))) continue;
      if (
        segmentsCross(
          byId[firstIds[0]],
          byId[firstIds[1]],
          byId[secondIds[0]],
          byId[secondIds[1]],
        )
      ) {
        count += 1;
      }
    }
  }
  return count;
};
const projectPointToSegment = (point, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (!Number.isFinite(lenSq) || lenSq <= 0.0001) {
    return { distance: Infinity, t: 0 };
  }
  const rawT = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const closestX = a.x + dx * t;
  const closestY = a.y + dy * t;
  const distX = point.x - closestX;
  const distY = point.y - closestY;
  return {
    distance: Math.sqrt(distX * distX + distY * distY),
    t,
  };
};
const countLinkNodeIntrusions = (nodes, links, minClearance = 15) => {
  const byId = nodesById(nodes);
  let count = 0;
  for (const link of links) {
    const sourceId = String(link.source);
    const targetId = String(link.target);
    const source = byId[sourceId];
    const target = byId[targetId];
    if (!source || !target) continue;

    for (const node of nodes) {
      const nodeId = String(node.id);
      if (nodeId === sourceId || nodeId === targetId) continue;
      const projected = projectPointToSegment(node, source, target);
      if (projected.t > 0.08 && projected.t < 0.92 && projected.distance < minClearance) {
        count += 1;
      }
    }
  }
  return count;
};

const createHarness = () => {
  const start = source.indexOf("const NODE_COLORS =");
  const end = source.indexOf("function createSimulation");

  assert(start !== -1, "Unable to find graph layout state block.");
  assert(end !== -1 && end > start, "Unable to find graph simulation block.");

  const layoutSource = source.slice(start, end);
  const factory = new Function(`
${layoutSource}
const alphaCalls = [];
let tickCalls = 0;
function createSimulation() {
  return {
    tick() { tickCalls += 1; },
    restart() {},
    setAlpha(alpha) { alphaCalls.push(alpha); },
  };
}
return {
  initGraph,
  getRadius: (node) => getR(node),
  getRing: (node) => getRingRadius(node.type, node),
  getNodes: () => nodes.map((node) => ({ ...node })),
  getCamera: () => ({ camX, camY, camScale }),
  getAlphaCalls: () => alphaCalls.slice(),
  getTickCalls: () => tickCalls,
  setCamera: (x, y, scale) => { camX = x; camY = y; camScale = scale; },
};
`);

  return factory();
};

const createRuntimeHarness = () => {
  const start = source.indexOf("const NODE_COLORS =");
  const end = source.indexOf("const darkMode =");

  assert(start !== -1, "Unable to find graph runtime state block.");
  assert(end !== -1 && end > start, "Unable to find graph draw block boundary.");

  const runtimeSource = source.slice(start, end);
  const factory = new Function(`
${runtimeSource}
return {
  initGraph,
  tick: () => sim.tick(),
  getNodes: () => nodes.map((node) => ({ ...node })),
  getRenderNodes: (timeMs) => nodes.map((node) => ({ ...node, ...getRenderNodePosition(node, timeMs) })),
};
`);

  return factory();
};

[
  "RING_START_ANGLE",
  "RING_UNIFORM_TETHER",
  "GRAPH_INITIAL_SETTLE_ALPHA",
  "GRAPH_INITIAL_SETTLE_TICKS",
  "GRAPH_REFRESH_SETTLE_ALPHA",
  "GRAPH_REFRESH_SETTLE_TICKS",
  "GRAPH_ENTRY_ALPHA",
  "GRAPH_REFRESH_ALPHA",
  "GRAPH_DRAG_RESTART_ALPHA",
  "getNaturalSlotPlacement",
  "getRenderNodePosition",
  "angleJitter",
  "radiusJitter",
  "restRing",
  "settleSimulation",
  "sim.setAlpha(graphAlpha)",
  "let alpha = 0",
  "diff * 0.15 * alpha",
  "(minDist - d) / d * 0.5 * alpha",
  "(minD - d) / d * 0.3 * alpha",
  "SAME_RING_LINK_PULL = 0",
  "PLANNING_HIERARCHY_LINK_PULL",
  "CROSS_RING_LINK_PULL",
  "LAYOUT_EDGE_LENGTH_WEIGHT",
  "LAYOUT_CROSSING_PENALTY",
  "LAYOUT_NODE_INTRUSION_PENALTY",
  "NODE_COLORS",
  "getNodeColor",
  "NODE_R",
  "GOAL_R",
  "PROJECT_R",
  "getRingRadius",
  "getHierarchyOrder",
  "getStableRingOrder",
  "getRingOrder",
  "getRingStartAngle",
  "getNearestSlotIndex",
  "buildCandidateSwapPairs",
  "getLayoutCost",
  "getLinkNodeIntrusionCost",
  "optimizeRingOrders",
  "segmentsCross",
  "projectPointToSegment",
  "uniformRingAngle",
  "shortestGraphAngle",
  "renderNodeMap",
  "ctx.lineTo",
].forEach((snippet) => {
  assert(source.includes(snippet), `Graph layout must keep uniform-ring primitive: ${snippet}`);
});

[
  "图谱初始布局防纠缠",
  "所有真实节点在各自环带内保持全圆方向均匀",
  "环是语义环带，不是可见几何圆圈",
  "禁止首屏出现规整同心圆",
  "预结算后的自然分散环带",
  "受控的自然漂动过程",
  "固定环槽位",
  "边长、交叉和线穿节点",
  "禁止入场散开动画",
  "不使用隐藏容器聚类或连通分量扇区",
  "真实连接只能作为弱力模拟参考",
  "所有关系线统一使用直线",
  "禁止为了掩盖布局问题改成曲线",
  "既定原色板",
  "节点内部不得绘制无语义小圆点",
  "结构容器节点不得进入图谱",
  "隐藏容器不做聚类牵引",
  "所有可见环全圆方向均匀",
  "未分类实体也归入实体环",
].forEach((snippet) => {
  assert(
    relationshipGraphSkill.includes(snippet),
    `Relationship graph skill must document uniform non-cluster layout contract: ${snippet}`,
  );
});

[
  "#2C7BAF",
  "#5EA0CB",
  "#92C2E0",
  "#B5C5CD",
  "#CCD5DA",
  "#AAAAAA",
].forEach((paletteColor) => {
  assert(source.includes(paletteColor), `Graph node palette must keep established color ${paletteColor}.`);
});

[
  "highlight:",
  "visual.highlight",
  "ctx.strokeStyle = visual.stroke",
  "CATEGORY_CONNECTION_BOOST",
  "connectionCount || 0) *",
  "connectionCount > 0 ?",
  "uniformRingRadius",
  "Math.cos(n.uniformRingAngle)",
  "quadraticCurveTo",
  "bezierCurveTo",
  "drawLinkPath",
  "uncategorizedThird",
  "uncategorizedProgress || 0) * 90",
  "CLUSTER_GROUP_GAP_RATIO",
  "clusterKey",
  "graph_cluster_key",
  "orderBucketByClusters",
  "rebalanceClusteredThoughtRings",
  "applyPostOuterCrossRingAnchors",
  "OUTER_RING_UNIFORM_MIN_RADIUS",
  "COMPONENT_DENSE_RING_WEIGHT",
  "COMPONENT_SECTOR",
  "RING_SPAN_RATIO",
  "RING_DENSITY_ANGLE_STEP",
  "NEIGHBOR_ANGLE_WEIGHT",
  "CROSS_RING_NEIGHBOR_WEIGHT",
  "CROSS_RING_CACHE_WEIGHT",
  "CROSS_RING_LAYOUT_TETHER",
  "buildComponents",
  "bfsOrder",
  "orderByNeighborAnchors",
  "getFanOutOffset",
  "spreadRingAngles",
  "layoutAngle",
  "layoutTether",
  "LINK_NODE_CLEARANCE",
  "separateLinkNodeOverlaps",
  "applyLinkNodeClearanceForce",
  "layoutCache",
  "getCachedAngle",
  "rebalanceUniformRings",
  "let alpha = 1",
  "sim.setAlpha(0.35)",
].forEach((markerSnippet) => {
  assert(!source.includes(markerSnippet), `Graph nodes must not keep clustering/marker primitive ${markerSnippet}.`);
});

[
  "parent_id",
  "stage_id",
  "category_depth",
  "categoryDepth",
].forEach((nodeField) => {
  assert(
    graphViewSource.includes(nodeField),
    `GraphView must preserve graph node layout field in WebView payload: ${nodeField}`,
  );
});

const harness = createHarness();
const sparseItemRadius = harness.getRadius({
  id: "item-sparse",
  type: "item",
  connectionCount: 0,
});
const denseItemRadius = harness.getRadius({
  id: "item-dense",
  type: "item",
  connectionCount: 20,
});
assert(
  sparseItemRadius === denseItemRadius,
  `Item radius must not grow with connection count. Sparse=${sparseItemRadius}, dense=${denseItemRadius}`,
);
const goalRadius = harness.getRadius({ id: "goal", type: "goal", connectionCount: 20 });
const projectRadius = harness.getRadius({ id: "project", type: "project", connectionCount: 20 });
const habitRadius = harness.getRadius({ id: "habit", type: "habit", connectionCount: 20 });
assert(goalRadius === 4.2, `Goal radius must be 4.2. Actual=${goalRadius}`);
assert(projectRadius === 3.2, `Project radius must be 3.2. Actual=${projectRadius}`);
assert(habitRadius === sparseItemRadius, `Habit/action radius must stay base-sized. Actual=${habitRadius}`);

const fullGraph = {
  nodes: [
    { id: "goal-1", title: "Goal", type: "goal" },
    { id: "project-1", title: "Project", type: "project", parent_id: "goal-1" },
    { id: "habit-1", title: "Action", type: "habit", parent_id: "project-1" },
    { id: "thought-1", title: "Thought", type: "thought" },
    { id: "thought-2", title: "Other", type: "thought" },
    { id: "item-1", title: "Item", type: "item" },
    { id: "uncategorized-1", title: "Uncategorized", type: "item" },
  ],
  links: [
    { source: "goal-1", target: "project-1", relationKind: "plan_parent" },
    { source: "project-1", target: "habit-1", relationKind: "plan_parent" },
    { source: "thought-1", target: "item-1", linkOrigin: "mention" },
  ],
};

harness.initGraph(fullGraph);
const alphaCalls = harness.getAlphaCalls();
assert(
  alphaCalls[0] >= 0.35 && alphaCalls[0] <= 0.5,
  `Initial graph must pre-settle offscreen before first paint. Actual pre-settle alpha=${alphaCalls[0]}`,
);
assert(
  alphaCalls[1] >= 0.16 && alphaCalls[1] <= 0.28,
  `Initial graph entry alpha must keep a natural controlled drift after pre-settle. Actual=${alphaCalls[1]}`,
);
assert(
  harness.getTickCalls() >= 24,
  `Initial graph must run enough offscreen pre-settle ticks before first paint. Actual=${harness.getTickCalls()}`,
);
const initial = nodesById(harness.getNodes());
assert(initial["goal-1"].ring === 22, "Planning goal node must stay in the core ring.");
assert(initial["thought-1"].ring === 125, "Thought node must stay on the first ring.");
assert(initial["item-1"].ring === 160, "Categorized item node must stay on the entity ring.");
assert(
  initial["uncategorized-1"].ring === initial["item-1"].ring,
  "Uncategorized item node must stay on the same entity ring as categorized items.",
);
assert(
  angleDiff(angleOf(initial["thought-1"]), angleOf(initial["thought-2"])) > 2.8,
  "Thought ring should spread across the full circle instead of clustering by component.",
);
assert(
  angleDiff(angleOf(initial["item-1"]), angleOf(initial["uncategorized-1"])) > 2.8,
  "Entity ring should spread across the full circle instead of clustering by component.",
);

const itemAngleBefore = angleOf(initial["item-1"]);
harness.setCamera(24, -16, 1.7);
harness.initGraph({
  nodes: fullGraph.nodes.filter((node) => node.id !== "item-1"),
  links: fullGraph.links.filter((link) => link.target !== "item-1"),
});
const refreshedAlphaCalls = harness.getAlphaCalls();
assert(
  refreshedAlphaCalls[3] >= 0.1 && refreshedAlphaCalls[3] <= 0.18,
  `Graph refresh alpha must keep controlled drift without scatter on timeline updates. Actual=${refreshedAlphaCalls[3]}`,
);
const cameraAfterSlice = harness.getCamera();
assert(cameraAfterSlice.camX === 24, "Time-slice refresh must not reset camera X.");
assert(cameraAfterSlice.camY === -16, "Time-slice refresh must not reset camera Y.");
assert(cameraAfterSlice.camScale === 1.7, "Time-slice refresh must not reset zoom.");
harness.initGraph(fullGraph);
const restored = nodesById(harness.getNodes());
assert(
  angleDiff(itemAngleBefore, angleOf(restored["item-1"])) < 0.05,
  "Reappearing time-slice nodes should return to their deterministic uniform angle.",
);

const sameRingUniformGraph = {
  nodes: Array.from({ length: 24 }, (_, index) => ({
    id: `thought-${index}`,
    title: `Thought ${index}`,
    type: "thought",
  })),
  links: Array.from({ length: 23 }, (_, index) => ({
    source: `thought-${index}`,
    target: `thought-${index + 1}`,
    relationKind: "mention",
  })),
};
const sameRingHarness = createHarness();
sameRingHarness.initGraph(sameRingUniformGraph);
assertRingIsUniform(sameRingHarness.getNodes(), "Initial thought ring", 0.48, 0.08);
assertRingHasNaturalBand(sameRingHarness.getNodes(), "Initial thought ring", 16);

const itemFanGraph = {
  nodes: [
    { id: "thought-hub", title: "Hub", type: "thought" },
    ...Array.from({ length: 18 }, (_, index) => ({
      id: `item-${index}`,
      title: `Item ${index}`,
      type: "item",
    })),
  ],
  links: Array.from({ length: 18 }, (_, index) => ({
    source: "thought-hub",
    target: `item-${index}`,
    linkOrigin: "mention",
  })),
};
const itemHarness = createHarness();
itemHarness.initGraph(itemFanGraph);
assertRingIsUniform(
  itemHarness.getNodes().filter((node) => node.type === "item"),
  "Initial entity ring",
  0.78,
  0.08,
);
assertRingHasNaturalBand(
  itemHarness.getNodes().filter((node) => node.type === "item"),
  "Initial entity ring",
  24,
);

const crossRingDistanceGraph = {
  nodes: [
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `distance-thought-${index}`,
      title: `Thought ${String(index).padStart(2, "0")}`,
      type: "thought",
    })),
    ...Array.from({ length: 12 }, (_, index) => ({
      id: `distance-item-${index}`,
      title: `Item ${String(index).padStart(2, "0")}`,
      type: "item",
    })),
  ],
  links: [
    {
      source: "distance-thought-0",
      target: "distance-item-6",
      linkOrigin: "mention",
    },
  ],
};
const distanceHarness = createHarness();
distanceHarness.initGraph(crossRingDistanceGraph);
const distanceNodes = nodesById(distanceHarness.getNodes());
assert(
  angleDiff(angleOf(distanceNodes["distance-thought-0"]), angleOf(distanceNodes["distance-item-6"])) < 0.55,
  "Connected cross-ring nodes should swap into nearby slots instead of leaving a long radial-crossing line.",
);

const crossingGraph = {
  nodes: [
    { id: "cross-thought-0", title: "Thought 00", type: "thought" },
    { id: "cross-thought-1", title: "Thought 01", type: "thought" },
    { id: "cross-item-0", title: "Item 00", type: "item" },
    { id: "cross-item-1", title: "Item 01", type: "item" },
  ],
  links: [
    { source: "cross-thought-0", target: "cross-item-1", linkOrigin: "mention" },
    { source: "cross-thought-1", target: "cross-item-0", linkOrigin: "mention" },
  ],
};
const crossingHarness = createHarness();
crossingHarness.initGraph(crossingGraph);
assert(
  countLinkCrossings(crossingHarness.getNodes(), crossingGraph.links) === 0,
  "Layout slot optimization should remove avoidable straight-line crossings.",
);

const intrusionGraph = {
  nodes: [
    { id: "intrusion-goal", title: "Goal", type: "goal" },
    { id: "intrusion-thought", title: "Thought 00", type: "thought" },
    ...Array.from({ length: 8 }, (_, index) => ({
      id: `intrusion-item-${index}`,
      title: `Item ${String(index).padStart(2, "0")}`,
      type: "item",
    })),
  ],
  links: [
    { source: "intrusion-goal", target: "intrusion-item-0", relationKind: "mention" },
  ],
};
const intrusionHarness = createHarness();
intrusionHarness.initGraph(intrusionGraph);
assert(
  countLinkNodeIntrusions(intrusionHarness.getNodes(), intrusionGraph.links) === 0,
  "Layout slot optimization should avoid drawing a link through a non-endpoint node.",
);

const runtimeHarness = createRuntimeHarness();
runtimeHarness.initGraph(sameRingUniformGraph);
const entryDriftStart = runtimeHarness.getRenderNodes(0);
for (let i = 0; i < 6; i += 1) {
  runtimeHarness.tick();
}
const entryDriftMovement = maxNodeMovement(entryDriftStart, runtimeHarness.getRenderNodes(750));
assert(
  entryDriftMovement > 0.6 && entryDriftMovement < 12,
  `Graph entry should keep controlled natural drift, not stay static or scatter. Movement=${entryDriftMovement}`,
);
for (let i = 0; i < 80; i += 1) {
  runtimeHarness.tick();
}
const settledThoughts = runtimeHarness.getNodes();
assert(
  settledThoughts.every((node) => Number.isFinite(node.x) && Number.isFinite(node.y)),
  "Graph runtime simulation tick must keep node coordinates finite.",
);
assertRingIsUniform(settledThoughts, "Settled thought ring", 0.7, 0.08);

const itemRuntimeHarness = createRuntimeHarness();
itemRuntimeHarness.initGraph(itemFanGraph);
for (let i = 0; i < 80; i += 1) {
  itemRuntimeHarness.tick();
}
assertRingIsUniform(
  itemRuntimeHarness.getNodes().filter((node) => node.type === "item"),
  "Settled entity ring",
  0.8,
  0.06,
);

console.log("Relationship graph layout contract passed.");
