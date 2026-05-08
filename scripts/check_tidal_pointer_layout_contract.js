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
const daseinDataPath = path.join(
  root,
  "src/features/Schedule/hooks/useDaseinData.js",
);
const contentPath = path.join(
  root,
  "src/features/Schedule/components/DaseinViewContent.js",
);
const scheduleScreenPath = path.join(
  root,
  "src/features/Schedule/screens/ScheduleScreen.js",
);
const scheduleDataPath = path.join(
  root,
  "src/features/Schedule/hooks/useScheduleData.js",
);
const daseinHandlersPath = path.join(
  root,
  "src/features/Schedule/hooks/useDaseinHandlers.js",
);
const planDetailScreenPath = path.join(
  root,
  "src/features/Schedule/screens/SchedulePlanDetailScreen.js",
);
const actionDetailModalPath = path.join(
  root,
  "src/features/Schedule/components/ActionDetailModal.js",
);
const actionDetailHookPath = path.join(
  root,
  "src/features/Schedule/hooks/useActionDetail.ts",
);
const actionDetailLifecyclePath = path.join(
  root,
  "src/features/Schedule/hooks/useActionDetail.lifecycle.ts",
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
const actionDisplayModelPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/actionDisplayModel.js",
);
const actionTimeAnchorPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/ActionTimeAnchor.js",
);
const actionCardBodyPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/ActionCardBody.js",
);
const zoomableImagePreviewModalPath = path.join(
  root,
  "src/shared/components/ui/ZoomableImagePreviewModal.js",
);
const thoughtActionLinksPath = path.join(
  root,
  "src/shared/database/thoughts/thoughtActionLinks.js",
);
const actionDurationLayerPath = path.join(
  root,
  "src/features/Schedule/components/tidal-flow/ActionDurationLayer.js",
);
const focusTimerPath = path.join(
  root,
  "src/features/Schedule/components/FocusTimer.js",
);
const focusTimerRunPath = path.join(
  root,
  "src/features/Schedule/components/FocusTimerRunView.js",
);
const focusTimerSetupPath = path.join(
  root,
  "src/features/Schedule/components/FocusTimerSetupView.js",
);
const focusTimerStylesPath = path.join(
  root,
  "src/features/Schedule/components/FocusTimer.styles.js",
);
const bounceablePath = path.join(
  root,
  "src/shared/components/ui/Bounceable.js",
);
const daseinGroupsPath = path.join(
  root,
  "src/features/Schedule/components/TidalDaseinGroupsView.js",
);
const daseinStylesPath = path.join(
  root,
  "src/features/Schedule/components/DaseinView.styles.js",
);
const actionStylesPath = path.join(
  root,
  "src/features/Schedule/components/DaseinView.actionStyles.js",
);
const actionHelpersPath = path.join(
  root,
  "src/features/Schedule/utils/actionHelpers.js",
);
const actionTimePath = path.join(
  root,
  "src/features/Schedule/utils/actionTime.js",
);
const removedRiverbedPaths = [
  "src/features/Schedule/components/tidal-flow/QuietTimelinePane.js",
  "src/features/Schedule/components/tidal-flow/TimedTimelinePane.js",
  "src/features/Schedule/components/tidal-flow/TimelineRailMarkers.js",
  "src/features/Schedule/components/breathing-timeline/NowPointerOverlay.js",
  "src/features/Schedule/components/breathing-timeline/usePointerSystem.js",
  "src/features/Schedule/components/tidal-flow/useTidalCapsuleState.js",
  "src/features/Schedule/components/tidal-flow/useTidalMomentState.js",
  "src/features/Schedule/components/ProjectedTimelineAction.js",
  "src/features/Schedule/components/DaseinGlassCard.js",
].map((file) => path.join(root, file));

const pane = fs.readFileSync(panePath, "utf8");
const layout = fs.readFileSync(layoutPath, "utf8");
const nowStrip = fs.readFileSync(nowStripPath, "utf8");
const flow = fs.readFileSync(flowPath, "utf8");
const dasein = fs.readFileSync(daseinPath, "utf8");
const content = fs.readFileSync(contentPath, "utf8");
const scheduleScreen = fs.readFileSync(scheduleScreenPath, "utf8");
const scheduleData = fs.readFileSync(scheduleDataPath, "utf8");
const daseinHandlers = fs.readFileSync(daseinHandlersPath, "utf8");
const planDetailScreen = fs.readFileSync(planDetailScreenPath, "utf8");
const actionDetailModal = fs.readFileSync(actionDetailModalPath, "utf8");
const actionDetailHook = fs.readFileSync(actionDetailHookPath, "utf8");
const actionDetailLifecycle = fs.readFileSync(actionDetailLifecyclePath, "utf8");
const weekStrip = fs.readFileSync(weekStripPath, "utf8");
const model = fs.readFileSync(modelPath, "utf8");
const recordPanel = fs.readFileSync(recordPanelPath, "utf8");
const header = fs.readFileSync(headerPath, "utf8");
const headerState = fs.readFileSync(headerStatePath, "utf8");
const durationScrub = fs.readFileSync(durationScrubPath, "utf8");
const durationScrubberComponent = fs.readFileSync(durationScrubberComponentPath, "utf8");
const energyRow = fs.readFileSync(energyRowPath, "utf8");
const actionDisplayModel = fs.readFileSync(actionDisplayModelPath, "utf8");
const actionTimeAnchor = fs.readFileSync(actionTimeAnchorPath, "utf8");
const actionCardBody = fs.readFileSync(actionCardBodyPath, "utf8");
const zoomableImagePreviewModal = fs.readFileSync(zoomableImagePreviewModalPath, "utf8");
const thoughtActionLinks = fs.readFileSync(thoughtActionLinksPath, "utf8");
const actionDurationLayer = fs.readFileSync(actionDurationLayerPath, "utf8");
const focusTimer = fs.readFileSync(focusTimerPath, "utf8");
const focusTimerRun = fs.readFileSync(focusTimerRunPath, "utf8");
const focusTimerSetup = fs.readFileSync(focusTimerSetupPath, "utf8");
const focusTimerStyles = fs.readFileSync(focusTimerStylesPath, "utf8");
const daseinData = fs.readFileSync(daseinDataPath, "utf8");
const bounceable = fs.readFileSync(bounceablePath, "utf8");
const daseinGroups = fs.readFileSync(daseinGroupsPath, "utf8");
const daseinStyles = fs.readFileSync(daseinStylesPath, "utf8");
const actionStyles = fs.readFileSync(actionStylesPath, "utf8");
const actionHelpers = fs.readFileSync(actionHelpersPath, "utf8");
const actionTime = fs.readFileSync(actionTimePath, "utf8");
const actionRowRenderers = [
  energyRow,
  actionTimeAnchor,
  actionCardBody,
  actionDurationLayer,
].join("\n");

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

