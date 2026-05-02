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
const scheduleModalsSource = readSource("src/features/Schedule/components/ScheduleModals.js");
const planNavigationSource = readSource("src/shared/hooks/usePlanNavigation.ts");
const planPanoramaSource = readSource("src/features/Schedule/screens/PlanPanoramaScreen.js");
const scheduleScreenSource = readSource("src/features/Schedule/screens/ScheduleScreen.js");
const actionHelpersSource = readSource("src/features/Schedule/utils/actionHelpers.js");
const visionDetailSource = readSource("src/features/Schedule/components/VisionDetailModal.js");
const useVisionDetailSource = readSource("src/features/Schedule/hooks/useVisionDetail.ts");
const horizontalDetailModalSource = readSource(
  "src/features/Schedule/components/ScheduleHorizontalDetailModal.js",
);
const planDetailSource = readSource("src/features/Schedule/components/PlanDetailModal.js");
const planDetailBodySource = readSource(
  "src/features/Schedule/components/plan-detail/PlanDetailBody.js",
);
const projectDetailSource = readSource(
  "src/features/Schedule/components/ProjectDetailModal.js",
);
const projectDetailBodySource = readSource(
  "src/features/Schedule/components/project-detail/ProjectDetailBody.js",
);
const projectDetailAuxModalsSource = readSource(
  "src/features/Schedule/components/project-detail/ProjectDetailAuxModals.js",
);
const actionDetailSource = readSource("src/features/Schedule/components/ActionDetailModal.js");
const actionDetailHookSource = readSource("src/features/Schedule/hooks/useActionDetail.ts");
const scheduleDetailSpacingSource = readSource(
  "src/features/Schedule/components/scheduleDetailSpacing.js",
);
const scheduleDetailTypographySource = readSource(
  "src/features/Schedule/components/scheduleDetailTypography.js",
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
const contextPickerSource = readSource("src/shared/components/domain/ContextPicker.js");
const contextPickerContextModeSource = readSource(
  "src/shared/components/domain/context-picker/ContextPickerContextMode.js",
);
const detailModalSkillSource = readSource(
  ".agents/skills/mod-goal-system/resources/detail-modals.md",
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
  "parentPlan={parentPlan}",
  "SchedulePlanDetailScreen native action creator is not receiving the selected project parent",
);
requireInSource(
  failures,
  planNavigationSource,
  'navigation.navigate("SchedulePlanDetail"',
  "usePlanNavigation must open planning details through the native stack route",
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
  'navigation.navigate("SchedulePlanDetail"',
  "PlanPanoramaScreen must open planning details through the native stack route",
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
requireInSource(
  failures,
  actionDetailSource,
  'navigation.navigate("BioDetail"',
  "ActionDetailModal must route the one-line note entry to BioDetail",
);
[
  'type: "stage"',
  "return stage.id;",
].forEach((snippet) =>
  requireInSource(
    failures,
    useVisionDetailSource,
    snippet,
    `useVisionDetail stage BioDetail template must keep semantic id/type save closure: ${snippet}`,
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
  "添加备注",
  "ActionDetailContent must use 添加备注 as the empty note entry",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "numberOfLines={1}",
  "ActionDetailContent note entry must stay one line by default",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "hasLinkedEntityUnit",
  "ActionDetailContent must derive action unit visibility from explicit linked-entity units",
);
requireInSource(
  failures,
  actionDetailContentSource,
  "!hasLinkedEntityUnit && <ActionDetailSummarySection",
  "ActionDetailContent must hide the standalone action unit row when a linked entity has an explicit unit",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  "onLongPress={hasExplicitUnit ? openUnitPicker : undefined}",
  "Linked entity units must not be easy to change after selection; long press is the deliberate edit path",
);
requireInSource(
  failures,
  actionDetailLinkedEntitiesSource,
  "单位：{hasExplicitUnit ? item.link_unit : \"设置单位\"}",
  "Linked entity cards must show the explicit unit as the unit source",
);
requireNotInSource(
  failures,
  actionDetailScheduleSectionSource,
  "(当天)",
  "Action detail date summary must render same-day actions as a plain date, without 当天",
);
requireInSource(
  failures,
  contextPickerSource,
  'targetType === "action") return "选择关联项目"',
  "ContextPicker action mode must label the picker as project-only",
);
requireInSource(
  failures,
  contextPickerSource,
  'targetType === "project") return "选择关联长期目标"',
  "ContextPicker project mode must label the picker as goal-only",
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
requireInSource(
  failures,
  actionDetailAuxModalsSource,
  "localParent?.id || null",
  "ActionDetail context picker selected state must ignore historical non-project parent ids",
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
  "const newStageId = null;",
  "ProjectDetail context picker must clear stage_id when assigning a goal parent",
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
  "const newStageId = null;",
  "PlanDetail context picker must clear stage_id when assigning a goal parent",
);
requireInSource(
  failures,
  planDetailSource,
  "selectedId={plan.parent_id || null}",
  "PlanDetail context picker selected state must ignore stage_id",
);
requireInSource(
  failures,
  scheduleDetailSpacingSource,
  "contentTop: 30,",
  "Schedule detail cards must define a shared top padding token",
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
requireInSource(
  failures,
  projectDetailSource,
  "handleOpenThoughtTemplate: handleEditProject",
  "ProjectDetailModal is not routing the detail thought preview to BioDetail",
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
  "ScheduleThoughtPreviewCard",
  "ProjectDetailBody is missing the unified thought preview card",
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
  "三类详情卡统一视觉合同",
  "mod-goal-system detail contract is missing the unified visual contract for goal/project/action detail cards",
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
  "行动归属只能是一个项目或无关联",
  "mod-goal-system detail contract is missing the action single-project parent rule",
);
requireInSource(
  failures,
  detailModalSkillSource,
  "项目归属只能是一个长期目标或无关联",
  "mod-goal-system detail contract is missing the project single-goal parent rule",
);

exitIfFailures(
  "Planning detail route contract audit",
  failures,
  "Planning detail route contract OK.",
);
