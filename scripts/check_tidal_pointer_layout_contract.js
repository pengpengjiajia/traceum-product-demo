const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const panePath = path.join(
  root,
  "src/features/Schedule/components/TidalTimelinePane.js",
);
const legacyPartsPath = path.join(
  root,
  "src/features/Schedule/components/TidalTimelinePane.parts.js",
);
const layoutPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/timelineLayout.js",
);
const markersPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js",
);
const quietPanePath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/QuietTimelinePane.js",
);
const timedPanePath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/TimedTimelinePane.js",
);
const untimedPanelPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/UntimedActionsPanel.js",
);
const flowPath = path.join(
  root,
  "src/features/Schedule/components/TidalFlowSection.js",
);
const contentPath = path.join(
  root,
  "src/features/Schedule/components/DaseinViewContent.js",
);
const modelPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js",
);
const recordPanelPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js",
);
const capsulePath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalCapsuleState.js",
);
const headerStatePath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalHeaderState.js",
);
const momentStatePath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalMomentState.js",
);
const pointerPath = path.join(
  root,
  "src/features/Schedule/components/breathing-timeline/usePointerSystem.js",
);

const pane = fs.readFileSync(panePath, "utf8");
const layout = fs.readFileSync(layoutPath, "utf8");
const markers = fs.readFileSync(markersPath, "utf8");
const quietPane = fs.readFileSync(quietPanePath, "utf8");
const timedPane = fs.readFileSync(timedPanePath, "utf8");
const untimedPanel = fs.readFileSync(untimedPanelPath, "utf8");
const flow = fs.readFileSync(flowPath, "utf8");
const content = fs.readFileSync(contentPath, "utf8");
const model = fs.readFileSync(modelPath, "utf8");
const recordPanel = fs.readFileSync(recordPanelPath, "utf8");
const capsule = fs.readFileSync(capsulePath, "utf8");
const headerState = fs.readFileSync(headerStatePath, "utf8");
const momentState = fs.readFileSync(momentStatePath, "utf8");
const pointer = fs.readFileSync(pointerPath, "utf8");

function fail(message) {
  console.error(`Tidal pointer layout contract failed: ${message}`);
  process.exit(1);
}

if (fs.existsSync(legacyPartsPath)) {
  fail("TidalTimelinePane.parts.js must stay deleted after the timeline responsibility split.");
}

if (/TidalTimelinePane\.parts/.test(pane + content + model)) {
  fail("timeline consumers must import from tidal-flow responsibility files, not TidalTimelinePane.parts.js.");
}

const callMatch = pane.match(/packProjectedActionRows\s*\(([^)]*)\)/);
if (callMatch) {
  fail("TidalTimelinePane.js must route state only; TimedTimelinePane owns action projection.");
}

const timedCallMatch = timedPane.match(/packProjectedActionRows\s*\(([^)]*)\)/);
if (!timedCallMatch) {
  fail("TimedTimelinePane.js must call packProjectedActionRows explicitly.");
}

const callArgs = timedCallMatch[1];
if (/\b(pointerY|exploreTimeMins|effectiveMins)\b/.test(callArgs)) {
  fail("action projection must not receive pointer/explore/effective time state.");
}

const signatureMatch = layout.match(/function\s+packProjectedActionRows\s*\(([^)]*)\)/);
if (!signatureMatch) {
  fail("timelineLayout.js must define packProjectedActionRows.");
}

const signatureArgs = signatureMatch[1];
if (/\b(pointerY|exploreTimeMins|effectiveMins)\b/.test(signatureArgs)) {
  fail("packProjectedActionRows signature must stay independent of pointer state.");
}

if (/PROJECTED_POINTER_CLEARANCE/.test(layout)) {
  fail("pointer clearance belongs to the pointer overlay, not action packing.");
}

if (/labelTop[\s\S]{0,120}\b(pointerY|exploreTimeMins|effectiveMins)\b/.test(layout)) {
  fail("action labelTop must not be derived from pointer/explore/effective time.");
}

if (!/const\s+displayTime\s*=\s*toTimeStr\s*\(\s*effectiveMins\s*\)/.test(flow)) {
  fail("NowPointer displayTime must be derived from effectiveMins, not a parallel time source.");
}

if (!/useTidalTimelineModel/.test(flow)) {
  fail("TidalFlowSection.js must consume the timeline model instead of owning timeline calculations.");
}