if (fs.existsSync(untimedPanelPath)) {
  fail("UntimedActionsPanel.js must stay deleted; untimed actions belong to TidalNowStripPane + shared ActionRow.");
}

for (const removedPath of removedRiverbedPaths) {
  if (fs.existsSync(removedPath)) {
    fail(`${path.relative(root, removedPath)} must stay deleted; 首页当下主视图 no longer owns a standalone time riverbed or pointer.`);
  }
}

if (/TidalTimelinePane\.parts/.test(pane + content + model)) {
  fail("timeline consumers must import from tidal-flow responsibility files, not TidalTimelinePane.parts.js.");
}

const callMatch = pane.match(/packProjectedActionRows\s*\(([^)]*)\)/);
if (callMatch) {
  fail("TidalTimelinePane.js must route state only; action projection rows are retired from 首页当下.");
}

if (/packProjectedActionRows|PROJECTED_ACTION_LABEL_H|CLUSTER_TIME_LABEL_GAP/.test(layout)) {
  fail("timelineLayout.js must not keep dormant projected-action riverbed layout code.");
}

if (/PROJECTED_POINTER_CLEARANCE/.test(layout)) {
  fail("pointer clearance belongs to the pointer overlay, not action packing.");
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

if (
  !content.includes('@shared/components/ui/GlassAddButton') ||
  !content.includes('style={styles.actionAddFab}') ||
  !content.includes('icon="add"') ||
  !content.includes('size={HOME_LAYOUT.fab.size}') ||
  !content.includes('iconSize={HOME_LAYOUT.fab.iconSize}') ||
  !content.includes('onAdd?.({ selectedDate })') ||
  !/actionAddFab:\s*\{[\s\S]{0,120}position:\s*"absolute"[\s\S]{0,120}bottom:\s*HOME_LAYOUT\.fab\.bottom[\s\S]{0,80}right:\s*HOME_LAYOUT\.fab\.right/.test(daseinStyles)
) {
  fail("DaseinViewContent must reuse the shared GlassAddButton as the fixed bottom-right action-add FAB.");
}

if (
  !focusTimerSetup.includes('@shared/components/ui/SelectionPill') ||
  !/MODE_TABS\s*=\s*\[[\s\S]*stopwatch[\s\S]*countdown[\s\S]*pomodoro[\s\S]*\]/.test(focusTimerSetup) ||
  /retroactive|补录|RetroactiveForm/.test(focusTimerSetup + focusTimer) ||
  /modeTabBar|modeTabTextActive|modeTab:\s*\{/.test(focusTimerStyles)
) {
  fail("FocusTimer setup must expose only 正计时/倒计时/番茄钟 and render mode choices with shared SelectionPill capsules, not legacy tabs or backfill.");
}

if (
  !/renderContent=\{\(\{ chrome \}\)/.test(focusTimerSetup) ||
  !/actionPillDot/.test(focusTimerSetup + focusTimerStyles) ||
  !/actionPillSurface/.test(focusTimerSetup + focusTimerStyles)
) {
  fail("FocusTimer associated actions must reuse SelectionPill with the same capsule highlight animation and a light soul-color dot.");
}

if (
  /durationPanel:\s*\{[\s\S]{0,220}backgroundColor/.test(focusTimerStyles) ||
  /durationUnitPill:\s*\{[\s\S]{0,220}(backgroundColor|borderWidth|borderColor)/.test(
    focusTimerStyles,
  )
) {
  fail("FocusTimer countdown picker must focus the highlight on the left number wheel; the unit text must not sit inside a panel or pill.");
}

if (
  !/ringSoftSurface/.test(focusTimer + focusTimerStyles) ||
  !/ringSurfaceLayer/.test(focusTimerRun + focusTimerStyles) ||
  !/surfaceStyle=\{s\.ringSoftSurface\}/.test(focusTimerRun) ||
  !/shadowStyle=\{s\.ringSoftSurfaceShadow\}/.test(focusTimerRun) ||
  !/ringSoftSurfaceShadow/.test(focusTimerStyles) ||
  /SHADOW\.light/.test(focusTimerStyles) ||
  /stroke=\{themeColor\}/.test(focusTimer) ||
  /stroke=\{COLOR\.divider\}/.test(focusTimerRun) ||
  /themeColor,\s*\n\s*showNoteInput/.test(focusTimer) ||
  !/runStage:\s*\{[\s\S]{0,120}StyleSheet\.absoluteFillObject/.test(focusTimerStyles) ||
  !/runHeader:\s*\{[\s\S]{0,120}position:\s*["']absolute["']/.test(focusTimerStyles)
) {
  fail("FocusTimer running ring must stay visually centered and reuse SelectionPillSurface selected shadow material for the round base, not a colored progress arc or handwritten shadow.");
}

if (
  /RING_GLOW_PAD/.test(focusTimerRun) ||
  !/stroke=\{COLOR\.textPrimary\}/.test(focusTimerRun) ||
  !/strokeOpacity=\{0\.26\}/.test(focusTimerRun) ||
  !/strokeWidth=\{RING_STROKE\}/.test(focusTimerRun) ||
  !/RING_END_CAP_WIDTH\s*=\s*34/.test(focusTimerRun) ||
  !/RING_END_CAP_HEIGHT\s*=\s*18/.test(focusTimerRun) ||
  !/ringEndCap/.test(focusTimerRun + focusTimerStyles) ||
  !/state=["']selected["']/.test(focusTimerRun) ||
  !/ringEndCapSurface/.test(focusTimerRun + focusTimerStyles) ||
  !/transform:\s*\[\{\s*translateY:\s*-28\s*\}\]/.test(focusTimerStyles)
) {
  fail("FocusTimer active progress must stay a subtle graphite arc with a SelectionPillSurface material end cap, slightly above optical center, without shadow-glow layers.");
}

const focusExitAlertTitleOk =
  /Alert\.alert\(["']退出专注？["']/.test(focusTimer) ||
  /Alert\.alert\(\s*t\(["']planning\.focus\.exitTitle["'],\s*["']退出专注？["']\)/.test(
    focusTimer,
  );
const focusExitAlertSavesOk = /Alert\.alert\([\s\S]*saveAndCloseRef\.current\?\.\(\)/.test(
  focusTimer,
);

if (
  !/SelectionPillSurface/.test(focusTimerRun) ||
  !/state=\{state\}/.test(focusTimerRun) ||
  /ToolbarIconButton|onCloseAttempt|icon=["']close["']/.test(focusTimerRun) ||
  !focusExitAlertTitleOk ||
  !/当前专注将不会被保存。/.test(focusTimer) ||
  !/onPress:\s*resetAndClose/.test(focusTimer) ||
  !focusExitAlertSavesOk ||
  /finishSession|showNoteInput|setShowNoteInput/.test(focusTimer) ||
  /TextInput|noteInput|saveBtn|写下一句话|保存感悟|跳过，直接结束/.test(
    focusTimerRun + focusTimerStyles,
  ) ||
  !/saveFocusSession\([\s\S]{0,220}modeRef\.current,\s*\n\s*null,\s*\n\s*\)/.test(
    focusTimer,
  ) ||
  !/saveAndCloseRef\.current\?\.\(\)/.test(focusTimer)
) {
  fail("FocusTimer running controls must reuse SelectionPillSurface and exit through pause/end confirmation, without a top-left close button or direct discard write.");
}

if (
  /firstUnchecked/.test(focusTimer) ||
  /setSelectedAction\(firstUnchecked/.test(focusTimer) ||
  !/setSelectedAction\(null\)/.test(focusTimer) ||
  !/stillAvailable/.test(focusTimer)
) {
  fail("FocusTimer setup must open with no associated action selected; users must opt in by tapping an action pill.");
}

if (
  !/source:\s*["']focusTimer["']/.test(focusTimer) ||
  !/ensureOnly:\s*true/.test(focusTimer) ||
  !/saveFocusSession\(\s*actionToSave\?\.id\s*\?\?\s*null/.test(focusTimer) ||
  /onCheckIn\([^)]*minutes/.test(focusTimer) ||
  !/options\?\.ensureOnly\s*===\s*true/.test(scheduleData) ||
  !/alreadyChecked/.test(scheduleData)
) {
  fail("FocusTimer completion must save pure focus when no action is selected and only ensure a missing action check-in when an action exists.");
}

if (
  !/isSavingRef\s*=\s*useRef\(false\)/.test(focusTimer) ||
  !/if\s*\(\s*isSavingRef\.current\s*\)\s*\{[\s\S]{0,80}return/.test(focusTimer) ||
  !/isSavingRef\.current\s*=\s*true/.test(focusTimer) ||
  !/isSavingRef\.current\s*=\s*false/.test(focusTimer)
) {
  fail("FocusTimer saveAndClose must be idempotent so rapid taps or auto/manual completion races cannot create duplicate focus_sessions.");
}

if (!/dayHit:\s*\{[\s\S]{0,80}flex:\s*1/.test(weekStrip)) {
  fail("WeekDateStrip must keep seven equal-width day columns that fill the row.");
}

if (!/const\s+DAY_PLATE_RADIUS\s*=\s*16/.test(weekStrip)) {
  fail("WeekDateStrip selected-day corner radius must stay squircle-like and aligned with the UI radius token.");
}

if (!/dayPlate:\s*\{[\s\S]{0,140}width:\s*DAY_PLATE_W[\s\S]{0,80}height:\s*DAY_PLATE_H[\s\S]{0,100}borderRadius:\s*DAY_PLATE_RADIUS/.test(weekStrip)) {
  fail("WeekDateStrip selected day must be a compact rounded square plate, not a circular or oversized date button.");
}

if (/dayCircle|RADIUS\.pill/.test(weekStrip)) {
  fail("WeekDateStrip must not restore the old circular selected-day visual.");
}

if (!/const\s+DAY_PLATE_W\s*=\s*38/.test(weekStrip) || !/const\s+DAY_PLATE_H\s*=\s*42/.test(weekStrip)) {
  fail("WeekDateStrip selected day must stay compact at 38x42.");
}

if (!/dayPlateToday:\s*\{[\s\S]{0,80}borderWidth:\s*1[\s\S]{0,100}rgba\(60,60,67,0\.16\)/.test(weekStrip)) {
  fail("WeekDateStrip today outline must use a neutral gray outline, not blue.");
}

if (/todayDot|selectedDot|dateDot/.test(weekStrip)) {
  fail("WeekDateStrip must not render bottom dots; selected/today state is expressed by the date plate only.");
}

if (
  !/Animated\.timing\(selectedProgress/.test(weekStrip) ||
  !/SELECT_IN_MS\s*=\s*150/.test(weekStrip) ||
  !/SELECT_OUT_MS\s*=\s*130/.test(weekStrip) ||
  !/selectedChrome\.shadowLayers/.test(weekStrip)
) {
  fail("WeekDateStrip selected date must use the same discrete white spotlight transition as shared home pills.");
}

if (
  !/PanResponder\.create/.test(weekStrip) ||
  !/WEEK_SWIPE_ACTIVATE_DX\s*=\s*14/.test(weekStrip) ||
  !/WEEK_SWIPE_COMMIT_RATIO\s*=\s*0\.68/.test(weekStrip) ||
  !/toValue:\s*exitX/.test(weekStrip) ||
  !/weekDragX\.setValue\(enterX\)/.test(weekStrip) ||
  !/shiftWeek\(dx\s*>\s*0\s*\?\s*-1\s*:\s*1\)/.test(weekStrip)
) {
  fail("WeekDateStrip must page by full-width horizontal week swipes: right = previous week, left = next week.");
}

if (
  !/onScrollLock/.test(weekStrip) ||
  !/setWeekSwipeLocked\(true\)/.test(weekStrip) ||
  !/setWeekSwipeLocked\(false\)/.test(weekStrip) ||
  !/onScrollLock=\{wrappedScrollLock\}/.test(content)
) {
  fail("WeekDateStrip horizontal swipes must lock parent vertical scroll and overlay gestures until release.");
}

if (
  !/onAdd\?\.\(\{\s*selectedDate\s*\}\)/.test(content) ||
  !/selectedDate:\s*opts\?\.selectedDate/.test(scheduleScreen) ||
  !/initialDate:\s*createOptions\.selectedDate/.test(scheduleScreen) ||
  !/initialDate=\{params\.initialDate\s*\|\|\s*params\.selectedDate\s*\|\|\s*null\}/.test(planDetailScreen) ||
  !/initialDate/.test(actionDetailModal) ||
  !/normalizeLocalDateString\(initialDate\)/.test(actionDetailHook) ||
  !/setCreateStartDate\(createDate\)/.test(actionDetailLifecycle) ||
  !/setCreateEndDate\(createDate\)/.test(actionDetailLifecycle)
) {
  fail("Dasein Add FAB must create actions on the currently selectedDate, not today's date.");
}

if (
  /setCreateColorType\(projectParent\?\.color_type\s*\|\|\s*"health"\)/.test(actionDetailLifecycle) ||
  /color_type:\s*projectParent\?\.color_type\s*\|\|\s*"health"/.test(actionDetailLifecycle) ||
  !/setCreateColorType\(projectParent\?\.color_type\s*\|\|\s*"pure"\)/.test(actionDetailLifecycle) ||
  !/color_type:\s*projectParent\?\.color_type\s*\|\|\s*"pure"/.test(actionDetailLifecycle)
) {
  fail("Action create mode must use neutral pure as the no-context soul color, never default health.");
}

if (/#0A84FF|rgba\(10,132,255|isToday\s*\?\s*accent/.test(weekStrip)) {
  fail("WeekDateStrip must not use blue for selected/today date states.");
}

if (!/resolveTimelineHeight/.test(model) || !/resolveTimelineHeight/.test(layout)) {
  fail("useTidalTimelineModel.js must own timeline height resolution.");
}

if (/TidalEnergyRow|ProjectedTimelineAction|FullDayRail|NaturalMarker|MomentMarker|NowPointerOverlay/.test(pane)) {
  fail("TidalTimelinePane.js must stay a pure branch router, not a renderer.");
}

if (/UntimedActionsPanel/.test(pane + content + flow + dasein + nowStrip)) {
  fail("UntimedActionsPanel must not be reintroduced; TidalNowStripPane owns timed and untimed action rows.");
}

if (/\buntimedActions\b/.test(dasein + content + flow + pane + nowStrip)) {
  fail("the current-action chain must not split out untimedActions; pass selectedActions into TidalNowStripPane and sort there.");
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

if (
  !/export\s+const\s+getActionStartTime/.test(actionTime) ||
  !/export\s+const\s+getActionEndTime/.test(actionTime) ||
  !/export\s+const\s+hasActionTimeAnchor/.test(actionTime) ||
  !/export\s+const\s+formatActionDuration/.test(actionTime)
) {
  fail("Action time anchors must use src/features/Schedule/utils/actionTime.js as the shared normalized time source.");
}

if (
  !/MINUTES_IN_DAY/.test(actionTime) ||
  !/value instanceof Date/.test(actionTime) ||
  !/DATE_TIME_RE/.test(actionTime) ||
  !/DATE_TIME_CLOCK_RE/.test(actionTime) ||
  !/CLOCK_TIME_RE[\s\S]*\?:/.test(actionTime)
) {
  fail("actionTime.js must normalize HH:mm, HH:mm:ss, Date, and minute-of-day inputs so stored timed actions cannot lose their visible anchors.");
}

if (!/hasActionTimeAnchor/.test(nowStrip) || !/getActionStartTime/.test(nowStrip) || !/showTimeAnchor/.test(nowStrip)) {
  fail("TidalNowStripPane.js must sort timed and untimed actions together and render them through ActionRow anchors.");
}

if (/!!a\.start_time|!!b\.start_time|\baction\.start_time|\baction\.end_time/.test(nowStrip)) {
  fail("TidalNowStripPane must use actionTime helpers for sorting, current action, and anchor visibility.");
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

if (!/export\s+const\s+ActionRow/.test(energyRow)) {
  fail("TidalEnergyRow.js must expose the shared action row as a named ActionRow export.");
}

if (/export\s+default|const\s+TidalEnergyRow|function\s+TidalEnergyRow|thoughtInlineStyles|RAIL_DOT_TOP|RAIL_DOT_SIZE/.test(energyRow)) {
  fail("TidalEnergyRow.js must not keep the legacy default row branch; all current action rows share ActionRow.");
}

if (
  !/buildActionRowDisplayModel/.test(energyRow) ||
  !/ActionTimeAnchor/.test(energyRow) ||
  !/ActionCardBody/.test(energyRow) ||
  !/ActionDurationLayer/.test(energyRow)
) {
  fail("TidalEnergyRow.js must stay a thin ActionRow composer backed by action display and rendering submodules.");
}

if (/normalizeCardText|getActionMetaItems|extractMentionTitles|<Ionicons/.test(energyRow)) {
  fail("TidalEnergyRow.js must not re-own display extraction or card internals; keep those in tidal-flow submodules.");
}

if (
  !/buildActionRowDisplayModel/.test(actionDisplayModel) ||
  !/normalizeActionCardText/.test(actionDisplayModel) ||
  !/extractMentionTitles/.test(actionDisplayModel)
) {
  fail("actionDisplayModel.js must own action card text, metadata, and mention display extraction.");
}

if (
  !/t\.images/.test(thoughtActionLinks) ||
  !/images:\s*safeParseImages\(row\.images\)/.test(thoughtActionLinks) ||
  !/getActionCardImageUris/.test(actionDisplayModel) ||
  !/extractInlineImageUris/.test(actionDisplayModel) ||
  !/imageUris:\s*getActionCardImageUris\(action,\s*linkedThoughts\)/.test(actionDisplayModel) ||
  !/display\.imageUris/.test(actionCardBody) ||
  !/actionImagePreviewRow/.test(actionCardBody) ||
  !/ZoomableImagePreviewModal/.test(actionCardBody) ||
  !/Gesture\.Pinch\(\)/.test(zoomableImagePreviewModal) ||
  !/contentFit="contain"/.test(zoomableImagePreviewModal)
) {
  fail("Action cards must reuse action/thought template image data as compact tappable thumbnails with shared zoomable preview.");
}

if (
  !/getActionStartTime/.test(actionDisplayModel) ||
  !/hasActionTimeAnchor/.test(actionDisplayModel) ||
  !/formatActionDuration/.test(actionDisplayModel) ||
  /startTime:\s*["']—/.test(actionDisplayModel)
) {
  fail("actionDisplayModel.js must derive visible time anchors from the normalized actionTime helper and never fall back to a dash for timed rows.");
}

if (/!!action\.start_time/.test(energyRow)) {
  fail("ActionRow must use display.hasTimeAnchor instead of raw action.start_time for visible anchors.");
}

if (!/ActionTimeLabelStack[\s\S]*visible=\{shouldShowTimeAnchor\}/.test(energyRow) || !/visible\s*=\s*true/.test(actionTimeAnchor)) {
  fail("Action time labels must share the same visibility gate as the anchor dot.");
}

const currentDotStyle = actionStyles.match(/timeAnchorDotCurrent:\s*\{[\s\S]*?\n\s*\},/)?.[0] || "";
if (
  /backgroundColor/.test(currentDotStyle) ||
  /#1C1C1E|#000000|["']black["']/.test(currentDotStyle)
) {
  fail("Current action anchor dot must preserve the action soul color; current state may only add a subtle rim/size/shadow, never a black dot.");
}

if (
  !/\{\s*backgroundColor:\s*color\s*\}[\s\S]{0,160}isCurrent\s*&&\s*styles\.timeAnchorDotCurrent/.test(
    actionTimeAnchor,
  )
) {
  fail("ActionTimeAnchor must apply the action soul color before current-state chrome so current dots never lose their color.");
}

if (!/ActionDurationProgressFill/.test(actionDurationLayer) || !/ActionDurationScrubber/.test(actionDurationLayer)) {
  fail("ActionDurationLayer.js must own the card-integrated duration progress and minutes pill composition.");
}

if (!/renderAction\s*\(\s*action\b/.test(daseinGroups)) {
  fail("TidalDaseinGroupsView.js must reuse the shared ActionRow renderer for 朝向 actions.");
}

if (
  /selectedActions\.filter\(\(a\)\s*=>\s*a\.start_time/.test(dasein) ||
  /timedActions\[i\]\.start_time|\baction\?\.start_time|\baction\.start_time|\baction\.end_time/.test(dasein)
) {
  fail("DaseinView must use normalized actionTime helpers for timed action filtering and current action detection.");
}

if (/\baction\.start_time|\baction\.end_time/.test(daseinGroups)) {
  fail("TidalDaseinGroupsView must use actionTime helpers for grouped action anchors and durations.");
}

if (/\baction\.start_time|\baction\.end_time/.test(model)) {
  fail("useTidalTimelineModel must use actionTime helpers for current action detection.");
}

if (/\baction\?\.start_time|\baction\.start_time|\baction\?\.end_time|\baction\.end_time/.test(durationScrub)) {
  fail("useActionDurationScrub must use actionTime helpers for default duration limits.");
}

if (/daseinGroupBadge|group\.actions\.length/.test(daseinGroups + actionStyles)) {
  fail("朝向分组标题 must not show action-count badges; the action cards already carry the concrete actions.");
}

if (
  /compass-outline/.test(header) ||
  !/SelectionPillSurface/.test(header) ||
  !/map-outline/.test(header) ||
  !/tidalHeaderPlanningPill/.test(daseinStyles)
) {
  fail("朝向全景入口 must use the shared white pill treatment with a map icon, not the old compass/text utility.");
}

for (const token of ["actionTrackLine", "actionTrackDot", "timeDot"]) {
  if (actionRowRenderers.includes(token) || actionStyles.includes(token)) {
    fail(`ActionRow must not restore the standalone time-rail visual token (${token}).`);
  }
}

for (const token of [
  "timeCol",
  "actionTimelineContent",
  "actionTimeStack",
  "timeAnchorLine",
  "timeAnchorDot",
  "durationText",
  "actionAnchorCard",
  "actionDescription",
  "actionImagePreviewRow",
  "actionImageThumb",
  "actionMetaRow",
]) {
  if (!actionRowRenderers.includes(token)) {
    fail(`ActionRow must keep the shared time-anchor + floating-card contract (${token}).`);
  }
  if (!actionStyles.includes(token)) {
    fail(`DaseinView.actionStyles.js must own action-row visual token ${token}.`);
  }
}

if (/styles\.bar|\bbar:\s*\{/.test(actionRowRenderers + actionStyles)) {
  fail("ActionRow must not render an inner color bar; soul color belongs to the time anchor, not inside the floating card.");
}

if (!/const\s+ACTION_TIME_COL_W\s*=\s*30/.test(actionStyles)) {
  fail("ActionRow time rail must stay compact so floating action cards start near the timeline, not after a wide left gutter.");
}

if (!/const\s+ACTION_CARD_MIN_H\s*=\s*72/.test(actionStyles)) {
  fail("ActionRow floating cards must keep the 72px compact base height and grow from content, not reserve large empty space.");
}

if (!/const\s+ACTION_HEADER_TO_FIRST_ANCHOR_GAP\s*=\s*6/.test(actionStyles)) {
  fail("ActionRow title-to-first-anchor spacing must stay short so the date title and action list read as one section.");
}

if (!/const\s+ACTION_TIME_TO_CARD_GAP\s*=\s*2/.test(actionStyles)) {
  fail("ActionRow time anchor must stay close to its floating card.");
}

if (!/const\s+ACTION_ROW_GAP\s*=\s*22/.test(actionStyles)) {
  fail("ActionRow rows must use the fixed 22px breathing gap instead of ad-hoc separators.");
}

if (/actionRow:\s*\{[\s\S]{0,120}minHeight:\s*170/.test(actionStyles) || /actionRowSurface:\s*\{[\s\S]{0,160}minHeight:\s*170/.test(actionStyles)) {
  fail("ActionRow must not restore the old fixed large row height; floating cards must size from content.");
}

if (/actionAnchorCard:\s*\{[\s\S]{0,240}minHeight:\s*132/.test(actionStyles)) {
  fail("ActionRow floating cards must not restore the oversized 132px compact-card baseline.");
}

if (/actionAnchorCard:\s*\{[\s\S]{0,200}\bheight:\s*\d+/.test(actionStyles)) {
  fail("ActionRow floating cards must not use fixed height; use minHeight plus natural content growth.");
}

if (/actionCheckMark|<Ionicons\s+name=["']checkmark["']/.test(actionRowRenderers + actionStyles)) {
  fail("ActionRow must not render an extra completion check mark; minutes feedback is enough.");
}

if (/checked\s*&&\s*\{\s*backgroundColor/.test(actionRowRenderers)) {
  fail("ActionRow completion state must not paint the whole card with a gray/tint background.");
}

if (
  !/actionTitleDone:\s*\{[\s\S]{0,160}textDecorationLine:\s*["']line-through["']/.test(
    actionStyles,
  ) ||
  !/actionTitleDone:\s*\{[\s\S]{0,160}color:\s*ACTION_DONE_TEXT_COLOR/.test(actionStyles)
) {
  fail("ActionRow completion state must gray and strike through the action title.");
}

if (
  !/durationMinutesOnlyPill/.test(durationScrubberComponent) ||
  !/durationScrubValue/.test(durationScrubberComponent) ||
  !/ActionDurationProgressFill/.test(durationScrubberComponent) ||
  !/durationCardProgressFill/.test(durationScrubberComponent) ||
  !/feedbackFade/.test(durationScrubberComponent) ||
  !/scrubX/.test(durationScrubberComponent)
) {
  fail("ActionDurationScrubber must provide card-integrated drag progress plus the minutes pill feedback.");
}

if (/resolveFeedbackColor/.test(durationScrubberComponent)) {
  fail("ActionDurationScrubber must not substitute neutral/legacy colors during drag; progress fill must use the resolved action soul color.");
}

if (!/backgroundColor:\s*withAlpha\(progressColor,\s*["']2E["']/.test(durationScrubberComponent)) {
  fail("ActionDurationScrubber drag fill must stay visible and be derived from the action soul color.");
}

if (!/SCRUB_STEP_MINUTES\s*=\s*5\b/.test(durationScrub) || /return\s+10\s*;/.test(durationScrub)) {
  fail("Action duration scrub must quantize horizontal card drags in 5-minute increments, not 10-minute steps.");
}

if (
  !/resolveGestureStartRatio/.test(durationScrub) ||
  !/nativeEvent\?\.locationX/.test(durationScrub) ||
  !/locationX\s*-\s*gestureDx/.test(durationScrub) ||
  /checked\s*\?\s*maxMinutes/.test(durationScrub)
) {
  fail("Action duration scrub must initialize each gesture from the finger's local card position, never from checked/max state.");
}

if (!/\{displayMinutes\}m/.test(durationScrubberComponent)) {
  fail("Action duration scrub feedback must display minutes only, for example {displayMinutes}m.");
}

const durationScrubContractSources = [
  durationScrub,
  durationScrubberComponent,
  actionDurationLayer,
].join("\n");

const forbiddenDurationCompletionPatterns = [
  /halfComplete/i,
  /completeThreshold/i,
  /COMPLETION_THRESHOLD/,
  /OVER_HALF/i,
  /过半/,
  /超过\s*50/,
  /50%\s*[^;\n]{0,80}完成/,
  /已完成/,
  /completedLabel/i,
  /completeLabel/i,
  /onCheckIn/,
  /handleCheckIn/,
  /toggleCheckIn/,
];

for (const pattern of forbiddenDurationCompletionPatterns) {
  if (pattern.test(durationScrubContractSources)) {
    fail("Action duration scrub must stay minutes-only; horizontal swipe must not contain over-half completion, completed labels, or check-in handlers.");
  }
}

if (!/COMMIT_FEEDBACK_FADE_MS/.test(durationScrub) || /COMMIT_FEEDBACK_HIDE_MS/.test(durationScrub)) {
  fail("Action duration release feedback must fade out immediately instead of lingering as a static state.");
}

if (
  !/SCRUB_PRESS_SUPPRESS_MS/.test(durationScrub) ||
  !/suppressPressForGesture/.test(durationScrub) ||
  !/shouldSuppressPress/.test(durationScrub) ||
  !/shouldSuppressPress/.test(energyRow) ||
  !/shouldSuppressPress/.test(actionCardBody) ||
  !/TOUCH_DRAG_CANCEL_PX/.test(actionCardBody) ||
  !/horizontalDrag/.test(actionCardBody) ||
  !/onTouchMove/.test(actionCardBody)
) {
  fail("Action duration scrub must consume horizontal touch movement so swiping an action never opens action detail.");
}

if (
  !/\.\.\.pressableProps/.test(bounceable) ||
  !/<Pressable[\s\S]{0,160}\{\.\.\.pressableProps\}/.test(bounceable) ||
  /panHandlers,\s*\n/.test(actionCardBody) ||
  /<Bounceable[\s\S]{0,180}\{\.\.\.panHandlers\}/.test(actionCardBody) ||
  !/<Bounceable[\s\S]{0,260}onTouchMove=\{handleTouchMove\}/.test(actionCardBody) ||
  !/shouldSuppressPress=\{shouldSuppressPress\}/.test(energyRow) ||
  !/<View[\s\S]{0,180}\{\.\.\.panHandlers\}[\s\S]{0,120}onLayout=\{onGestureLayout\}[\s\S]{0,120}collapsable=\{false\}/.test(energyRow)
) {
  fail("Action duration scrub must capture horizontal movement on the action card geometry while the inner Bounceable consumes detail taps through the same scrub suppress guard.");
}

if (/useNativeDriver:\s*true/.test(durationScrub)) {
  fail("Action duration scrub feedback must not use native driver while the progress fill is width-driven.");
}

if (
  !/commitResult/.test(durationScrub) ||
  !/commitResult\s*===\s*false/.test(durationScrub) ||
  !/source:\s*"durationScrub"/.test(daseinHandlers) ||
  !/result\?\.cancelled/.test(daseinHandlers) ||
  !/requestCheckInValue/.test(scheduleData) ||
  !/findQuantificationTarget/.test(scheduleData) ||
  !/checkInHabit\(id,\s*dateStr,\s*value,\s*quantificationTarget\.unit\)/.test(scheduleData)
) {
  fail("Duration scrub must prompt for linked entity quantity in-place and write habit_logs.value/unit before saving focus minutes.");
}

if (/plan\?\.unit_template/.test(scheduleData) || /source:\s*"actionUnit"/.test(scheduleData)) {
  fail("Duration scrub quantification must only use explicit linked-entity units; plans.unit_template is legacy data and must not be a fallback.");
}

for (const token of ["durationCardProgressFill", "durationScrubCardPill"]) {
  if (!actionStyles.includes(token)) {
    fail(`DaseinView.actionStyles.js must own card-integrated duration visual token ${token}.`);
  }
}

for (const token of [
  "MOOD_OPTIONS",
  "durationMoodRow",
  "durationMoodButton",
  "durationScrubListOffset",
  "durationScrubTimelineOffset",
  "durationProgressTrack",
  "durationProgressFill",
  "durationScrubRail",
  "durationScrubTick",
  "durationScrubThumb",
]) {
  if (durationScrubberComponent.includes(token)) {
    fail(`ActionDurationScrubber must not restore redundant duration feedback UI (${token}).`);
  }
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

if (/const\s+weekdays\s*=|weekDayNames|周\$\{[A-Za-z_$][\w$]*\}/.test(dasein + model)) {
  fail("date exploration labels must use M月D日 only and must not append weekday text.");
}

if (
  !/function\s+HeaderTitle\s*\([\s\S]*styles\.tidalHeaderTitle/.test(header) ||
  !/hasContextTitle\s*\?\s*\(\s*<>\s*<View\s+style=\{styles\.tidalHeaderTitleSlot\}>[\s\S]*<HeaderTitle/.test(
    header,
  ) ||
  !/style=\{styles\.tidalHeaderTitleSlot\}[\s\S]*<HeaderTitle/.test(header) ||
  !/allowFontScaling=\{false\}/.test(header) ||
  !/maxFontSizeMultiplier=\{1\}/.test(header) ||
  !/isContextTitle\s*\?\s*styles\.tidalHeaderDateTitle\s*:\s*null/.test(header) ||
  !/isContextTitle/.test(header) ||
  !/tidalHeaderTitle:\s*\{[\s\S]*HOME_TEXT\.pageTitle\.fontSize[\s\S]*HOME_TEXT\.pageTitle\.lineHeight[\s\S]*HOME_TEXT\.pageTitle\.fontWeight/.test(
    daseinStyles,
  ) ||
  !/tidalHeaderDateTitle:\s*\{[\s\S]*HOME_TEXT\.pageTitle\.fontSize\s*-\s*3[\s\S]*HOME_TEXT\.pageTitle\.lineHeight[\s\S]*HOME_TEXT\.pageTitle\.fontWeight/.test(
    daseinStyles,
  )
) {
  fail("date exploration title and mode title must use the same Tidal header component, with date optical sizing corrected against HOME_TEXT.pageTitle.");
}

if (
  !/style=\{styles\.tidalHeaderRow\}/.test(header) ||
  !/style=\{styles\.tidalHeaderLeft\}/.test(header) ||
  !/style=\{styles\.tidalHeaderRight\}/.test(header) ||
  !/style=\{styles\.tidalHeaderIconButton\}/.test(header)
) {
  fail("TidalFlowHeader.js must keep mode title, focus timer, and diary entry vertically centered through shared header styles.");
}

if (
  /journal-outline|note-edit-outline/.test(header) ||
  !/const\s+DIARY_ICON_IDLE_COLOR\s*=\s*["']rgba\(28,\s*28,\s*30,\s*0\.72\)["']/.test(
    header,
  ) ||
  !/const\s+DIARY_ICON_SIZE\s*=\s*22/.test(header) ||
  !/const\s+DIARY_ICON_ACTIVE_DURATION\s*=\s*150/.test(header) ||
  !/const\s+DIARY_ICON_IDLE_DURATION\s*=\s*130/.test(header) ||
  !/function\s+AnimatedDiaryIcon\s*\(\s*\{\s*isDiaryView,\s*titleColor\s*\}\s*\)/.test(header) ||
  !/Animated\.timing\s*\(\s*diaryIconProgress/.test(header) ||
  !/useNativeDriver:\s*true/.test(header) ||
  !/name="notebook-edit-outline"/.test(header) ||
  !/name="notebook-edit"/.test(header) ||
  !/size=\{DIARY_ICON_SIZE\}/.test(header) ||
  !/color=\{DIARY_ICON_IDLE_COLOR\}/.test(header) ||
  !/color=\{titleColor\}/.test(header) ||
  !/tidalHeaderDiaryIconStack/.test(daseinStyles) ||
  !/tidalHeaderDiaryIconLayer/.test(daseinStyles)
) {
  fail("TidalFlowHeader diary entry must keep the original 22px notebook icon pair and animate active state with a restrained cross-fade.");
}

if (/sectionHeaderRow,\s*\{[\s\S]*minHeight:\s*32/.test(header)) {
  fail("TidalFlowHeader.js must not restore inline header sizing that breaks title/tool vertical alignment.");
}

if (/radio-button-on-outline|timer-outline/.test(header)) {
  fail("TidalFlowHeader.js must not restore standalone title icons or timer icons for 当下/focus.");
}

if (
  !/focusTimerPill/.test(header) ||
  !/focusTimerText/.test(header) ||
  !/focusTimerUnitText/.test(header + actionStyles) ||
  !/function\s+FocusDurationText/.test(header) ||
  !/hourglass-outline/.test(header) ||
  !/focusDisplay\s*=\s*["']0m["']/.test(header) ||
  !/value=\{focusDisplay\}/.test(header) ||
  />00:00</.test(header) ||
  /padStart\(2,\s*["']0["']\)\}:\$\{String\(m\)\.padStart\(2,\s*["']0["']\)/.test(daseinData) ||
  /min`/.test(daseinData) ||
  !/return\s+`\$\{m\}m`/.test(daseinData) ||
  !/return\s+`\$\{h\}h`/.test(daseinData) ||
  !/return\s+`\$\{h\}h\$\{String\(m\)\.padStart\(2,\s*["']0["']\)\}m`/.test(
    daseinData,
  )
) {
  fail("TidalFlowHeader.js must render the focus timer as a compact hourglass pill with semantic duration such as 45m or 5h10m and lighter unit text.");
}

if (
  !/\{hasContextTitle\s*\?\s*\([\s\S]{0,900}<View\s+style=\{styles\.focusTimerPill\}[\s\S]{0,500}\{focusDisplay\}/.test(
    header,
  )
) {
  fail("TidalFlowHeader.js must show the same read-only focus duration pill next to non-today date context titles.");
}

if (
  !/const\s+modeLabel\s*=\s*isDaseinView\s*\?/.test(header) ||
  !/schedule\.header\.direction/.test(header) ||
  !/schedule\.header\.now/.test(header)
) {
  fail("TidalFlowHeader.js must derive the visible mode label from isDaseinView/viewMode state through the language layer.");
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

if (/onStartShouldSetPanResponder:\s*\(\)\s*=>\s*true/.test(durationScrub)) {
  fail("duration scrubber must not claim touch start before horizontal axis lock.");
}

if (
  !/absDx\s*>\s*AXIS_LOCK_PX/.test(durationScrub) ||
  !/absDx\s*>\s*absDy\s*\*\s*AXIS_LOCK_RATIO/.test(durationScrub)
) {
  fail("duration scrubber must axis-lock horizontal movement before locking parent scroll.");
}

if (/durationScrubListOffset|durationScrubTimelineOffset/.test(actionRowRenderers)) {
  fail("duration progress must not render as a separate track below the action card.");
}

if (!/ActionDurationProgressFill/.test(actionRowRenderers)) {
  fail("action rows must use the card-integrated duration progress fill.");
}

if (/styles\.actionDescription,\s*\{\s*color:\s*ac\.text2\s*\}/.test(actionCardBody)) {
  fail("Action card body text is content, not metadata; descriptions must not use metadata gray.");
}

if (
  !/ACTION_DESCRIPTION_ACTIVE_COLOR\s*=\s*["']rgba\(28,28,30,0\.78\)["']/.test(actionStyles) ||
  !/ACTION_DONE_TEXT_COLOR\s*=\s*["']#8E8E93["']/.test(actionStyles) ||
  !/const\s+titleTextColor\s*=\s*checked\s*\?\s*ACTION_DONE_TEXT_COLOR\s*:\s*ac\.text1/.test(
    actionCardBody,
  ) ||
  !/const\s+descriptionTextColor\s*=\s*checked[\s\S]{0,100}\?\s*ACTION_DONE_TEXT_COLOR[\s\S]{0,100}:\s*ACTION_DESCRIPTION_ACTIVE_COLOR/.test(
    actionCardBody,
  ) ||
  !/checked\s*&&\s*styles\.actionDescriptionDone/.test(actionCardBody) ||
  !/actionDescriptionDone:\s*\{[\s\S]{0,120}color:\s*ACTION_DONE_TEXT_COLOR/.test(actionStyles)
) {
  fail("Action card descriptions must use the softer content preview color while active and fade to gray when completed.");
}

if (
  !/function\s+resolveActionSoul/.test(actionHelpers) ||
  !/getExplicitSoulType\(parent\?\.color_type\)/.test(actionHelpers) ||
  !/getExplicitSoulType\(grandParent\?\.color_type\)/.test(actionHelpers) ||
  !/const\s+soul\s*=\s*resolveActionSoul\(action,\s*planMap\)/.test(actionHelpers)
) {
  fail("action display enrichment must inherit project/goal soul color when an action has no explicit soul color.");
}

if (!/ActionDurationScrubber/.test(actionRowRenderers)) {
  fail("action rows must share ActionDurationScrubber.");
}

console.log("Tidal pointer layout contract OK: 首页当下 owns action rows and old riverbed/pointer code stays deleted.");
