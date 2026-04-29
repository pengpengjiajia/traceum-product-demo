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
  itemLifecycle.includes('FAREWELL_DATE_LABEL = "告别日期"') &&
    itemLifecycle.includes("label: FAREWELL_DATE_LABEL") &&
    itemLifecycle.includes("const originalBasicProperties = withFarewellDate(sourceProperties, today)"),
  "iterateItem must persist a farewell date on the old item.",
);
assert(
  !itemLifecycle.includes('original.title + " (继任)"'),
  "iterateItem must not create successor titles with the old '继任' suffix.",
);

console.log("Relationship graph time contract passed.");
