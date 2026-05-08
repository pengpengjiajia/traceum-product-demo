const {
  exitIfFailures,
  readSource,
  requireInSource,
  requireNotInSource,
} = require("./lib/auditContractUtils");

const appNavigatorSource = readSource("src/navigation/AppNavigator.js");
const scheduleRoutesSource = readSource("src/features/Schedule/routes.js");
const schedulePlanDetailSource = readSource(
  "src/features/Schedule/screens/SchedulePlanDetailScreen.js",
);
const scheduleModalsSource = readSource(
  "src/features/Schedule/components/ScheduleModals.js",
);
const thoughtsModalsSource = readSource(
  "src/features/Thought/components/ThoughtsModals.js",
);
const planNavigationSource = readSource("src/shared/hooks/usePlanNavigation.ts");
const planPanoramaSource = readSource(
  "src/features/Schedule/screens/PlanPanoramaScreen.js",
);
const scheduleScreenSource = readSource(
  "src/features/Schedule/screens/ScheduleScreen.js",
);
const thoughtsScreenSource = readSource("src/features/Thought/screens/ThoughtsScreen.js");
const thoughtsActionsSource = readSource(
  "src/features/Thought/hooks/useThoughtsScreenActions.js",
);
const actionHelpersSource = readSource("src/features/Schedule/utils/actionHelpers.js");
const projectProgressSource = readSource(
  "src/features/Schedule/utils/projectProgress.js",
);
const visionDetailSource = readSource(
  "src/features/Schedule/components/VisionDetailModal.js",
);
const useVisionDetailSource = readSource(
  "src/features/Schedule/hooks/useVisionDetail.ts",
);
const horizontalDetailModalSource = readSource(
  "src/features/Schedule/components/ScheduleHorizontalDetailModal.js",
);
const planDetailSource = readSource(
  "src/features/Schedule/components/PlanDetailModal.js",
);
const planDetailBodySource = readSource(
  "src/features/Schedule/components/plan-detail/PlanDetailBody.js",
);
const projectDetailSource = readSource(
  "src/features/Schedule/components/ProjectDetailModal.js",
);
const projectDetailBodySource = readSource(
  "src/features/Schedule/components/project-detail/ProjectDetailBody.js",
);
const projectActionRowSource = readSource(
  "src/features/Schedule/components/project-detail/ProjectActionRow.js",
);
const projectDetailAuxModalsSource = readSource(
  "src/features/Schedule/components/project-detail/ProjectDetailAuxModals.js",
);
const actionDetailSource = readSource(
  "src/features/Schedule/components/ActionDetailModal.js",
);
const actionDetailHookSource = readSource(
  "src/features/Schedule/hooks/useActionDetail.ts",
);
const scheduleDetailSpacingSource = readSource(
  "src/features/Schedule/components/scheduleDetailSpacing.js",
);
const scheduleDetailTypographySource = readSource(
  "src/features/Schedule/components/scheduleDetailTypography.js",
);
const schedulePlanPeriodSectionSource = readSource(
  "src/features/Schedule/components/SchedulePlanPeriodSection.js",
);
const scheduleThoughtPreviewCardSource = readSource(
  "src/features/Schedule/components/ScheduleThoughtPreviewCard.js",
);
const customCalendarModalSource = readSource(
  "src/shared/components/ui/CustomCalendarModal.js",
);
const wheelPickerSource = readSource("src/shared/components/ui/WheelPicker.js");
const wheelPickerSheetSource = readSource("src/shared/components/ui/WheelPickerSheet.js");
const wheelPickerTokensSource = readSource(
  "src/shared/components/ui/wheelPickerTokens.js",
);
const actionDetailStylesSource = readSource(
  "src/features/Schedule/components/ActionDetailModal.styles.js",
);
const planDetailStylesSource = readSource(
  "src/features/Schedule/components/PlanDetailModal.styles.js",
);
const projectDetailStylesSource = readSource(
  "src/features/Schedule/components/ProjectDetailModal.styles.js",
);
const visionDetailStylesSource = readSource(
  "src/features/Schedule/components/VisionDetailModal.styles.js",
);
const actionDetailContentSource = readSource(
  "src/features/Schedule/components/action-detail/ActionDetailContent.js",
);
const actionDetailLinkedEntitiesSource = readSource(
  "src/features/Schedule/components/action-detail/ActionDetailLinkedEntitiesSection.js",
);
const actionDetailScheduleSectionSource = readSource(
  "src/features/Schedule/components/action-detail/ActionDetailScheduleSection.js",
);
const actionDetailAuxModalsSource = readSource(
  "src/features/Schedule/components/action-detail/ActionDetailAuxModals.js",
);
const actionDetailLifecycleSource = readSource(
  "src/features/Schedule/hooks/useActionDetail.lifecycle.ts",
);
const actionDetailMetricsSource = readSource(
  "src/features/Schedule/hooks/useActionDetail.metrics.ts",
);
const actionDateFilterSource = readSource(
  "src/features/Schedule/utils/actionDateFilter.js",
);
const useDaseinDataSource = readSource("src/features/Schedule/hooks/useDaseinData.js");
const usePlanActionsSource = readSource("src/shared/hooks/usePlanActions.js");
const contextPickerSource = readSource("src/shared/components/domain/ContextPicker.js");
const contextPickerContextModeSource = readSource(
  "src/shared/components/domain/context-picker/ContextPickerContextMode.js",
);
const contextPickerDataSource = readSource(
  "src/shared/components/domain/context-picker/contextPickerData.js",
);
const selectionPillSource = readSource("src/shared/components/ui/SelectionPill.js");
const itemQueriesSource = readSource("src/shared/database/items/itemQueries.js");
const planLinksSource = readSource("src/shared/database/plans/links.js");
const stageDbSource = readSource("src/shared/database/plans/stages.ts");
const planningRuntimeMigrationsSource = readSource(
  "src/shared/database/migrations/planningRuntimeMigrations.js",
);
const runCoreMigrationsSource = readSource(
  "src/shared/database/migrations/runCoreMigrations.js",
);
const detailModalSkillSource = readSource(
  ".agents/skills/mod-goal-system/resources/detail-modals.md",
);
const modGoalSkillSource = readSource(".agents/skills/mod-goal-system/SKILL.md");
const actionDetailSkillSource = readSource(
  ".agents/skills/mod-schedule-homepage/resources/action-detail.md",
);

const failures = [];

