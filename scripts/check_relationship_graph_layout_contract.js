#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const graphHtmlPath = path.join(
  rootDir,
  "src/shared/components/charts/graphViewHtml.js",
);
const graphViewPath = path.join(
  rootDir,
  "src/shared/components/charts/GraphView.js",
);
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
const angleDiff = (a, b) => Math.abs(normalizeAngle(a - b));
const unwrapAround = (angle, center) => center + normalizeAngle(angle - center);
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

const createHarness = () => {
  const start = source.indexOf("const NODE_COLORS =");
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
  getRadius: (node) => getR(node),
  getRing: (node) => getRingRadius(node.type, node),
  getNodes: () => nodes.map((node) => ({ ...node })),
  getCamera: () => ({ camX, camY, camScale }),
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

const planningHierarchyGraph = {
  nodes: [
    { id: "goal-root", title: "Goal", type: "goal" },
    { id: "stage-a", title: "Stage A", type: "stage" },
    { id: "project-a1", title: "Project A1", type: "project" },
    { id: "project-a2", title: "Project A2", type: "project" },
    { id: "stage-b", title: "Stage B", type: "stage" },
    { id: "project-b1", title: "Project B1", type: "project" },
  ],
  links: [
    { source: "goal-root", target: "stage-a", relationKind: "stage_parent" },
    { source: "stage-a", target: "project-a1", relationKind: "stage_project" },
    { source: "stage-a", target: "project-a2", relationKind: "stage_project" },
    { source: "goal-root", target: "stage-b", relationKind: "stage_parent" },
    { source: "stage-b", target: "project-b1", relationKind: "stage_project" },
  ],
};

const crossRingOrderingGraph = {
  nodes: [
    { id: "goal-a", title: "A Goal", type: "goal" },
    { id: "goal-b", title: "B Goal", type: "goal" },
    { id: "thought-a", title: "A Thought", type: "thought" },
    { id: "thought-b", title: "B Thought", type: "thought" },
  ],
  links: [
    { source: "goal-a", target: "goal-b", relationKind: "related" },
    { source: "goal-a", target: "thought-b", relationKind: "mention" },
    { source: "goal-b", target: "thought-a", relationKind: "mention" },
  ],
};

[
  "COMPONENT_DENSE_RING_WEIGHT",
  "RING_DENSITY_ANGLE_STEP",
  "PLANNING_CORE_ANGLE_STEP",
  "RING_MIN_ANGLE_GAP",
  "NEIGHBOR_ANGLE_WEIGHT",
  "CROSS_RING_NEIGHBOR_WEIGHT",
  "CROSS_RING_CACHE_WEIGHT",
  "CROSS_RING_LAYOUT_TETHER",
  "CROSS_RING_POST_BLEND",
  "CROSS_RING_POST_MIN_DIFF",
  "PLANNING_HIERARCHY_NEIGHBOR_WEIGHT",
  "PLANNING_HIERARCHY_CACHE_WEIGHT",
  "PLANNING_HIERARCHY_LAYOUT_TETHER",
  "PLANNING_HIERARCHY_LINK_PULL",
  "PLANNING_HIERARCHY_RADIUS_JITTER",
  "CACHE_ANGLE_WEIGHT",
  "FAN_OUT_ANGLE_STEP",
  "NODE_COLORS",
  "getNodeColor",
  "NODE_R",
  "CATEGORY_LEVEL_1_R",
  "CATEGORY_LEVEL_2_R",
  "CATEGORY_LEVEL_3_R",
  "GOAL_R",
  "PROJECT_R",
  "STAGE_R",
  "CATEGORY_ROOT_RING_OFFSET",
  "category_depth",
  "getCategoryRingRadius",
  "OUTER_RING_UNIFORM_MIN_RADIUS",
  "OUTER_RING_UNIFORM_TETHER",
  "rebalanceOuterRings",
  "uniformRingAngle",
  "shortestGraphAngle",
  "HIERARCHY_RELATION_KINDS",
  "getHierarchyOrder",
  "orderRingNodes",
  "getNeighborAnchorAngle",
  "circularMeanAngle",
  "orderByNeighborAnchors",
  "applyPostOuterCrossRingAnchors",
  "usesNeighborOrder",
  "layoutAngle",
  "layoutTether",
  "ctx.lineTo",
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
  "规划核心同环节点优先按",
  "更大的核心角距",
  "软角度牵引",
  "核心层级顺序不得被布局缓存覆盖",
  "跨环节点必须先按已放置邻居的角度排序",
  "外层实体/分类环均匀化时必须保留原始锚点方向",
  "想法环还要反向参考外层连接点做二次轻锚定",
  "所有关系线统一使用直线",
  "禁止为了掩盖布局问题改成曲线",
  "既定原色板",
  "节点内部不得绘制无语义小圆点",
  "结构锚点小幅放大",
  "分类层级主要通过位置表达",
  "外层实体/分类环必须做全环均匀化",
  "未分类实体也归入实体环",
  "不再放到更外层",
].forEach((snippet) => {
  assert(
    relationshipGraphSkill.includes(snippet),
    `Relationship graph skill must document anti-overlap layout contract: ${snippet}`,
  );
});
[
  "#E07A5F",
  "#5C8EBC",
  "#8E9EAB",
  "#999999",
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
].forEach((markerSnippet) => {
  assert(!source.includes(markerSnippet), `Graph nodes must not keep non-semantic marker ${markerSnippet}.`);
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
const stageRadius = harness.getRadius({ id: "stage", type: "stage", connectionCount: 20 });
assert(goalRadius === 3.6, `Goal radius must be 3.6. Actual=${goalRadius}`);
assert(projectRadius === 3.2, `Project radius must be 3.2. Actual=${projectRadius}`);
assert(stageRadius === 3.4, `Stage radius must be 3.4. Actual=${stageRadius}`);

const parentCategoryRadius = harness.getRadius({
  id: "category-parent",
  type: "category",
  category_depth: 0,
  connectionCount: 1,
});
const childCategoryRadius = harness.getRadius({
  id: "category-child",
  type: "category",
  category_depth: 1,
  parent_id: "category-parent",
  connectionCount: 8,
});
assert(
  parentCategoryRadius === 3.6 && childCategoryRadius === 3.4 && parentCategoryRadius > childCategoryRadius && childCategoryRadius > sparseItemRadius,
  `First/second-level category headings should follow fixed hierarchy sizes. Parent=${parentCategoryRadius}, child=${childCategoryRadius}, item=${sparseItemRadius}`,
);
const sparseChildCategoryRadius = harness.getRadius({
  id: "category-child-sparse",
  type: "category",
  category_depth: 1,
  parent_id: "category-parent",
  connectionCount: 0,
});
assert(
  sparseChildCategoryRadius === childCategoryRadius,
  `Category radius must be based on depth, not connection count. Sparse child=${sparseChildCategoryRadius}, dense child=${childCategoryRadius}`,
);
const thirdLevelCategoryRadius = harness.getRadius({
  id: "category-third",
  type: "category",
  category_depth: 2,
  parent_id: "category-child",
  connectionCount: 20,
});
assert(
  thirdLevelCategoryRadius === 3.2,
  `Third-level category headings should use radius 3.2. Third=${thirdLevelCategoryRadius}`,
);
const deeperCategoryRadius = harness.getRadius({
  id: "category-deeper",
  type: "category",
  category_depth: 3,
  parent_id: "category-third",
  connectionCount: 20,
});
assert(
  deeperCategoryRadius === sparseItemRadius,
  `Deeper categories should fall back to the base node radius. Deep=${deeperCategoryRadius}, item=${sparseItemRadius}`,
);
const rootCategoryRing = harness.getRing({
  id: "category-parent",
  type: "category",
  category_depth: 0,
});
const childCategoryRing = harness.getRing({
  id: "category-child",
  type: "category",
  category_depth: 1,
  parent_id: "category-parent",
});
const entityRing = harness.getRing({
  id: "item",
  type: "item",
});
assert(
  rootCategoryRing > childCategoryRing && childCategoryRing > entityRing,
  `Category hierarchy should be expressed by radial position. Root=${rootCategoryRing}, child=${childCategoryRing}, entity=${entityRing}`,
);

harness.initGraph(fullGraph);

const initial = nodesById(harness.getNodes());
assert(initial["goal-1"].ring === 40, "Planning node must stay in the core.");
assert(initial["thought-1"].ring === 120, "Thought node must stay on the first ring.");
assert(initial["item-1"].ring === 240, "Categorized item node must stay on the second ring.");
assert(
  initial["uncategorized-1"].ring === initial["item-1"].ring,
  "Uncategorized item node must stay on the same entity ring as categorized items.",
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
assert(
  fanOutSpan > Math.PI * 1.4,
  `Outer item links should spread across the full ring instead of collapsing into one arc. Span=${fanOutSpan}`,
);
assert(
  fanOutMinGap > 0.8,
  `Outer-ring nodes should keep an even angular gap. Gap=${fanOutMinGap}`,
);

const crossRingHarness = createHarness();
crossRingHarness.initGraph(crossRingOrderingGraph);
const crossRingLinks = crossRingOrderingGraph.links.filter((link) => link.relationKind === "mention");
assert(
  countLinkCrossings(crossRingHarness.getNodes(), crossRingLinks) === 0,
  "Cross-ring nodes should follow connected inner-ring angles to avoid avoidable straight-line crossings.",
);

const hierarchyHarness = createHarness();
hierarchyHarness.initGraph(planningHierarchyGraph);
const hierarchyNodes = nodesById(hierarchyHarness.getNodes());
const stageAAngle = angleOf(hierarchyNodes["stage-a"]);
const stageBAngle = angleOf(hierarchyNodes["stage-b"]);
const projectA1ToStageA = angleDiff(angleOf(hierarchyNodes["project-a1"]), stageAAngle);
const projectA2ToStageA = angleDiff(angleOf(hierarchyNodes["project-a2"]), stageAAngle);
const projectA1ToStageB = angleDiff(angleOf(hierarchyNodes["project-a1"]), stageBAngle);
const projectA2ToStageB = angleDiff(angleOf(hierarchyNodes["project-a2"]), stageBAngle);
assert(
  projectA1ToStageA < projectA1ToStageB && projectA2ToStageA < projectA2ToStageB,
  "Planning hierarchy children should stay closer to their own stage than to sibling stages.",
);
assert(
  countLinkCrossings(hierarchyHarness.getNodes(), planningHierarchyGraph.links) === 0,
  "Initial planning hierarchy layout should avoid avoidable straight-line crossings.",
);

const runtimeHarness = createRuntimeHarness();
runtimeHarness.initGraph(fanOutGraph);
runtimeHarness.tick();
const runtimeNodes = runtimeHarness.getNodes();
assert(
  runtimeNodes.every((node) => Number.isFinite(node.x) && Number.isFinite(node.y)),
  "Graph runtime simulation tick must keep node coordinates finite.",
);

const hierarchyRuntimeHarness = createRuntimeHarness();
hierarchyRuntimeHarness.initGraph(planningHierarchyGraph);
for (let i = 0; i < 80; i += 1) {
  hierarchyRuntimeHarness.tick();
}
const settledHierarchyNodes = hierarchyRuntimeHarness.getNodes();
assert(
  countLinkCrossings(settledHierarchyNodes, planningHierarchyGraph.links) === 0,
  "Planning hierarchy force simulation should preserve the non-crossing straight-line order.",
);

const crossRingRuntimeHarness = createRuntimeHarness();
crossRingRuntimeHarness.initGraph(crossRingOrderingGraph);
for (let i = 0; i < 80; i += 1) {
  crossRingRuntimeHarness.tick();
}
assert(
  countLinkCrossings(crossRingRuntimeHarness.getNodes(), crossRingLinks) === 0,
  "Cross-ring force simulation should preserve connected-angle ordering for straight lines.",
);

console.log("Relationship graph layout contract passed.");
