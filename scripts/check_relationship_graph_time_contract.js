#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");
const graphOverlayPath = path.join(
  rootDir,
  "src/features/Schedule/components/GraphOverlay.js",
);
const graphDataPath = path.join(rootDir, "src/shared/database/graphData.js");
const graphDataHelpersPath = path.join(
  rootDir,
  "src/shared/database/graphData.helpers.ts",
);
const graphTimelinePath = path.join(
  rootDir,
  "src/shared/components/charts/GraphTimeline.js",
);
const itemLifecyclePath = path.join(
  rootDir,
  "src/shared/database/items/itemLifecycle.js",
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

const graphOverlay = fs.readFileSync(graphOverlayPath, "utf8");
const graphData = fs.readFileSync(graphDataPath, "utf8");
const graphDataHelpers = fs.readFileSync(graphDataHelpersPath, "utf8");
const graphTimeline = fs.readFileSync(graphTimelinePath, "utf8");
const itemLifecycle = fs.readFileSync(itemLifecyclePath, "utf8");
const relationshipGraphSkill = fs.readFileSync(relationshipGraphSkillPath, "utf8");

assert(
  graphOverlay.includes("const snapshotTime = timelineReady && rangeEnd"),
  "GraphOverlay must use the range end as the point-in-time lifecycle snapshot.",
);
assert(
  graphOverlay.includes("createdAt > snapshotTime"),
  "GraphOverlay must keep nodes created before the current graph time.",
);
assert(
  graphOverlay.includes("snapshotTime >= endedAt"),
  "GraphOverlay must hide old items after their farewell/end time.",
);
assert(
  graphOverlay.includes("linkCreatedAt > snapshotTime"),
  "GraphOverlay must hide links that did not exist at the current graph time.",
);
assert(
  !graphOverlay.includes("if (isFullRange) return initialGraphData"),
  "GraphOverlay must not render the full historical union as the default graph.",
);

assert(
  graphOverlay.includes("GRAPH_TIME_MIN_VALID_MS"),
  "GraphOverlay must ignore placeholder epoch timestamps such as 1970.01.01.",
);
assert(
  graphOverlay.includes("startTime={rangeStart}") &&
    graphOverlay.includes("endTime={rangeEnd}") &&
    graphOverlay.includes("onRangeChange={handleRangeChange}"),
  "GraphOverlay must pass the two-ended range into GraphTimeline.",
);
assert(
  graphOverlay.includes("getGraphData, getGraphTimeRange") &&
    graphOverlay.includes("fallbackGraphData") &&
    graphOverlay.includes("await getGraphData()") &&
    graphOverlay.includes("setFallbackGraphData(nextGraphData)") &&
    graphOverlay.includes("fallbackGraphData || initialGraphData"),
  "GraphOverlay must fetch graph data itself when the parent-provided graphData is still empty at open time.",
);
assert(
  graphOverlay.includes("hasUserAdjustedRange") &&
    graphOverlay.includes("setHasUserAdjustedRange(true)") &&
    graphOverlay.includes("filteredNodes.length === 0") &&
    graphOverlay.includes("return graphData"),
  "GraphOverlay must avoid opening to a blank graph when default time filtering unexpectedly removes every original node.",
);
assert(
  graphOverlay.includes("COLLAPSED_TIMELINE_DASH_CENTER_OFFSET = 24") &&
    graphOverlay.includes(
      "CLOSE_BUTTON_TOP_OFFSET = COLLAPSED_TIMELINE_DASH_CENTER_OFFSET - GLASS_CONTROL.size / 2",
    ),
  "GraphOverlay close button should align with the collapsed timeline dash.",
);
assert(
  graphOverlay.includes("CLOSE_BUTTON_Z_INDEX = 90") &&
    graphOverlay.includes("zIndex: CLOSE_BUTTON_Z_INDEX") &&
    graphOverlay.includes("elevation: CLOSE_BUTTON_Z_INDEX"),
  "GraphOverlay close button must sit above GraphTimeline and GraphView/WebView touch layers.",
);
assert(
  graphOverlay.includes("hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}"),
  "GraphOverlay close button must keep a forgiving tap target.",
);
assert(
  graphTimeline.includes("startTime") &&
    graphTimeline.includes("endTime") &&
    graphTimeline.includes("onRangeChange"),
  "GraphTimeline must expose a two-ended range selector contract.",
);
assert(
  !graphTimeline.includes("valueTime") && !graphTimeline.includes("onTimeChange"),
  "GraphTimeline must not keep the single-cursor API.",
);
assert(
  graphTimeline.includes("DOT_HIT = 56"),
  "GraphTimeline must keep a large touch target for easy dragging.",
);
assert(
  graphTimeline.includes("HANDLE_HIT_RADIUS = DOT_HIT / 2"),
  "GraphTimeline must reserve handle-only drag zones instead of making the full track a drag target.",
);
assert(
  graphTimeline.includes("TAP_MOVE_THRESHOLD = 5") &&
    graphTimeline.includes("Math.hypot(gs.dx, gs.dy) > TAP_MOVE_THRESHOLD"),
  "GraphTimeline must guard blank-track collapse with a 5px tap-vs-drag threshold.",
);
assert(
  graphTimeline.includes('dragType.current = "collapse"') &&
    graphTimeline.includes("collapseTimeline();"),
  "GraphTimeline blank-track taps must collapse the timeline instead of moving the nearest handle.",
);
assert(
  graphTimeline.includes("labelsOverlap"),
  "GraphTimeline must avoid overlapping date labels when the handles are close.",
);
assert(
  graphDataHelpers.includes("GRAPH_TIME_MIN_VALID_MS"),
  "graphData helpers must define the minimum valid graph timestamp floor.",
);
assert(
  graphDataHelpers.includes("normalizeGraphTimestamp"),
  "graphData helpers must expose the shared graph timestamp normalizer.",
);
assert(
  graphData.includes("const nodeTimeQueries"),
  "getGraphTimeRange must derive its left edge from node timestamps.",
);
assert(
  graphData.includes("recordNodeTime(row?.created_at)"),
  "getGraphTimeRange must scan actual node created_at values instead of raw SQL MIN placeholders.",
);
assert(
  graphData.includes("const eventTimeQueries"),
  "getGraphTimeRange must include relationship creation times.",
);
assert(
  !graphData.includes("SELECT MIN(created_at) as mn"),
  "getGraphTimeRange must not use raw MIN(created_at), because 0/epoch placeholders corrupt the left edge.",
);
assert(
  graphData.includes("parseEndedAtFromBasicProperties"),
  "getGraphTimeRange must include parsed item farewell times.",
);
assert(
  !graphData.includes("maxTime = Math.max(maxTime, Date.now())"),
  "getGraphTimeRange maxTime should be the latest valid graph timestamp, not wall-clock now.",
);
assert(
  graphData.includes("COALESCE(type, 'thought') = 'thought'") &&
    graphData.includes("type IN ('goal', 'project', 'habit')"),
  "getGraphData must only emit visible thought/plan content nodes, excluding thought piles and non-graph plan containers.",
);
assert(
  !graphData.includes("assignGraphClusterKeys") &&
    !graphData.includes("SELECT id, parent_id, domain FROM categories") &&
    !graphData.includes("COALESCE(type, 'thought') IN ('pile', 'board')"),
  "getGraphData must not load hidden category/pile containers for invisible cluster layout metadata.",
);
assert(
  !graphData.includes("mapStageNodes") &&
    !graphData.includes("mapCategoryNodes") &&
    !graphData.includes("categoryNodes") &&
    !graphData.includes("stageNodes"),
  "getGraphData must not add stage/category structure nodes to the visible graph node list.",
);
assert(
  !graphData.includes("SELECT created_at FROM stages") &&
    !graphData.includes("SELECT created_at FROM categories"),
  "getGraphTimeRange must not let hidden stage/category structure timestamps define the graph time span.",
);
assert(
  graphDataHelpers.includes("stageParentById") &&
    graphDataHelpers.includes('relationKind: "plan_parent"'),
  "graphData helpers must fold goal -> stage -> project into visible goal -> project links.",
);
assert(
  !graphDataHelpers.includes("assignGraphClusterKeys") &&
    !graphDataHelpers.includes("graph_cluster_key") &&
    !graphDataHelpers.includes("resolveCategoryRoot") &&
    !graphDataHelpers.includes("resolveThoughtClusterKey") &&
    !graphDataHelpers.includes("resolveItemClusterKey"),
  "graphData helpers must not assign invisible cluster keys for item/thought layout grouping.",
);
[
  'relationKind: "stage_parent"',
  'relationKind: "stage_project"',
  'relationKind: "category_parent"',
  'relationKind: "item_category"',
  'type: "stage"',
  'type: "category"',
].forEach((hiddenNodeSnippet) => {
  assert(
    !graphDataHelpers.includes(hiddenNodeSnippet),
    `graphData helpers must not emit hidden structure graph nodes or links: ${hiddenNodeSnippet}`,
  );
});
assert(
  relationshipGraphSkill.includes("结构容器节点不得进入图谱") &&
    relationshipGraphSkill.includes("阶段只参与折叠") &&
    relationshipGraphSkill.includes("不按隐藏容器聚类") &&
    relationshipGraphSkill.includes("隐藏容器不做聚类牵引") &&
    relationshipGraphSkill.includes("默认图谱不得被异步/时间过滤清空") &&
    relationshipGraphSkill.includes("goal -> stage -> project") &&
    relationshipGraphSkill.includes("goal -> project"),
  "Relationship graph skill must document hidden structure nodes and folded stage relations.",
);

assert(
  itemLifecycle.includes('FAREWELL_DATE_LABEL = "告别日期"') &&
    itemLifecycle.includes("label: FAREWELL_DATE_LABEL") &&
    itemLifecycle.includes("const originalBasicProperties = withFarewellDate(sourceProperties, today)"),
  "iterateItem must persist a farewell date on the old item.",
);
assert(
  !itemLifecycle.includes('original.title + " (继任)"'),
  "iterateItem must not create successor titles with the old '继任' suffix.",
);

assert(
  relationshipGraphSkill.includes("空轨道/高亮线中段点击收回") &&
    !relationshipGraphSkill.includes("点击轨道选择最近端点") &&
    !relationshipGraphSkill.includes("点击轨道时自动选择最近端点"),
  "Relationship graph skill must document the blank-track collapse contract, not the old nearest-handle move behavior.",
);
assert(
  relationshipGraphSkill.includes("图谱返回按钮不可被拦截") &&
    relationshipGraphSkill.includes("高于时间轴/WebView"),
  "Relationship graph skill must document that the graph close button cannot be intercepted by timeline/WebView layers.",
);

console.log("Relationship graph time contract passed.");
