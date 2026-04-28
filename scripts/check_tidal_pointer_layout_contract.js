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
const nowStripPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/TidalNowStripPane.js",
);
const flowPath = path.join(
  root,
  "src/features/Schedule/components/TidalFlowSection.js",
);
const daseinPath = path.join(
  root,
  "src/features/Schedule/components/DaseinView.js",
);
const contentPath = path.join(
  root,
  "src/features/Schedule/components/DaseinViewContent.js",
);
const weekStripPath = path.join(
  root,
  "src/features/Schedule/components/WeekDateStrip.js",
);
const modelPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalTimelineModel.js",
);
const recordPanelPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalRecordPanel.js",
);
const headerPath = path.join(
  root,
  "src/features/Schedule/components/TidalFlowHeader.js",
);
const headerStatePath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/useTidalHeaderState.js",
);
const pointerPath = path.join(
  root,
  "src/features/Schedule/components/breathing-timeline/usePointerSystem.js",
);
const durationScrubPath = path.join(
  root,
  "src/features/Schedule/hooks/useActionDurationScrub.js",
);
const durationScrubberComponentPath = path.join(
  root,
  "src/features/Schedule/components/ActionDurationScrubber.js",
);
const legacyEnergySwipePath = path.join(
  root,
  "src/features/Schedule/hooks/useEnergySwipe.js",
);
const energyRowPath = path.join(
  root,
  "src/features/Schedule/components/TidalEnergyRow.js",
);
const daseinGroupsPath = path.join(
  root,
  "src/features/Schedule/components/TidalDaseinGroupsView.js",
);
const projectedActionPath = path.join(
  root,
  "src/features/Schedule/components/ProjectedTimelineAction.js",
);
const daseinStylesPath = path.join(
  root,
  "src/features/Schedule/components/DaseinView.styles.js",
);
const actionStylesPath = path.join(
  root,
  "src/features/Schedule/components/DaseinView.actionStyles.js",
);

const pane = fs.readFileSync(panePath, "utf8");
const layout = fs.readFileSync(layoutPath, "utf8");
const markers = fs.readFileSync(markersPath, "utf8");
const quietPane = fs.readFileSync(quietPanePath, "utf8");
const timedPane = fs.readFileSync(timedPanePath, "utf8");
const untimedPanel = fs.readFileSync(untimedPanelPath, "utf8");
const nowStrip = fs.readFileSync(nowStripPath, "utf8");
const flow = fs.readFileSync(flowPath, "utf8");
const dasein = fs.readFileSync(daseinPath, "utf8");
const content = fs.readFileSync(contentPath, "utf8");
const weekStrip = fs.readFileSync(weekStripPath, "utf8");
const model = fs.readFileSync(modelPath, "utf8");
const recordPanel = fs.readFileSync(recordPanelPath, "utf8");
const header = fs.readFileSync(headerPath, "utf8");
const headerState = fs.readFileSync(headerStatePath, "utf8");
const pointer = fs.readFileSync(pointerPath, "utf8");
const durationScrub = fs.readFileSync(durationScrubPath, "utf8");
const durationScrubberComponent = fs.readFileSync(durationScrubberComponentPath, "utf8");
const energyRow = fs.readFileSync(energyRowPath, "utf8");
const daseinGroups = fs.readFileSync(daseinGroupsPath, "utf8");
const projectedAction = fs.readFileSync(projectedActionPath, "utf8");
const daseinStyles = fs.readFileSync(daseinStylesPath, "utf8");
const actionStyles = fs.readFileSync(actionStylesPath, "utf8");

function fail(message) {
  console.error(`Tidal pointer layout contract failed: ${message}`);
  process.exit(1);
}

if (fs.existsSync(legacyPartsPath)) {
  fail("TidalTimelinePane.parts.js must stay deleted after the timeline responsibility split.");
}