requireInSource(
  failures,
  appNavigatorSource,
  "scheduleRoutes",
  "AppNavigator is not injecting Schedule native stack detail routes",
);
requireInSource(
  failures,
  scheduleRoutesSource,
  'name: "SchedulePlanDetail"',
  "Schedule routes are missing SchedulePlanDetail",
);
requireInSource(
  failures,
  scheduleRoutesSource,
  'presentation: "card"',
  "SchedulePlanDetail must use native stack card presentation",
);
requireInSource(
  failures,
  scheduleRoutesSource,
  "gestureEnabled: true",
  "SchedulePlanDetail must explicitly enable native stack gestures",
);
requireInSource(
  failures,
  scheduleRoutesSource,
  "fullScreenGestureEnabled: true",
  "SchedulePlanDetail must enable full-screen horizontal swipe back",
);
requireInSource(
  failures,
  scheduleRoutesSource,
  'gestureDirection: "horizontal"',
  "SchedulePlanDetail must use horizontal native stack gestures",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "<VisionDetailModal",
  "SchedulePlanDetailScreen is not hosting the goal detail component",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "nativeStack",
  "SchedulePlanDetailScreen is not using nativeStack detail content mode",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  'navigation.push("SchedulePlanDetail"',
  "SchedulePlanDetailScreen must push nested project/action details on the native stack",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "onAddHabit={(projectId) => openHabitCreator(projectId)}",
  "SchedulePlanDetailScreen project detail add-action callback is not opening the native action creator",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "PlanDraftCreateModal",
  "SchedulePlanDetailScreen must host the thought-origin project/goal confirmation page",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  'detailType === "project-create" || detailType === "goal-create"',
  "SchedulePlanDetailScreen must route thought-origin project/goal drafts to create confirmation",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "handleCreatePlanFromDraft",
  "SchedulePlanDetailScreen must create copied project/goal plans only from the confirmation handler",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  'await createPlantLink(sourceThoughtIdText, "thought", String(created.id), type);',
  "SchedulePlanDetailScreen must create plant links after confirming thought-origin planning",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "initialTitle={createDraft?.title || null}",
  "SchedulePlanDetailScreen must seed action creation with the thought title when establishing planning",
);
requireInSource(
  failures,
  schedulePlanDetailSource,
  "parentPlan={parentPlan}",
  "SchedulePlanDetailScreen native action creator is not receiving the selected project parent",
);
requireInSource(
  failures,
  planNavigationSource,
  'navigation.navigate("SchedulePlanDetail"',
  "usePlanNavigation must open planning details through the native stack route",
);
[
  "setSelectedPlan:",
  "setSelectedProject:",
  "setIsVisionDetailVisible",
  "setIsHabitDetailVisible",
  "setIsPlanDetailVisible",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    planNavigationSource,
    snippet,
    `usePlanNavigation must not keep legacy detail Modal state dependencies: ${snippet}`,
  ),
);
requireInSource(
  failures,
  scheduleScreenSource,
  'detailType: "habit-create"',
  "ScheduleScreen action creation must route to the native action creator",
);
requireInSource(
  failures,
  scheduleScreenSource,
  'navigation.navigate("SchedulePlanDetail"',
  "ScheduleScreen action/project creation must use SchedulePlanDetail native stack",
);
requireNotInSource(
  failures,
  scheduleScreenSource,
  "planCreator.handleOpenHabitCreator",
  "ScheduleScreen must not open the legacy action create Modal",
);
requireNotInSource(
  failures,
  scheduleScreenSource,
  "planCreator.handleCreateAction",
  "ScheduleScreen must not open the legacy timed action create Modal",
);
requireInSource(
  failures,
  planPanoramaSource,
  'navigation.push("SchedulePlanDetail"',
  "PlanPanoramaScreen must push planning details through the native stack route",
);
requireInSource(
  failures,
  thoughtsScreenSource,
  'navigation.navigate("SchedulePlanDetail", {\n      detailType: "habit",\n      plan,',
  "ThoughtsScreen quantification path must open action detail through native SchedulePlanDetail",
);
requireNotInSource(
  failures,
  thoughtsScreenSource,
  "setSelectedPlan(plan);\n    setIsHabitDetailVisible(true);",
  "ThoughtsScreen must not reopen the legacy action detail modal from quantification callbacks",
);
requireInSource(
  failures,
  thoughtsActionsSource,
  'navigation.navigate("SchedulePlanDetail", {\n          detailType: "goal",\n          plan: newPlan,',
  "ThoughtsScreen new vision path must open goal detail through native SchedulePlanDetail",
);
requireNotInSource(
  failures,
  thoughtsActionsSource,
  "setIsVisionDetailVisible(true)",
  "ThoughtsScreen actions must not use the legacy vision detail modal as the active goal entry",
);
requireInSource(
  failures,
  planDetailSource,
  "const handleOpenThoughtTemplate = useCallback",
  "PlanDetailModal is not routing the detail thought preview to BioDetail",
);
requireInSource(
  failures,
  planDetailSource,
  'navigation.navigate("BioDetail"',
  "PlanDetailModal is not opening the project BioDetail template",
);
requireInSource(
  failures,
  planDetailBodySource,
  "ScheduleThoughtPreviewCard",
  "PlanDetailBody is missing the unified thought preview card",
);
requireNotInSource(
  failures,
  planDetailSource,
  "getOrCreatePlanningBoard",
  "PlanDetailModal must not open the panorama board directly",
);
requireNotInSource(
  failures,
  planDetailSource,
  "handleOpenWhiteboard",
  "PlanDetailModal still exposes a deprecated whiteboard entry handler",
);
requireNotInSource(
  failures,
  planDetailBodySource,
  "onOpenWhiteboard",
  "PlanDetailBody still renders a deprecated whiteboard entry",
);

[
  ["VisionDetailModal", visionDetailSource],
  ["PlanDetailModal", planDetailSource],
  ["ProjectDetailModal", projectDetailSource],
  ["ActionDetailModal", actionDetailSource],
].forEach(([label, source]) => {
  requireInSource(
    failures,
    source,
    "ScheduleHorizontalDetailModal",
    `${label} is not using the unified horizontal detail modal`,
  );
  requireNotInSource(
    failures,
    source,
    'animationType="fade"',
    `${label} root modal still uses fade transition`,
  );
});

