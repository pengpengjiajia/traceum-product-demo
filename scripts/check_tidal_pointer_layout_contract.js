const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const panePath = path.join(
  root,
  "src/features/Schedule/components/TidalTimelinePane.js",
);
const partsPath = path.join(
  root,
  "src/features/Schedule/components/TidalTimelinePane.parts.js",
);
const flowPath = path.join(
  root,
  "src/features/Schedule/components/TidalFlowSection.js",
);
const pointerPath = path.join(
  root,
  "src/features/Schedule/components/breathing-timeline/usePointerSystem.js",
);

const pane = fs.readFileSync(panePath, "utf8");
const parts = fs.readFileSync(partsPath, "utf8");
const flow = fs.readFileSync(flowPath, "utf8");
const pointer = fs.readFileSync(pointerPath, "utf8");

function fail(message) {
  console.error(`Tidal pointer layout contract failed: ${message}`);
  process.exit(1);
}

const callMatch = pane.match(/packProjectedActionRows\s*\(([^)]*)\)/);
if (!callMatch) {
  fail("TidalTimelinePane.js must call packProjectedActionRows explicitly.");
}

const callArgs = callMatch[1];
if (/\b(pointerY|exploreTimeMins|effectiveMins)\b/.test(callArgs)) {
  fail("action projection must not receive pointer/explore/effective time state.");
}

const signatureMatch = parts.match(/function\s+packProjectedActionRows\s*\(([^)]*)\)/);
if (!signatureMatch) {
  fail("TidalTimelinePane.parts.js must define packProjectedActionRows.");
}

const signatureArgs = signatureMatch[1];
if (/\b(pointerY|exploreTimeMins|effectiveMins)\b/.test(signatureArgs)) {
  fail("packProjectedActionRows signature must stay independent of pointer state.");
}

if (/PROJECTED_POINTER_CLEARANCE/.test(parts)) {
  fail("pointer clearance belongs to the pointer overlay, not action packing.");
}

if (/labelTop[\s\S]{0,120}\b(pointerY|exploreTimeMins|effectiveMins)\b/.test(parts)) {
  fail("action labelTop must not be derived from pointer/explore/effective time.");
}

if (!/const\s+displayTime\s*=\s*toTimeStr\s*\(\s*effectiveMins\s*\)/.test(flow)) {
  fail("NowPointer displayTime must be derived from effectiveMins, not a parallel time source.");
}

if (!/const\s+timeRangeRef\s*=\s*useRef\s*\(\s*timeRange\s*\)/.test(pointer)) {
  fail("PanResponder must ref-sync timeRange before calling dayYToTime.");
}

if (/dayYToTime\s*\(\s*absY\s*,\s*containerH\s*,\s*timeRange\s*\)/.test(pointer)) {
  fail("PanResponder must not read timeRange directly from its initial closure.");
}

console.log("Tidal pointer layout contract OK: pointer state cannot reflow actions or fork display time.");