if (fs.existsSync(legacyEnergySwipePath)) {
  fail("useEnergySwipe.js must stay deleted; horizontal duration adjustment belongs to useActionDurationScrub.js.");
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

const legacyExploreTimeState = ["explore", "Time", "Mins"].join("");
const pointerStateArgPattern = new RegExp(
  `\\b(pointerY|${legacyExploreTimeState}|effectiveMins)\\b`,
);
const callArgs = timedCallMatch[1];
if (pointerStateArgPattern.test(callArgs)) {
  fail("action projection must not receive pointer or effective time state.");
}

const signatureMatch = layout.match(/function\s+packProjectedActionRows\s*\(([^)]*)\)/);
if (!signatureMatch) {
  fail("timelineLayout.js must define packProjectedActionRows.");
}

const signatureArgs = signatureMatch[1];
if (pointerStateArgPattern.test(signatureArgs)) {
  fail("packProjectedActionRows signature must stay independent of pointer state.");
}

if (/PROJECTED_POINTER_CLEARANCE/.test(layout)) {
  fail("pointer clearance belongs to the pointer overlay, not action packing.");
}

const labelTopPointerPattern = new RegExp(
  `labelTop[\\s\\S]{0,120}\\b(pointerY|${legacyExploreTimeState}|effectiveMins)\\b`,
);
if (labelTopPointerPattern.test(layout)) {
  fail("action labelTop must not be derived from pointer or effective time.");
}

if (/usePointerSystem/.test(flow)) {
  fail("TidalFlowSection.js must not wire the 当下 main path back to the vertical pointer system.");
}

if (!/useTidalTimelineModel/.test(flow)) {
  fail("TidalFlowSection.js must consume the timeline model instead of owning timeline calculations.");
}

if (/resolveTimelineHeight/.test(content)) {
  fail("DaseinViewContent.js must not own dynamic timeline height calculations.");
}

if (/DaseinGlassCard/.test(content)) {
  fail("DaseinViewContent.js must not wrap the week strip or tidal flow in parent glass cards; only actions float.");
}