requireInSource(
  failures,
  horizontalDetailModalSource,
  "nativeStack",
  "ScheduleHorizontalDetailModal is missing native stack content mode",
);
requireInSource(
  failures,
  horizontalDetailModalSource,
  'animationType="none"',
  "ScheduleHorizontalDetailModal root modal should enter without fade/slide transition",
);
requireInSource(
  failures,
  horizontalDetailModalSource,
  "onMoveShouldSetPanResponderCapture",
  "ScheduleHorizontalDetailModal should capture right-swipe gestures from nested content",
);
requireInSource(
  failures,
  horizontalDetailModalSource,
  "if (!finished)",
  "ScheduleHorizontalDetailModal should ignore interrupted close animations",
);
requireInSource(
  failures,
  horizontalDetailModalSource,
  "const afterClose = closeCallbackRef.current;",
  "ScheduleHorizontalDetailModal should run afterClose only after exit animation",
);
requireNotInSource(
  failures,
  scheduleModalsSource,
  "setSelectedProject((prev) => ({",
  "ScheduleModals must not reopen ProjectDetail after BioDetail save",
);
requireNotInSource(
  failures,
  planPanoramaSource,
  "setSelectedProject((prev) => ({",
  "PlanPanoramaScreen must not reopen ProjectDetail after BioDetail save",
);
[
  ["ScheduleModals", scheduleModalsSource],
  ["ThoughtsModals", thoughtsModalsSource],
].forEach(([label, source]) => {
  requireNotInSource(
    failures,
    source,
    "setIsHabitDetailVisible(true)",
    `${label} must not reopen the legacy action detail modal from project children`,
  );
  requireNotInSource(
    failures,
    source,
    "setSelectedProject(proj)",
    `${label} must not reopen the legacy project detail modal from goal children`,
  );
});
requireInSource(
  failures,
  actionDetailSource,
  'navigation.navigate("BioDetail"',
  "ActionDetailModal must route the one-line note entry to BioDetail",
);
['type: "stage"', "return stage.id;"].forEach((snippet) =>
  requireNotInSource(
    failures,
    useVisionDetailSource,
    snippet,
    `useVisionDetail must not expose stage BioDetail editing from goal detail: ${snippet}`,
  ),
);
requireInSource(
  failures,
  planNavigationSource,
  "return stage.id;",
  "usePlanNavigation stage BioDetail template must return the stage id after save",
);
requireNotInSource(
  failures,
  actionDetailContentSource,
  "ScheduleThoughtPreviewCard",
  "ActionDetailContent must render the lightweight one-line note entry instead of the thought preview card",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "actionPlainTextBox",
  "ActionDetailContent is missing the one-line action note entry",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "actionPlainTextLabel",
  "ActionDetailContent must render the note as a labeled bottom entry, not a top identity row",
);
requireInSource(
  failures,
  actionDetailContentSource,
  'name="document-text-outline"',
  "ActionDetailContent note entry must use the same naked icon rhythm as other action attributes",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "<ActionDetailScheduleSection detail={detail} />\n\n      <Bounceable",
  "ActionDetailContent must place the one-line note entry after schedule attributes and before linked entities",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "备注",
  "ActionDetailContent note entry must label the one-line preview as 备注",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "添加备注",
  "ActionDetailContent must use 添加备注 as the empty note entry",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "numberOfLines={1}",
  "ActionDetailContent note entry must stay one line by default",
);
requireNotInSource(
  failures,
  actionDetailContentSource,
  "ActionDetailSummarySection",
  "ActionDetailContent must not render a standalone action unit section; units belong only to linked entities",
);
requireNotInSource(
  failures,
  actionDetailContentSource,
  "hasLinkedEntityUnit",
  "ActionDetailContent must not derive standalone unit visibility; action units are not a separate UI concept",
);
requireNotInSource(
  failures,
  actionDetailHookSource,
  "tempUnit",
  "ActionDetail hook must not keep standalone action unit state; units belong only to habit_items",
);
requireInSource(
  failures,
  usePlanActionsSource,
  "行动单位只来自关联实体，不写 plans.unit_template",
  "usePlanActions must document that action creation never writes a standalone unit template",
);
requireInSource(
  failures,
  usePlanActionsSource,
  "colorType,\n                null,\n                freqType",
  "usePlanActions must pass null for unit_template when creating actions",
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  "clear_legacy_habit_unit_templates_v1",
  "Planning migrations must clear legacy standalone action unit templates",
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  "unit_template = NULL",
  "Planning migrations must remove legacy habit unit_template values",
);
requireInSource(
  failures,
  runCoreMigrationsSource,
  "clearLegacyHabitUnitTemplates(db)",
  "Core migrations must run the legacy habit unit cleanup",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  "onPress={openUnitPicker}",
  "Linked entity row press must open the unit picker",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  "onLongPress={confirmUnlink}",
  "Linked entity row long press must expose unlink instead of hijacking unit selection",
);
requireInSource(
  failures,
  planLinksSource,
  "unlinkHabitFromItem",
  "Habit-item links must have an explicit unlink API that only removes the habit_items relation",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  'import SelectionPill from "@shared/components/ui/SelectionPill"',
  "Linked entity unit picker must reuse the shared SelectionPill selected chrome",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  "surfaceStyle={styles.unitPillSurface}",
  "Linked entity unit picker must use shared pill surfaces instead of local active colors",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  '单位：{hasExplicitUnit ? item.link_unit : "设置单位"}',
  "Linked entity cards must show the explicit unit as the unit source",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  'const QUICK_UNITS = ["次", "km", "页"];',
  "Linked entity unit picker default quick units must stay non-time and non-duplicated",
);
const linkedEntityQuickUnits =
  actionDetailLinkedEntitiesSource.match(/const QUICK_UNITS = \[([^\]]*)\];/)?.[1] || "";