if (/resolveTimelineHeight/.test(content)) {
  fail("DaseinViewContent.js must not own dynamic timeline height calculations.");
}

if (!/resolveTimelineHeight/.test(model) || !/resolveTimelineHeight/.test(layout)) {
  fail("useTidalTimelineModel.js must own timeline height resolution.");
}

if (!/FullDayRail/.test(markers) || !/NaturalMarker/.test(markers) || !/MomentMarker/.test(markers)) {
  fail("TimelineRailMarkers.js must own rail and marker rendering.");
}

if (!/QuietTimelinePane/.test(quietPane) || !/NowPointerOverlay/.test(quietPane)) {
  fail("QuietTimelinePane.js must own empty riverbed rendering with the shared pointer overlay.");
}

if (!/TimedTimelinePane/.test(timedPane) || !/NowPointerOverlay/.test(timedPane)) {
  fail("TimedTimelinePane.js must own timed riverbed rendering with the shared pointer overlay.");
}

if (!/UntimedActionsPanel/.test(untimedPanel) || !/TidalEnergyRow/.test(untimedPanel)) {
  fail("UntimedActionsPanel.js must own untimed action list rendering.");
}

if (/TidalEnergyRow|ProjectedTimelineAction|FullDayRail|NaturalMarker|MomentMarker|NowPointerOverlay/.test(pane)) {
  fail("TidalTimelinePane.js must stay a pure branch router, not a renderer.");
}

if (/今天还没有行动|这一天没有行动|可以只留白/.test(quietPane)) {
  fail("no-action riverbed must stay visually quiet without center empty-state copy.");
}

if (!/shouldShowQuietHint\s*=\s*hasAnyAction/.test(quietPane)) {
  fail("QuietTimelinePane.js must hide the center hint when there are no actions.");
}

if (!/useTidalRecordPanel/.test(flow) || /setRecordCardTab|setIsDiaryView/.test(flow)) {
  fail("TidalFlowSection.js must delegate record panel state to useTidalRecordPanel.");
}

if (!/Animated\.timing/.test(recordPanel)) {
  fail("useTidalRecordPanel.js must own record panel transition timing.");
}

if (!/useTidalCapsuleState/.test(flow) || /mode:\s*["'](?:record|viewMoment|addAction)["']/.test(flow)) {
  fail("TidalFlowSection.js must delegate capsule semantics to useTidalCapsuleState.");
}

if (!/mode:\s*"record"/.test(capsule) || !/onRecordThought/.test(capsule)) {
  fail("useTidalCapsuleState.js must own capsule context modes and record thought action.");
}

if (
  !/useTidalHeaderState/.test(flow) ||
  /setDisplayedTitle|targetTitle|Animated\.timing\s*\(\s*titleFade/.test(flow)
) {
  fail("TidalFlowSection.js must delegate title transition state to useTidalHeaderState.");
}

if (!/Animated\.timing\s*\(\s*titleFade/.test(headerState) || !/"朝向"/.test(headerState)) {
  fail("useTidalHeaderState.js must own the title fade transition and 朝向/当下 title selection.");
}

if (
  !/useTidalMomentState/.test(flow) ||
  /minDiff\s*=\s*Infinity|todayMoments\.length\s*===\s*0|showMomentBubble|MomentBubble|onMomentRecord/.test(flow)
) {
  fail("TidalFlowSection.js must delegate Moment proximity to useTidalMomentState and must not mount the legacy MomentBubble path.");
}

if (
  !/MOMENT_NEARBY_THRESHOLD_MINS\s*=\s*15/.test(momentState) ||
  /showMomentBubble|onMomentRecord|setShowMomentBubble/.test(momentState)
) {
  fail("useTidalMomentState.js must only own Moment proximity matching; legacy MomentBubble submit state must stay out of the active flow.");
}

if (!/const\s+timeRangeRef\s*=\s*useRef\s*\(\s*timeRange\s*\)/.test(pointer)) {
  fail("PanResponder must ref-sync timeRange before calling dayYToTime.");
}

if (/dayYToTime\s*\(\s*absY\s*,\s*containerH\s*,\s*timeRange\s*\)/.test(pointer)) {
  fail("PanResponder must not read timeRange directly from its initial closure.");
}

console.log("Tidal pointer layout contract OK: pointer state and timeline model ownership are separated.");