if (!/dayHit:\s*\{[\s\S]{0,80}flex:\s*1/.test(weekStrip)) {
  fail("WeekDateStrip must keep seven equal-width day columns that fill the row.");
}

if (!/dayPlate:\s*\{[\s\S]{0,140}width:\s*56[\s\S]{0,80}height:\s*56[\s\S]{0,100}borderRadius:\s*RADIUS\.standard/.test(weekStrip)) {
  fail("WeekDateStrip selected day must be a rounded square plate, not a circular date button.");
}

if (/dayCircle|RADIUS\.pill/.test(weekStrip)) {
  fail("WeekDateStrip must not restore the old circular selected-day visual.");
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

if (!/TidalNowStripPane/.test(pane)) {
  fail("TidalTimelinePane.js must route the 当下 main view through TidalNowStripPane.");
}

if (/QuietTimelinePane|TimedTimelinePane|UntimedActionsPanel/.test(pane)) {
  fail("TidalTimelinePane.js must not route the 当下 main view back to the vertical timeline panes.");
}

if (!/ActionRow/.test(nowStrip) || !/nowActionList/.test(nowStrip)) {
  fail("TidalNowStripPane.js must own the stable action-row list.");
}

if (/NowPointerOverlay|FullDayRail|TimedTimelinePane|QuietTimelinePane/.test(nowStrip)) {
  fail("TidalNowStripPane.js must not reintroduce the vertical rail/pointer renderer.");
}

if (/nowStripRail|nowStripCapsule|renderMarker|timeToRatio|ratioToTime|PanResponder/.test(nowStrip)) {
  fail("TidalNowStripPane.js must not render a standalone time river or current-time capsule.");
}

if (/nowActionMetaRow|nowActionTimeText|nowActionColorDot|getActionTimeLabel/.test(nowStrip)) {
  fail("TidalNowStripPane.js must not create a second action-row metadata UI; use ActionRow.");
}

if (/nowActionThoughtPill|nowActionThoughtText/.test(nowStrip + actionStyles)) {
  fail("linked action thoughts must render inside the floating action card, not as a separate outside pill.");
}

if (!/renderAction\s*\(\s*action\b/.test(daseinGroups)) {
  fail("TidalDaseinGroupsView.js must reuse the shared ActionRow renderer for 朝向 actions.");
}

for (const token of ["actionTrackLine", "actionTrackDot", "timeDot"]) {
  if (energyRow.includes(token) || actionStyles.includes(token)) {
    fail(`ActionRow must not restore the standalone time-rail visual token (${token}).`);
  }
}

for (const token of [
  "timeCol",
  "actionTimeStack",
  "timeAnchorLine",
  "timeAnchorDot",
  "durationText",
  "actionAnchorCard",
  "actionDescription",
  "actionMetaRow",
  "bar",
]) {
  if (!energyRow.includes(token)) {
    fail(`ActionRow must keep the shared time-column + soul-bar contract (${token}).`);
  }
  if (!actionStyles.includes(token)) {
    fail(`DaseinView.actionStyles.js must own action-row visual token ${token}.`);
  }
}

if (/actionCheckMark|<Ionicons\s+name=["']checkmark["']/.test(energyRow + actionStyles)) {
  fail("ActionRow must not render an extra completion check mark; minutes feedback is enough.");
}

if (
  !/durationMinutesOnlyPill/.test(durationScrubberComponent) ||
  !/durationScrubValue/.test(durationScrubberComponent)
) {
  fail("ActionDurationScrubber must render only the minutes pill feedback.");
}

for (const token of [
  "MOOD_OPTIONS",
  "durationMoodRow",
  "durationMoodButton",
  "durationScrubRail",
  "durationScrubTick",
  "durationScrubThumb",
]) {
  if (durationScrubberComponent.includes(token)) {
    fail(`ActionDurationScrubber must not restore redundant duration feedback UI (${token}).`);
  }
}

if (!/const\s+ACTION_CONTENT_LEFT\s*=\s*ACTION_TIME_COL_W\s*;/.test(actionStyles)) {
  fail("ActionRow side content must align directly after the time column, without the old rail gutter.");
}

if (!/DaseinView\.actionStyles/.test(daseinStyles) || !/actionFlowStyles/.test(daseinStyles)) {
  fail("DaseinView.styles.js must compose action-row styles from DaseinView.actionStyles.js.");
}

if (/ACTION_TIME_COL_W|ACTION_CONTENT_LEFT/.test(daseinStyles)) {
  fail("action time-column geometry belongs to DaseinView.actionStyles.js, not DaseinView.styles.js.");
}

if (
  !/onStartShouldSetPanResponder:\s*\(\)\s*=>\s*false/.test(durationScrub) ||
  !/absDx\s*>\s*AXIS_LOCK_PX/.test(durationScrub) ||
  !/absDx\s*>\s*absDy\s*\*\s*AXIS_LOCK_RATIO/.test(durationScrub)
) {
  fail("Action duration scrub must axis-lock before claiming touch.");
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

if (
  !/useTidalHeaderState/.test(flow) ||
  /setDisplayedTitle|targetTitle|Animated\.timing\s*\(\s*titleFade/.test(flow)
) {
  fail("TidalFlowSection.js must delegate title transition state to useTidalHeaderState.");
}

if (
  !/Animated\.timing\s*\(\s*titleFade/.test(headerState) ||
  !/export\s+default\s+function\s+useTidalHeaderState\s*\(\s*\{\s*exploreLabel,\s*modeLabel\s*\}\s*\)/.test(
    headerState,
  ) ||
  !/const\s+targetTitle\s*=\s*exploreLabel\s*\|\|\s*modeLabel/.test(headerState)
) {
  fail("useTidalHeaderState.js must own the title fade transition for mode and context titles.");
}

if (/displayedTitle\s*===\s*["'](?:朝向|当下)["']/.test(header)) {
  fail("TidalFlowHeader.js must not use displayedTitle text to decide view-mode controls.");
}

if (/radio-button-on-outline|timer-outline/.test(header)) {
  fail("TidalFlowHeader.js must not restore standalone title icons or timer icons for 当下/focus.");
}

if (
  !/focusTimerPill/.test(header) ||
  !/focusTimerText/.test(header) ||
  !/hourglass-outline/.test(header) ||
  !/>00:00</.test(header)
) {
  fail("TidalFlowHeader.js must render the focus timer as the compact hourglass 00:00 pill.");
}

if (
  !/const\s+modeLabel\s*=\s*isDaseinView\s*\?\s*["']朝向["']\s*:\s*["']当下["']/.test(
    header,
  )
) {
  fail("TidalFlowHeader.js must derive the visible mode label from isDaseinView/viewMode state.");
}

if (!/onPress=\{toggleDaseinView\}/.test(header)) {
  fail("TidalFlowHeader.js must keep the 当下/朝向 mode label directly toggleable.");
}

if (!/onPress=\{onStartFocus\}/.test(header)) {
  fail("TidalFlowHeader.js must keep the focus timer entry available independent of context title.");
}

const toggleMatch = dasein.match(
  /const\s+handleToggleDaseinView\s*=\s*useCallback\s*\(\s*\(\)\s*=>\s*\{([\s\S]*?)\}\s*,\s*\[\]\s*\)/,
);
if (!toggleMatch) {
  fail("DaseinView.js must own handleToggleDaseinView as the lifted 当下/朝向 state toggle.");
}

if (/LayoutAnimation\.configureNext/.test(toggleMatch?.[1] || "")) {
  fail("handleToggleDaseinView must not call LayoutAnimation; title fade is the mode switch animation.");
}

if (!/const\s+timeRangeRef\s*=\s*useRef\s*\(\s*timeRange\s*\)/.test(pointer)) {
  fail("PanResponder must ref-sync timeRange before calling dayYToTime.");
}

if (!/const\s+dragStartYRef\s*=\s*useRef\s*\(\s*null\s*\)/.test(pointer)) {
  fail("PanResponder must freeze dragStartY at gesture grant so pointerY updates cannot move the drag origin.");
}

if (!/const\s+dragAbsYRef\s*=\s*useRef\s*\(\s*null\s*\)/.test(pointer)) {
  fail("PanResponder must track absolute drag Y independently from rendered pointerY.");
}

if (!/dragStartY\s*\+\s*gs\.dy/.test(pointer)) {
  fail("Pointer drag must compute absolute Y from frozen dragStartY + gesture dy.");
}

if (!/onMoveShouldSetPanResponderCapture:\s*shouldClaimPointerDrag/.test(pointer)) {
  fail("Pointer drag must claim vertical movement in capture phase before the parent ScrollView steals it.");
}

if (/const\s+baseY\s*=\s*pointerYRef\.current/.test(pointer)) {
  fail("Pointer drag must not use live pointerYRef as the gesture origin.");
}

if (!/pointerDragY\.setValue\s*\(\s*absY\s*-\s*pointerYRef\.current\s*\)/.test(pointer)) {
  fail("Pointer drag must compensate rendered pointerY so visual Y follows the finger.");
}

if (!/dragAbsYRef\.current\s*-\s*nextPointerY/.test(pointer)) {
  fail("Pointer drag must rebase pointerDragY when pointerY re-renders during a drag.");
}

if (new RegExp(legacyExploreTimeState).test(pointer)) {
  fail("usePointerSystem must not own legacy chart explore time; pointer release returns to the current-time ref.");
}

if (!/const\s+nowStrRef\s*=\s*useRef\s*\(\s*nowStr\s*\)/.test(pointer)) {
  fail("PanResponder release must ref-sync nowStr before computing the resting pointer Y.");
}

if (/dayYToTime\s*\(\s*absY\s*,\s*containerH\s*,\s*timeRange\s*\)/.test(pointer)) {
  fail("PanResponder must not read timeRange directly from its initial closure.");
}

if (/onStartShouldSetPanResponder:\s*\(\)\s*=>\s*true/.test(durationScrub)) {
  fail("duration scrubber must not claim touch start before horizontal axis lock.");
}

if (
  !/absDx\s*>\s*AXIS_LOCK_PX/.test(durationScrub) ||
  !/absDx\s*>\s*absDy\s*\*\s*AXIS_LOCK_RATIO/.test(durationScrub)
) {
  fail("duration scrubber must axis-lock horizontal movement before locking parent scroll.");
}

if (/energyFillBase/.test(energyRow + projectedAction)) {
  fail("duration progress must render as an external scrubber, not as a fill overlay inside action cards.");
}

if (!/ActionDurationScrubber/.test(energyRow) || !/ActionDurationScrubber/.test(projectedAction)) {
  fail("action rows and projected timeline actions must share ActionDurationScrubber.");
}

console.log("Tidal pointer layout contract OK: pointer state and timeline model ownership are separated.");