["h", "min", "小时", "分钟", "米", "千米"].forEach((forbiddenUnit) => {
  if (linkedEntityQuickUnits.includes(`"${forbiddenUnit}"`)) {
    failures.push(
      `Linked entity unit picker must not include ${forbiddenUnit} in default quick units; use custom units or action time/focus records instead`,
    );
  }
});
requireInSource(
  failures,
  actionDetailSkillSource,
  "默认快捷单位只保留 `次 / km / 页 / + 自定义`",
  "Action detail skill must lock linked entity quick units to non-time, non-duplicated defaults",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "默认快捷单位只保留 `次 / km / 页 / + 自定义`",
  "Goal detail resource must lock linked entity quick units to non-time, non-duplicated defaults",
);
requireInSource(
  failures,
  actionDetailStylesSource,
  "width: 34,",
  "Action detail linked entity thumbnail must stay lightweight and not overpower the execution attributes",
);
requireInSource(
  failures,
  actionDetailStylesSource,
  "height: 34,",
  "Action detail linked entity thumbnail must stay lightweight and not overpower the execution attributes",
);
requireInSource(
  failures,
  actionDetailStylesSource,
  "borderRadius: 17,",
  "Action detail linked entity thumbnail must stay lightweight and circular",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "(当天)",
  "Action detail date summary must render same-day actions as a plain date, without 当天",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  "SchedulePlanPeriodSection",
  "Action detail date range must use the shared plan-period section",
);
requireNotInSource(
  failures,
  actionDetailStylesSource,
  "paddingHorizontal: 14,\n      paddingVertical: 2,",
  "Action execution attributes must align with note/linked-entity content width, without nested horizontal padding",
);
requireInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "formatPlanPeriodDate",
  "Action detail date range must normalize to the unified YYYY.MM.DD visual format",
);
requireInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "normalizePlanPeriodDate",
  "Shared plan-period section must normalize timestamp/ISO legacy values before rendering",
);
requireInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "/^\\d{10,13}$/",
  "Shared plan-period section must not leak numeric timestamps into the UI",
);
requireInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "日期",
  "Action detail date range must render with the unified two-character date label",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  "styles.frequencySubSection",
  "Action detail frequency editor must expand inline inside the execution detail block",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  'import SelectionPill from "@shared/components/ui/SelectionPill"',
  "Action detail frequency editor must reuse the shared SelectionPill selected chrome",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  "configureLinearExpansion",
  "Action detail expandable rows must use the shared linear expansion helper",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  "LayoutAnimation.Types.linear",
  "Action detail frequency expansion must animate linearly instead of popping in",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "styles.freqEditContainer",
  "Action detail frequency editor must not use the old detached frequency container",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "styles.freqTypeSegment",
  "Action detail frequency editor must not use the old standalone segmented control",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  '{ label: "待办", value: "none" }',
  "Action detail frequency editor must not expose todo/none as a visible repeat option; no selected repeat means todo",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  ">重复</Text>",
  "Action detail frequency expanded controls must not repeat the left label '重复'",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  'const nextFrequencyType = tempFreqType === option.value ? "none" : option.value;',
  "Action detail frequency pills must toggle off to none when the selected option is tapped again",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  "setFreqEnabled(nextFrequencyEnabled);",
  "Action detail frequency enabled state must derive from the next frequency value",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  'updatePlanFrequency(habit.id, nextFrequencyType, "")',
  "Action detail frequency persistence must write the toggled next value, including none",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "<Switch",
  "Action detail time/frequency rows must use value + chevron disclosure rows, not Switch controls",
);
requireInSource(
  failures,
  actionDetailScheduleSectionSource,
  "setIsEditingFreq(true);",
  "Action detail frequency selections must keep the editor expanded instead of auto-collapsing",
);
requireInSource(
  failures,
  actionDetailMetricsSource,
  'frequencyType: tempFreqType || "none"',
  "Action detail metrics must treat empty frequency as todo/none instead of daily",
);
requireNotInSource(
  failures,
  actionDetailMetricsSource,
  'frequencyType: tempFreqType || "daily"',
  "Action detail metrics must not fallback missing frequency to daily",
);
requireInSource(
  failures,
  actionDateFilterSource,
  "const freqType = action.frequency_type || 'none';",
  "Action projection must default missing frequency to none/todo, not daily",
);
requireInSource(
  failures,
  actionDateFilterSource,
  "getFirstCompletionInRange",
  "Action projection must account for one-time todo completion within its date range",
);
requireInSource(
  failures,
  actionDateFilterSource,
  "if (firstCompletion && dateStr > firstCompletion)",
  "Completed no-frequency todos must disappear from later dates in the range",
);
requireInSource(
  failures,
  useDaseinDataSource,
  "shouldShowActionOnDate(p, selectedDate, habitLogs[p.id])",
  "Dasein action projection must pass completion logs into the date filter",
);
requireInSource(
  failures,
  actionDetailLifecycleSource,
  "shouldResetTransientPanels",
  "Action detail lifecycle must not reset the expanded frequency panel on every parent reload",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "styles.weekBtnActive",
  "Action detail weekday selection must not use the old blue active style",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "styles.frequencyChoiceBtnActive",
  "Action detail repeat selection must not use a local active pill style",
);
requireNotInSource(
  failures,
  actionDetailStylesSource,
  "freqEditContainer",
  "Action detail styles must not keep the old detached frequency container",
);
requireNotInSource(
  failures,
  actionDetailStylesSource,
  "freqTypeSegment",
  "Action detail styles must not keep the old standalone frequency segment",
);
requireNotInSource(
  failures,
  actionDetailStylesSource,
  "weekBtnActive",
  "Action detail styles must not keep the old blue weekday active style",
);
requireNotInSource(
  failures,
  actionDetailStylesSource,
  "#007AFF",
  "Action detail styles must not use the legacy iOS blue selected/action color",
);
requireNotInSource(
  failures,
  actionDetailStylesSource,
  "frequencyChoiceBtnActive",
  "Action detail styles must not keep local active chrome for repeat pills",
);
requireInSource(
  failures,
  actionDetailSkillSource,
  "频率折叠同源",
  "Action detail skill must document the inline frequency disclosure contract",
);
requireInSource(
  failures,
  actionDetailSkillSource,
  "SelectionPill",
  "Action detail skill must document that frequency selection reuses SelectionPill",
);
requireInSource(
  failures,
  actionDetailSkillSource,
  "开始时间 / 结束时间",
  "Action detail skill must document the plain time-picker tab labels",
);
requireInSource(
  failures,
  actionDetailSkillSource,
  "wheelPickerTokens",
  "Action detail skill must document that time wheels share the date-wheel axis tokens",
);
requireInSource(
  failures,
  customCalendarModalSource,
  "wheelPickerTokens",
  "CustomCalendarModal must consume the shared wheel picker tokens",
);
requireInSource(
  failures,
  customCalendarModalSource,
  "WheelPickerSheet",
  "CustomCalendarModal must render through the shared bottom wheel picker sheet",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  "WheelPickerSheet",
  "Action detail time picker must render through the shared bottom wheel picker sheet",
);
requireNotInSource(
  failures,
  actionDetailAuxModalsSource,
  "<Modal visible={showTimePicker}",
  "Action detail time picker must not keep a hand-written Modal shell",
);
requireInSource(
  failures,
  wheelPickerSource,
  "wheelPickerTokens",
  "WheelPicker must consume the shared wheel picker tokens",
);
requireInSource(
  failures,
  wheelPickerSheetSource,
  'justifyContent: "flex-end"',
  "WheelPickerSheet must be a bottom sheet instead of a centered floating card",
);
requireInSource(
  failures,
  wheelPickerSheetSource,
  'confirmLabel = "完成"',
  "WheelPickerSheet must use the unified top-right completion action",
);
requireInSource(
  failures,
  wheelPickerTokensSource,
  "WHEEL_PICKER_ITEM_HEIGHT = 44",
  "Shared wheel picker tokens must define the unified 44px row height",
);
requireInSource(
  failures,
  wheelPickerTokensSource,
  "WHEEL_PICKER_VISIBLE_ITEMS = 5",
  "Shared wheel picker tokens must define the unified five-row wheel",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  "ac={ac}",
  "Action detail time wheels must receive the same adaptive colors as the time picker sheet",
);
requireNotInSource(
  failures,
  wheelPickerSource,
  "const ITEM_HEIGHT = 40",
  "WheelPicker must not keep its old independent 40px time axis",
);
requireNotInSource(
  failures,
  wheelPickerSource,
  "#007AFF",
  "WheelPicker must not keep a local blue selected state",
);
requireInSource(
  failures,
  actionDetailSkillSource,
  "不得出现“设置开始 / 设置结束”",
  "Action detail skill must prevent the redundant 设置 prefix from returning",
);
requireNotInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "(当天)",
  "Shared plan-period section must not append relative same-day text",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "<Text style={styles.detailLabel}>日期</Text>",
  "Action detail must not regress to the old plain 日期 form row for the period selector",
);
requireInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "style={styles.icon}",
  "Shared plan-period row must use the same naked icon rhythm as other action attributes",
);
requireNotInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "iconShell",
  "Shared plan-period row must not render a special circular icon shell",
);
requireNotInSource(
  failures,
  schedulePlanPeriodSectionSource,
  "platformMonospaceFontFamily",
  "Shared plan-period row must not use monospace date text that diverges from other attributes",
);
requireInSource(
  failures,
  actionDetailStylesSource,
  "width: 34,\n      height: 34,\n      borderRadius: 17,",
  "Action detail linked entity icons must stay lightweight",
);
requireInSource(
  failures,
  itemQueriesSource,
  "status NOT IN ('待购买', '告别')",
  "ContextPicker item mode must hide farewell museum items from current entity selection",
);
requireInSource(
  failures,
  planLinksSource,
  "i.status != '告别'",
  "Action detail linked entity list must hide farewell museum items",
);
requireInSource(
  failures,
  planLinksSource,
  "p.type = 'habit'",
  "Habit-item links must validate that the parent is an active habit",
);
requireInSource(
  failures,
  planLinksSource,
  "return (result?.changes || 0) > 0;",
  "Habit-item unit updates must report whether the database row was actually updated",
);
requireInSource(
  failures,
  contextPickerSource,
  'targetType === "action") return "关联项目"',
  "ContextPicker action mode must label the picker as project-only",
);
requireInSource(
  failures,
  contextPickerSource,
  'targetType === "project") return "关联长期目标"',
  "ContextPicker project mode must label the picker as goal-only",
);
requireInSource(
  failures,
  contextPickerSource,
  "isCompactContextPicker ? 0.62 : 0.78",
  "Plan and linked-action context pickers should use a shorter bottom sheet than the full entity picker",
);
requireInSource(
  failures,
  contextPickerSource,
  "!isCompactContextPicker ? (",
  "Plan and linked-action context pickers must not render a dedicated no-parent row",
);
requireNotInSource(
  failures,
  contextPickerSource,
  "无关联 (Inbox)",
  "Plan context picker must not show implementation wording in the no-parent row",
);
requireInSource(
  failures,
  contextPickerSource,
  "isSameContextSelection(selectedId, item.id)",
  "Plan context picker must clear ownership when the selected parent is tapped again",
);
requireInSource(
  failures,
  contextPickerSource,
  "if (!isPlanContextPicker)",
  "Plan context picker must keep the sheet open after choosing or clearing a parent",
);
requireInSource(
  failures,
  contextPickerSource,
  'if (type !== "project") return;',
  "ContextPicker action mode must reject non-project selections",
);
requireInSource(
  failures,
  contextPickerSource,
  'if (type !== "vision") return;',
  "ContextPicker project mode must reject non-goal selections",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "ActionProjectOnlyMode",
  "ContextPicker action mode must render the project-only tree",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "ProjectGoalOnlyMode",
  "ContextPicker project mode must render the goal-only tree",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "LinkActionOnlyMode",
  "ContextPicker linked-action mode must render the action-only list",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  'if (targetType === "link_action")',
  "ContextPicker linked-action mode must bypass the goal/stage/project tree",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "orphanActions.map((action)",
  "ContextPicker linked-action mode must list only unlinked actions",
);
requireNotInSource(
  failures,
  projectDetailAuxModalsSource,
  'targetType="link_action"\n        selectedId={null}\n        onAddNew',
  "Project linked-action picker must not duplicate the new-action entry; use the project detail + button",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "PlanContextSelectionRow",
  "Plan context picker must render goal/project choices through the shared row component",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  'import SelectionPill from "@shared/components/ui/SelectionPill"',
  "Plan context picker choices must reuse SelectionPill selected chrome",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "isSameSelection(selectedId, project.id)",
  "Plan context picker selected state must be represented by the SelectionPill capsule",
);
requireInSource(
  failures,
  contextPickerSource,
  "const CONTEXT_PICKER_SHADOW_GUARD = 16;",
  "Plan context picker must reserve shared SelectionPill selected-shadow guard spacing",
);
requireInSource(
  failures,
  contextPickerSource,
  "marginHorizontal: -CONTEXT_PICKER_SHADOW_GUARD",
  "Plan context picker ScrollView must expose horizontal shadow guard outside the visible content column",
);
requireInSource(
  failures,
  contextPickerSource,
  "paddingHorizontal: CONTEXT_PICKER_SHADOW_GUARD",
  "Plan context picker content must pad back from its shadow guard",
);
requireInSource(
  failures,
  contextPickerSource,
  "paddingTop: CONTEXT_PICKER_SHADOW_GUARD",
  "Plan context picker content must keep top selected-shadow guard spacing",
);
requireInSource(
  failures,
  contextPickerSource,
  "contextPillSelected",
  "Plan context picker must keep selected row shadows above adjacent rows",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "selected && styles.contextPillSelected",
  "Plan context picker must apply selected row z-order only to the selected SelectionPill",
);
requireInSource(
  failures,
  selectionPillSource,
  "shadowStyle={shadowStyle}",
  "SelectionPill must forward custom shadowStyle to SelectionPillSurface for shared full-row selected chrome",
);
requireInSource(
  failures,
  contextPickerSource,
  "projects={contextData.projects}",
  "ContextPicker action mode must pass raw projects so the project picker is not limited to tree-grouped projects",
);
requireInSource(
  failures,
  contextPickerContextModeSource,
  "ungrouped-projects",
  "Action project picker must fall back to raw projects that are not present in the goal/stage grouping",
);
requireInSource(
  failures,
  contextPickerDataSource,
  'targetType === "link_action"',
  "Linked-action picker must use target-aware plan filtering",
);
requireInSource(
  failures,
  contextPickerDataSource,
  'targetType === "action" ||',
  "Planning ownership pickers must use target-aware plan filtering instead of the active-only context tree",
);
requireInSource(
  failures,
  contextPickerDataSource,
  "!isFarewellPlan(plan)",
  "Planning ownership picker must keep completed but selectable plans while excluding farewell plans",
);
requireInSource(
  failures,
  contextPickerDataSource,
  'isExpiredPlanForContextPicker(plan, "project", today)',
  "Action project picker must hide expired projects from link candidates",
);
requireInSource(
  failures,
  contextPickerDataSource,
  'isExpiredPlanForContextPicker(plan, "habit", today)',
  "Project linked-action picker must hide expired actions from link candidates",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "不渲染独立“无关联”行",
  "mod-goal-system detail contract is missing the no-dedicated-row context picker rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "候选项复用 `SelectionPill`",
  "mod-goal-system detail contract is missing the SelectionPill context picker visual rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "selected shadow guard",
  "mod-goal-system detail contract is missing the context picker shadow guard rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "再次点击当前选中项清空归属",
  "mod-goal-system detail contract is missing the tap-selected-to-clear context picker rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "未过期项目作为候选",
  "mod-goal-system detail contract must require action project picker candidates to exclude expired projects",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "未关联且未过期的行动",
  "mod-goal-system detail contract must require project linked-action candidates to exclude expired actions",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "选择或取消后保持 sheet 打开",
  "mod-goal-system detail contract is missing the keep-open context picker selection rule",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  'ctx && ctx.type !== "project"',
  "ActionDetail context picker must guard against non-project parents",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  "setCreateColorType(ctx.color_type)",
  "ActionDetail create picker must inherit the selected project soul color",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  'targetType={pickerMode === "context" ? "action" : "item"}',
  "ActionDetail context picker must explicitly use action target mode",
);
requireNotInSource(
  failures,
  actionDetailContentSource,
  "disabled={isCreateMode}",
  "Action create mode note row must open BioDetail as a draft instead of being disabled",
);
requireInSource(
  failures,
  actionDetailSource,
  'source: isCreateMode ? "auto" : undefined',
  "Action create mode BioDetail draft must not auto-save a standalone thought before the action is saved",
);
requireInSource(
  failures,
  actionDetailHookSource,
  "{ images }",
  "Action create mode must pass note draft images into the final action create payload",
);
requireInSource(
  failures,
  actionDetailSkillSource,
  "创建行动时也必须允许进入 BioDetail 草稿编辑",
  "mod-schedule action detail contract must require create-mode note draft editing",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  "localParent?.id || null",
  "ActionDetail context picker selected state must ignore historical non-project parent ids",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  'label="开始时间"',
  "ActionDetail time picker start tab must use the plain start-time label",
);
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  'label="结束时间"',
  "ActionDetail time picker end tab must use the plain end-time label",
);
requireNotInSource(
  failures,
  actionDetailAuxModalsSource,
  "设置开始",
  "ActionDetail time picker tabs must not include the redundant 设置 prefix",
);
requireNotInSource(
  failures,
  actionDetailAuxModalsSource,
  "设置结束",
  "ActionDetail time picker tabs must not include the redundant 设置 prefix",
);
requireNotInSource(
  failures,
  actionDetailAuxModalsSource,
  "styles.pickerTitle",
  "ActionDetail time picker header must not render a duplicate start/end title",
);
requireInSource(
  failures,
  actionDetailLifecycleSource,
  "resolveActionProjectParent",
  "ActionDetail lifecycle must ignore historical non-project parents",
);
requireInSource(
  failures,
  actionDetailHookSource,
  'createParent?.type === "project" ? createParent.id : null',
  "ActionDetail create save must persist only a project parent id",
);
requireNotInSource(
  failures,
  actionHelpersSource,
  "parent.type === 'goal'",
  "Action display context must not treat a goal as a valid direct action parent",
);
requireInSource(
  failures,
  projectDetailAuxModalsSource,
  'ctx.type !== "vision"',
  "ProjectDetail context picker must guard against non-goal parents",
);
requireInSource(
  failures,
  projectDetailAuxModalsSource,
  "ensureSingleStageForGoal(newGoalId)",
  "ProjectDetail context picker must assign the selected goal's primary stage",
);
requireInSource(
  failures,
  projectDetailAuxModalsSource,
  "selectedId={project.parent_id || null}",
  "ProjectDetail context picker selected state must ignore stage_id",
);
requireInSource(
  failures,
  planDetailSource,
  'ctx.type !== "vision"',
  "PlanDetail context picker must guard against non-goal parents",
);
requireInSource(
  failures,
  planDetailSource,
  "ensureSingleStageForGoal(newGoalId)",
  "PlanDetail context picker must assign the selected goal's primary stage",
);
requireInSource(
  failures,
  planDetailSource,
  "selectedId={plan.parent_id || null}",
  "PlanDetail context picker selected state must ignore stage_id",
);
requireInSource(
  failures,
  stageDbSource,
  "export const ensureSingleStageForGoal",
  "stage database helpers must expose a single primary stage resolver for goals",
);
requireInSource(
  failures,
  stageDbSource,
  "assignLooseGoalProjectsToStage",
  "current-stage resolver must only assign loose or invalid goal-owned projects into the current stage",
);
requireInSource(
  failures,
  stageDbSource,
  "stage_id NOT IN (SELECT id FROM stages WHERE plan_id = ?)",
  "current-stage resolver must preserve projects already assigned to historical stages",
);
requireInSource(
  failures,
  stageDbSource,
  "export const advanceGoalStage",
  "stage database helpers must expose a goal-stage iteration helper",
);
requireInSource(
  failures,
  stageDbSource,
  "carryOpenProjects",
  "stage iteration must support carrying open projects into the next stage",
);
requireInSource(
  failures,
  stageDbSource,
  "status = ?, end_date = ?",
  "stage iteration must complete the current stage before creating the next one",
);
requireInSource(
  failures,
  stageDbSource,
  "fallbackStartDate",
  "single-stage resolver must accept fallback dates for a newly created primary stage",
);
requireInSource(
  failures,
  stageDbSource,
  "withExclusiveTransactionAsync",
  "single-stage resolver must use an exclusive transaction for get-or-create",
);
requireInSource(
  failures,
  stageDbSource,
  "stageWriteQueue",
  "stage database writes must be serialized to avoid concurrent SQLite exclusive transactions",
);
requireInSource(
  failures,
  stageDbSource,
  "isDatabaseLockedError",
  "stage database writes must detect transient SQLite locked errors",
);
requireInSource(
  failures,
  stageDbSource,
  "runWithDatabaseLockRetry",
  "stage database writes must retry transient SQLite locked errors in the helper layer",
);
requireInSource(
  failures,
  stageDbSource,
  "NON_CURRENT_STAGE_STATUSES",
  "current-stage resolver must distinguish future stages from the active current stage",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "ensurePrimaryStage",
  "Vision detail must centralize primary stage resolution before stage writes or project creation",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "goal.start_date || null",
  "Vision detail must pass goal dates when creating the primary stage fallback",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "handleSavePrimaryStageStartDate",
  "Vision detail must expose a save path for the primary stage start date",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "handleSavePrimaryStageEndDate",
  "Vision detail must expose a save path for the primary stage end date",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "handleSavePrimaryStageTitle",
  "Vision detail must expose a save path for the primary stage title",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "isEditingStageTitle",
  "Vision detail must support inline editing for the primary stage title",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "primaryStage",
  "useVisionDetail must expose the goal detail primary stage directly",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "primaryProjects",
  "useVisionDetail must expose one primary-stage project list directly",
);
requireNotInSource(
  failures,
  useVisionDetailSource,
  "stageProjects",
  "useVisionDetail must not expose legacy multi-stage project maps",
);
requireNotInSource(
  failures,
  useVisionDetailSource,
  "orphanProjects",
  "useVisionDetail must not expose an un-staged project state inside goal detail",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "setPrimaryProjects(projectsInCurrentStage)",
  "Vision detail must show only projects assigned to the current stage in the primary-stage list",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "historicalStages",
  "Vision detail must expose historical stages after stage iteration",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "handleAdvanceStage",
  "Vision detail must expose an action for advancing to the next stage",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "isAdvancingStageRef",
  "Vision detail must guard stage advancement against duplicate submissions",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "primaryStage` / `primaryProjects",
  "Goal detail resource must document the direct primary stage/project hook contract",
);
requireInSource(
  failures,
  visionDetailSource,
  "primaryProjects",
  "VisionDetailModal must render all goal-owned projects from one primary stage list",
);
requireInSource(
  failures,
  visionDetailSource,
  'title="阶段"',
  "VisionDetailModal stage section header must be the simplified 阶段 label",
);
requireNotInSource(
  failures,
  visionDetailSource,
  'title="阶段与项目"',
  "VisionDetailModal must not label the stage section as 阶段与项目",
);
requireInSource(
  failures,
  visionDetailSource,
  "primaryStageNameRow",
  "VisionDetailModal must render an inline-editable primary stage name row",
);
requireInSource(
  failures,
  visionDetailSource,
  "stageNameInput",
  "VisionDetailModal must provide an inline TextInput for the primary stage title",
);
requireInSource(
  failures,
  visionDetailSource,
  "primaryStageDateRow",
  "VisionDetailModal must render a distinct primary stage date row",
);
requireInSource(
  failures,
  visionDetailSource,
  "primaryStageProjectHeader",
  "VisionDetailModal must place add-project affordance inside the stage project area",
);
requireInSource(
  failures,
  visionDetailSource,
  "下一阶段",
  "VisionDetailModal must provide a stage iteration action in the stage section header",
);
requireNotInSource(
  failures,
  visionDetailSource,
  "进入下一阶段",
  "VisionDetailModal stage header action should use the compact 下一阶段 label",
);
requireInSource(
  failures,
  visionDetailSource,
  "stageAdvanceHeaderAction",
  "VisionDetailModal must place the stage iteration action on the stage header",
);
requireInSource(
  failures,
  visionDetailSource,
  "disabled={isAdvancingStage}",
  "VisionDetailModal must disable the stage iteration action while it is submitting",
);
requireInSource(
  failures,
  visionDetailSource,
  "historicalStages",
  "VisionDetailModal must render historical stages after stage iteration",
);
requireInSource(
  failures,
  visionDetailStylesSource,
  "stageAdvanceHeaderAction",
  "VisionDetailModal styles must include a lightweight next-stage header action",
);
requireInSource(
  failures,
  visionDetailStylesSource,
  "stageAdvanceHeaderActionDisabled",
  "VisionDetailModal styles must include a disabled state for the next-stage header action",
);
requireNotInSource(
  failures,
  visionDetailStylesSource,
  "stageAdvanceRow",
  "VisionDetailModal must not keep the next-stage action as a project-like bottom row",
);
requireInSource(
  failures,
  visionDetailStylesSource,
  "stageHistoryBlock",
  "VisionDetailModal styles must include a compact historical stage block",
);
requireInSource(
  failures,
  visionDetailSource,
  "InlineCreateAction",
  "VisionDetailModal must provide an empty-state add-project action inside the stage area",
);
requireInSource(
  failures,
  visionDetailSource,
  "showStageDateSection",
  "VisionDetailModal must let the primary stage row expand lightweight period controls",
);
requireInSource(
  failures,
  visionDetailSource,
  "选择阶段开始日期",
  "VisionDetailModal must provide a calendar entry for the primary stage period",
);
requireNotInSource(
  failures,
  visionDetailSource,
  "未分阶段项目",
  "VisionDetailModal must not render a separate un-staged project section inside a goal",
);
requireNotInSource(
  failures,
  visionDetailSource,
  "onPress={handleAddStage}",
  "VisionDetailModal must not expose add-stage as the section primary action",
);
requireInSource(
  failures,
  useVisionDetailSource,
  "handleAddProject",
  "useVisionDetail must expose one unified add-project path for the primary stage",
);
[
  "handleAddStage",
  "handleStageLongPress",
  "toggleStage",
  "handleAddProjectToStage",
  "handleAddOrphanProject",
].forEach((snippet) =>
  requireNotInSource(
    failures,
    useVisionDetailSource,
    snippet,
    `useVisionDetail must not keep legacy multi-stage controls: ${snippet}`,
  ),
);
["stageBlock", "stageHeader", "stageContent", "addProjectBtn"].forEach((snippet) =>
  requireNotInSource(
    failures,
    visionDetailStylesSource,
    snippet,
    `VisionDetailModal.styles must not keep legacy stage-card/add-project remnants: ${snippet}`,
  ),
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  "默认阶段",
  "Planning runtime migration must create a single default stage for goals without one",
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  "goal.start_date || null",
  "Planning runtime migration must seed the default stage period from the goal period",
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  "stage_id NOT IN (SELECT id FROM stages WHERE plan_id = ?)",
  "Planning runtime migration must normalize only loose or invalid projects into the current stage",
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  "UPDATE stages SET status = 'active' WHERE id = ?",
  "Planning runtime migration must mark the selected current stage as active",
);
requireInSource(
  failures,
  planningRuntimeMigrationsSource,
  '["completed", "done", "farewell", "future"]',
  "Planning runtime migration must not revive future stages as the current active stage",
);
requireNotInSource(
  failures,
  planningRuntimeMigrationsSource,
  "stages[0]?.id",
  "Planning runtime migration must create a new current stage instead of reviving completed history",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "Goal 只有一个当前 Stage",
  "mod-goal-system root skill must document the one-current-stage-per-goal contract",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "当前阶段创建必须原子化",
  "mod-goal-system root skill must document atomic current-stage creation",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "阶段迭代要留历史",
  "mod-goal-system root skill must document stage iteration history semantics",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "退避重试",
  "mod-goal-system root skill must document SQLite lock retry for single-stage creation",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "database is locked",
  "mod-goal-system detail contract must document that stage writes handle SQLite lock retries in the helper layer",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "长期目标阶段闭环",
  "mod-goal-system root skill must document the goal detail stage closure rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "不把 Stage 渲染成可折叠卡片",
  "mod-goal-system detail contract must forbid a dedicated stage card in goal detail",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "阶段名称",
  "mod-goal-system detail contract must define primary stage title editing",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "阶段日期表示当前阶段周期",
  "mod-goal-system detail contract must define goal period versus stage period",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "新增项目只有一条路径",
  "mod-goal-system detail contract must keep add-project on the single primary-stage path",
);
requireInSource(
  failures,
  stageDbSource,
  "UPDATE board_groups SET title = ? WHERE stage_id = ?",
  "updateStage must keep existing planning board stage-group titles in sync",
);
requireInSource(
  failures,
  scheduleDetailSpacingSource,
  "contentTop: 30,",
  "Schedule detail cards must define a shared top padding token",
);
[
  "rowMinHeight: 44,",
  "rowIconSize: 18,",
  "rowIconSlot: 24,",
  "rowLabelWidth: 64,",
  "sectionHeaderMinHeight: 36,",
  "listItemMinHeight: 52,",
].forEach((snippet) =>
  requireInSource(
    failures,
    scheduleDetailSpacingSource,
    snippet,
    `Schedule detail cards must define the shared internal grid token: ${snippet}`,
  ),
);
requireInSource(
  failures,
  scheduleDetailTypographySource,
  "SCHEDULE_DETAIL_TEXT",
  "Schedule detail cards must define shared typography tokens",
);
[
  ["ActionDetailModal.styles.js", actionDetailStylesSource],
  ["PlanDetailModal.styles.js", planDetailStylesSource],
  ["ProjectDetailModal.styles.js", projectDetailStylesSource],
  ["VisionDetailModal.styles.js", visionDetailStylesSource],
].forEach(([label, source]) => {
  requireInSource(
    failures,
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.contentTop",
    `${label} must use the shared detail-card top spacing token`,
  );
  requireInSource(
    failures,
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.contentX",
    `${label} must use the shared detail-card horizontal spacing token`,
  );
  requireInSource(
    failures,
    source,
    "SCHEDULE_DETAIL_TEXT",
    `${label} must use the shared detail-card typography token`,
  );
});
[
  ["SchedulePlanPeriodSection", schedulePlanPeriodSectionSource],
  ["ActionDetailModal.styles.js", actionDetailStylesSource],
  ["VisionDetailModal.styles.js", visionDetailStylesSource],
].forEach(([label, source]) => {
  requireInSource(
    failures,
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot",
    `${label} must use the shared detail row icon slot`,
  );
  requireInSource(
    failures,
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth",
    `${label} must use the shared detail row label width`,
  );
});
[
  ["PlanDetailModal.styles.js", planDetailStylesSource],
  ["ProjectDetailModal.styles.js", projectDetailStylesSource],
  ["ActionDetailModal.styles.js", actionDetailStylesSource],
  ["VisionDetailModal.styles.js", visionDetailStylesSource],
].forEach(([label, source]) => {
  requireInSource(
    failures,
    source,
    "sectionHeaderIcon",
    `${label} must define a shared section header icon slot style`,
  );
  requireInSource(
    failures,
    source,
    "SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderMinHeight",
    `${label} must use the shared section header height token`,
  );
});
requireInSource(
  failures,
  projectDetailSource,
  "handleOpenThoughtTemplate: handleEditProject",
  "ProjectDetailModal is not routing the detail note preview to BioDetail",
);
requireInSource(
  failures,
  projectDetailSource,
  'navigation.navigate("BioDetail"',
  "ProjectDetailModal is not opening the project BioDetail template",
);
requireInSource(
  failures,
  projectDetailBodySource,
  "styles.projectNoteRow",
  "ProjectDetailBody is missing the unified one-line note row",
);
requireInSource(
  failures,
  projectDetailBodySource,
  "projectNoteText",
  "ProjectDetailBody must render project content as a one-line note preview",
);
requireNotInSource(
  failures,
  projectDetailBodySource,
  "ScheduleThoughtPreviewCard",
  "ProjectDetailBody must not render the project note as a separate preview card",
);
requireInSource(
  failures,
  projectDetailSource,
  "calculateProjectProgress",
  "ProjectDetailModal must calculate progress from planned/completed action occurrences",
);
requireInSource(
  failures,
  projectProgressSource,
  "calculateActionRequiredCount",
  "Project progress utility must calculate each action's required occurrence count",
);
requireInSource(
  failures,
  projectProgressSource,
  "calculateActionCompletedCount",
  "Project progress utility must calculate completed occurrences from habit_logs",
);
requireInSource(
  failures,
  projectDetailBodySource,
  "{stats.completed}/{stats.total} 次已完成",
  "ProjectDetailBody progress copy must use occurrence counts, not action counts",
);
requireInSource(
  failures,
  projectDetailSource,
  "getProjectStatusKey",
  "ProjectDetailModal must derive project display status without mutating persisted status",
);
requireInSource(
  failures,
  projectDetailSource,
  "isProjectPastEndDate",
  "ProjectDetailModal must gate completion/overdue display on the effective project end date",
);
requireInSource(
  failures,
  projectDetailSource,
  "isProjectCompleteByProgress",
  "ProjectDetailModal must let completed progress re-surface Done only after the end date has passed",
);
requireInSource(
  failures,
  projectDetailSource,
  "getProjectStatusKey(projectDisplaySnapshot, stats)",
  "ProjectDetailModal must derive status from locally edited dates and current progress",
);
requireInSource(
  failures,
  projectDetailSource,
  "end_date: localEndDate ?? project.end_date ?? null",
  "ProjectDetailModal must hide Done immediately when a saved local end date moves into the future",
);
requireNotInSource(
  failures,
  projectDetailSource,
  "FINAL_PROJECT_STATUSES.has(status)",
  "ProjectDetailModal must not let a persisted final status override a future end date",
);
requireInSource(
  failures,
  projectDetailSource,
  "overdue",
  "ProjectDetailModal must render overdue projects as an overdue display state",
);
requireNotInSource(
  failures,
  projectDetailSource,
  "updateProjectStatus",
  "ProjectDetailModal must not auto-write overdue projects as done when opened",
);
requireNotInSource(
  failures,
  projectDetailSource,
  'targetStatus = "done"',
  "ProjectDetailModal must not treat end_date < today as project completion",
);
requireInSource(
  failures,
  projectDetailBodySource,
  "title={`关联行动 (${actions.length})`}",
  "ProjectDetailBody action section title must show action count only",
);
requireNotInSource(
  failures,
  projectDetailBodySource,
  "bicycle-outline",
  "ProjectDetailBody must use the neutral list section icon instead of the noisy bicycle icon",
);
requireNotInSource(
  failures,
  projectDetailBodySource,
  "#007AFF",
  "ProjectDetailBody must not use the legacy iOS blue add icon inside the unified detail card",
);
requireNotInSource(
  failures,
  projectDetailBodySource,
  "HabitItem",
  "ProjectDetailBody must not reuse the check-in HabitItem row for linked actions",
);
requireInSource(
  failures,
  projectActionRowSource,
  "projectActionRow",
  "Project linked action rows must use the lightweight project action row",
);
requireInSource(
  failures,
  projectActionRowSource,
  "normalizePlanPeriodDate",
  "Project linked action rows must normalize action end dates before overdue checks",
);
requireInSource(
  failures,
  projectActionRowSource,
  "getTodayDate",
  "Project linked action rows must compare overdue state against local today",
);
requireInSource(
  failures,
  projectActionRowSource,
  "FINAL_PLAN_STATUSES",
  "Project linked action rows must not mark final actions as overdue",
);
requireInSource(
  failures,
  projectActionRowSource,
  "逾期",
  "Project linked action rows must display a lightweight overdue marker",
);
requireInSource(
  failures,
  projectDetailStylesSource,
  "projectActionOverdueBadge",
  "Project linked action rows must style the overdue badge in the detail stylesheet",
);
requireNotInSource(
  failures,
  projectActionRowSource,
  "checkmark",
  "Project linked action row must not render a checkmark control",
);
requireNotInSource(
  failures,
  projectActionRowSource,
  "连续",
  "Project linked action row must not render streak/history copy",
);
requireInSource(
  failures,
  visionDetailSource,
  "SchedulePlanPeriodSection",
  "VisionDetailModal must use the shared plan-period section",
);
requireInSource(
  failures,
  planDetailBodySource,
  "SchedulePlanPeriodSection",
  "PlanDetailBody must use the shared plan-period section",
);
requireInSource(
  failures,
  projectDetailBodySource,
  "SchedulePlanPeriodSection",
  "ProjectDetailBody must use the shared plan-period section",
);
requireInSource(
  failures,
  scheduleThoughtPreviewCardSource,
  'emptyText = "添加备注"',
  "Unified thought preview should use 添加备注 as the empty one-line entry",
);
requireInSource(
  failures,
  scheduleThoughtPreviewCardSource,
  "SCHEDULE_DETAIL_CARD_SPACING.insetItemMinHeight",
  "Unified thought preview must use the shared inset item height token",
);
requireInSource(
  failures,
  scheduleThoughtPreviewCardSource,
  "SCHEDULE_DETAIL_TEXT.body",
  "Unified thought preview must use the shared detail body typography",
);
requireNotInSource(
  failures,
  projectDetailSource,
  "getOrCreatePlanningBoard",
  "ProjectDetailModal must not open the panorama board directly",
);
requireNotInSource(
  failures,
  projectDetailSource,
  "handleOpenWhiteboard",
  "ProjectDetailModal still exposes a deprecated whiteboard entry handler",
);
requireNotInSource(
  failures,
  projectDetailBodySource,
  "handleOpenWhiteboard",
  "ProjectDetailBody still renders a deprecated whiteboard entry",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "SchedulePlanDetail",
  "mod-goal-system detail contract is missing the native stack detail route rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "添加备注",
  "mod-goal-system detail contract is missing the one-line action note rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "禁止退回“今日已打卡行动数 / 行动数”",
  "mod-goal-system detail contract must forbid project progress from using today's checked action count",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "禁止在项目详情行动行里恢复打卡圈",
  "mod-goal-system detail contract must forbid check-in/streak chrome in project linked action rows",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "必要的轻量“逾期”标记",
  "mod-goal-system detail contract must require a lightweight overdue marker on project linked action rows",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "三类详情卡统一视觉合同",
  "mod-goal-system detail contract is missing the unified visual contract for goal/project/action detail cards",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "统一阅读路径",
  "mod-goal-system detail contract is missing the unified reading path for goal/project/action detail cards",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "身份区：标题 → 归属 breadcrumb / ContextPicker",
  "mod-goal-system detail contract is missing the identity-zone ordering rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "时间区：日期",
  "mod-goal-system detail contract is missing the plan-period zone rule",
);
requireInSource(
  failures,
  visionDetailSource,
  "goalNoteRow",
  "VisionDetailModal must render the long-term goal content as a lightweight one-line note row",
);
requireInSource(
  failures,
  visionDetailSource,
  "normalizePlanPeriodDate(localStartDate)",
  "VisionDetailModal calendar pickers must receive normalized plan-period dates",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "长期目标 | 日期 + 一行备注 / 定义入口",
  "mod-goal-system detail contract is missing the long-term goal content-state rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "项目 | 日期 + 一行备注入口 + 当前进度 + 行动推进",
  "mod-goal-system detail contract is missing the project content-state rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "行动 | 日期 + 时间 / 频率 / 地点等执行规则",
  "mod-goal-system detail contract is missing the action content-state rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "禁止三类详情各自定义一套日期、标题、分割线、卡片阴影或胶囊大小",
  "mod-goal-system detail contract is missing the no-visual-fork regression rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "禁止追加“当天/今天”等相对说明",
  "mod-goal-system detail contract is missing the plain date display rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "一行备注入口，位置在执行属性之后、关联实体之前",
  "mod-goal-system detail contract is missing the bottom action-note placement rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "日期行在三类详情中必须复用",
  "mod-goal-system detail contract is missing the unified plan-period visual rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "白卡内部栅格必须同源",
  "mod-goal-system detail contract is missing the shared internal grid rule",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "详情白卡栅格同源",
  "mod-goal-system root skill is missing the shared detail-card grid rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "行动归属只能是一个项目或无关联",
  "mod-goal-system detail contract is missing the action single-project parent rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "旧物博物馆馆藏不得进入行动详情的当下编辑语境",
  "mod-goal-system detail contract is missing the current-only linked entity rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "项目归属只能是一个长期目标或无关联",
  "mod-goal-system detail contract is missing the project single-goal parent rule",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "项目进度按次数汇总",
  "mod-goal-system root skill is missing the occurrence-count project progress rule",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "应完成次数由行动 `start_date/end_date/frequency_type/frequency_value` 计算",
  "mod-goal-system root skill must define how project required occurrences are calculated",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "项目状态只做日期展示态",
  "mod-goal-system root skill is missing the date-gated project status rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "把 `end_date` 从过去改到未来必须立刻隐藏 Done",
  "mod-goal-system detail contract is missing the future-end-date Done hiding rule",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "项目行动行轻量",
  "mod-goal-system root skill is missing the lightweight project action row rule",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "轻量逾期标记",
  "mod-goal-system root skill is missing the lightweight overdue-marker rule for project action rows",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "禁止复用 `HabitItem`",
  "mod-goal-system root skill must forbid reusing check-in rows in project details",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "ProjectActionRow.js",
  "mod-goal-system root owner list must include the lightweight project action row",
);
requireInSource(
  failures,
  modGoalSkillSource,
  "projectProgress.js",
  "mod-goal-system root owner list must include the project progress utility",
);

exitIfFailures(
  "Planning detail route contract audit",
  failures,
  "Planning detail route contract OK.",
);
