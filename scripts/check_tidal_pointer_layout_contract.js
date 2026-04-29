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
const actionHelpersPath = path.join(
  root,
  "src/features/Schedule/utils/actionHelpers.js",
);

const pane = fs.readFileSync(panePath, "utf8");
const layout = fs.readFileSync(layoutPath, "utf8");
const markers = fs.readFileSync(markersPath, "utf8");
const quietPane = fs.readFileSync(quietPanePath, "utf8");
const timedPane = fs.readFileSync(timedPanePath, "utf8");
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
const actionHelpers = fs.readFileSync(actionHelpersPath, "utf8");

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

if (
  !content.includes('@shared/components/ui/GlassAddButton') ||
  !content.includes('style={styles.actionAddFab}') ||
  !content.includes('icon="add"') ||
  !content.includes('size={52}') ||
  !content.includes('onAdd?.()') ||
  !/actionAddFab:\s*\{[\s\S]{0,120}position:\s*"absolute"[\s\S]{0,120}bottom:\s*90[\s\S]{0,80}right:\s*20/.test(daseinStyles)
) {
  fail("DaseinViewContent must reuse the shared GlassAddButton as the fixed bottom-right action-add FAB.");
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

if (/#0A84FF|rgba\(10,132,255|isToday\s*\?\s*accent/.test(weekStrip)) {
  fail("WeekDateStrip must not use blue for selected/today date states.");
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

if (!/aHasTime/.test(nowStrip) || !/bHasTime/.test(nowStrip) || !/showTimeAnchor/.test(nowStrip)) {
  fail("TidalNowStripPane.js must sort timed and untimed actions together and render them through ActionRow anchors.");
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
  "actionTimelineContent",
  "actionTimeStack",
  "timeAnchorLine",
  "timeAnchorDot",
  "durationText",
  "actionAnchorCard",
  "actionDescription",
  "actionMetaRow",
]) {
  if (!energyRow.includes(token)) {
    fail(`ActionRow must keep the shared time-anchor + floating-card contract (${token}).`);
  }
  if (!actionStyles.includes(token)) {
    fail(`DaseinView.actionStyles.js must own action-row visual token ${token}.`);
  }
}

if (/styles\.bar|\bbar:\s*\{/.test(energyRow + actionStyles)) {
  fail("ActionRow must not render an inner color bar; soul color belongs to the time anchor, not inside the floating card.");
}

if (!/const\s+ACTION_TIME_COL_W\s*=\s*34/.test(actionStyles)) {
  fail("ActionRow time rail must stay compact so floating action cards start near the timeline, not after a wide left gutter.");
}

if (!/const\s+ACTION_CARD_MIN_H\s*=\s*76/.test(actionStyles)) {
  fail("ActionRow floating cards must keep the 76px compact base height and grow from content, not reserve large empty space.");
}

if (!/const\s+ACTION_HEADER_TO_FIRST_ANCHOR_GAP\s*=\s*8/.test(actionStyles)) {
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

if (/actionCheckMark|<Ionicons\s+name=["']checkmark["']/.test(energyRow + actionStyles)) {
  fail("ActionRow must not render an extra completion check mark; minutes feedback is enough.");
}

if (/checked\s*&&\s*\{\s*backgroundColor/.test(energyRow + projectedAction)) {
  fail("ActionRow completion state must not paint the whole card with a gray/tint background.");
}

if (
  !/actionTitleDone:\s*\{[\s\S]{0,160}textDecorationLine:\s*["']line-through["']/.test(
    actionStyles,
  ) ||
  !/actionTitleDone:\s*\{[\s\S]{0,160}color:\s*["']#8E8E93["']/.test(actionStyles)
) {
  fail("ActionRow completion state must gray and strike through the action title.");
}

if (!/textDecorationLine:\s*checked\s*\?\s*["']line-through["']/.test(projectedAction)) {
  fail("Projected timeline action completion state must strike through the action title.");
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

if (!/COMMIT_FEEDBACK_FADE_MS/.test(durationScrub) || /COMMIT_FEEDBACK_HIDE_MS/.test(durationScrub)) {
  fail("Action duration release feedback must fade out immediately instead of lingering as a static state.");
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

if (/const\s+weekdays\s*=|weekDayNames|周\$\{[A-Za-z_$][\w$]*\}/.test(dasein + model)) {
  fail("date exploration labels must use M月D日 only and must not append weekday text.");
}

if (!/hasContextTitle\s*\?\s*\(\s*<Animated\.Text[\s\S]*styles\.sectionTitle/.test(header)) {
  fail("date exploration title must reuse DaseinView.styles.sectionTitle typography.");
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

if (/durationScrubListOffset|durationScrubTimelineOffset/.test(energyRow + projectedAction)) {
  fail("duration progress must not render as a separate track below the action card.");
}

if (!/ActionDurationProgressFill/.test(energyRow) || !/ActionDurationProgressFill/.test(projectedAction)) {
  fail("action rows and projected timeline actions must use the card-integrated duration progress fill.");
}

if (
  !/function\s+resolveActionSoul/.test(actionHelpers) ||
  !/getExplicitSoulType\(parent\?\.color_type\)/.test(actionHelpers) ||
  !/getExplicitSoulType\(grandParent\?\.color_type\)/.test(actionHelpers) ||
  !/const\s+soul\s*=\s*resolveActionSoul\(action,\s*planMap\)/.test(actionHelpers)
) {
  fail("action display enrichment must inherit project/goal soul color when an action has no explicit soul color.");
}

if (!/ActionDurationScrubber/.test(energyRow) || !/ActionDurationScrubber/.test(projectedAction)) {
  fail("action rows and projected timeline actions must share ActionDurationScrubber.");
}

console.log("Tidal pointer layout contract OK: pointer state and timeline model ownership are separated.");
