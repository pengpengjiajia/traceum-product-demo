import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, TextInput } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { Ionicons } from "@expo/vector-icons";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import { useLanguage } from "@shared/i18n";
import {
  formatProjectCount,
  getPlanTypeLabel,
} from "@shared/i18n/domainLabels";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import useVisionDetail from "../hooks/useVisionDetail";
import getVisionDetailStyles from "./VisionDetailModal.styles";
import ScheduleDetailContextBadge from "./ScheduleDetailContextBadge";
import ScheduleCenteredDetailCard from "./ScheduleCenteredDetailCard";
import SchedulePlanPeriodSection, {
  getPlanPeriodText,
  normalizePlanPeriodDate,
} from "./SchedulePlanPeriodSection";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";

const normalizePreviewText = (value) => {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/<[^>]*>/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) =>
      line
        .replace(/^#{1,6}\s*/, "")
        .replace(/^>\s*/, "")
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+[.)]\s+/, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_~`]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .join(" ")
    .trim();
};

const VisionDetailModal = ({
  visible,
  onClose,
  goal: goalProp,
  plan, // ScheduleModals 用 plan=
  onUpdate,
  onOpenPlan,
  onProjectPress, // ScheduleModals 用 onProjectPress=
  onDelete,
  nativeStack = false,
}) => {
  // 兼容两种调用方式: goal= 或 plan=
  const goal = goalProp || plan;
  const openPlan = onOpenPlan || onProjectPress;

  const { t } = useLanguage();
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getVisionDetailStyles(ac), [ac]);
  const closeRef = useRef(onClose);
  const [showDateSection, setShowDateSection] = useState(false);
  const [showStageDateSection, setShowStageDateSection] = useState(false);
  const [isEditingStartDate, setIsEditingStartDate] = useState(false);
  const [isEditingEndDate, setIsEditingEndDate] = useState(false);
  const [isEditingStageStartDate, setIsEditingStageStartDate] = useState(false);
  const [isEditingStageEndDate, setIsEditingStageEndDate] = useState(false);
  const closeWithTransition = useCallback((afterClose) => {
    closeRef.current?.(afterClose);
  }, []);

  useEffect(() => {
    if (visible && goal) {
      setShowDateSection(false);
      setShowStageDateSection(false);
      setIsEditingStageStartDate(false);
      setIsEditingStageEndDate(false);
    }
  }, [goal, visible]);

  const {
    title,
    setTitle,
    isEditingTitle,
    setIsEditingTitle,
    primaryStage,
    primaryProjects,
    historicalStages,
    showColorPicker,
    setShowColorPicker,
    localColorType,
    setLocalColorType,
    localStartDate,
    localEndDate,
    stageTitle,
    setStageTitle,
    isEditingStageTitle,
    setIsEditingStageTitle,
    isAdvancingStage,
    handleOpenThoughtTemplate,
    handleProjectPress,
    handleAddProject,
    handleAdvanceStage,
    handleDeleteProject,
    handleSaveGoalStartDate,
    handleSaveGoalEndDate,
    handleSavePrimaryStageTitle,
    handleSavePrimaryStageStartDate,
    handleSavePrimaryStageEndDate,
    handleSaveTitle,
    handleMoreOptions,
  } = useVisionDetail({
    goal,
    visible,
    onClose: closeWithTransition,
    onUpdate,
    onOpenPlan: openPlan,
    onDelete,
    nativeStack,
  });
  const currentColorType = localColorType || goal?.color_type || "pure";
  const goalNoteText = normalizePreviewText(goal?.content);
  const hasGoalNote = goalNoteText.length > 0;
  const primaryStagePeriodText = getPlanPeriodText({
    startDate: primaryStage?.start_date,
    endDate: primaryStage?.end_date,
    emptyText: t("planning.detail.setStagePeriod", "设定阶段周期"),
    openEndedText: t("planning.detail.longTerm", "长期"),
    startFallbackText: t("planning.detail.startDate", "开始日期"),
  });
  const hasPrimaryStagePeriod =
    normalizePlanPeriodDate(primaryStage?.start_date).length > 0 ||
    normalizePlanPeriodDate(primaryStage?.end_date).length > 0;
  if (!visible || !goal) return null;

  const renderProjectRow = (proj, isLast) => (
    <Bounceable
      key={proj.id}
      contentStyle={[styles.projectRow, isLast && { borderBottomWidth: 0 }]}
      onPress={() => handleProjectPress(proj)}
      onLongPress={() => handleDeleteProject(proj.id, proj.title)}
    >
      <View style={styles.projectIconWrap}>
        <Ionicons name="folder-outline" size={15} color={ac.text3} />
      </View>
      <View style={styles.projectInfo}>
        <Text style={styles.projectTitle} numberOfLines={1}>
          {proj.title}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={15} color={ac.text3} />
    </Bounceable>
  );

  const renderStageHistoryRow = (stage, isLast) => (
    <View
      key={stage.id}
      style={[styles.stageHistoryRow, isLast && { borderBottomWidth: 0 }]}
    >
      <View style={styles.stageHistoryTextWrap}>
        <Text style={styles.stageHistoryTitle} numberOfLines={1}>
          {stage.title || t("planning.detail.historicalStage", "历史阶段")}
        </Text>
        <Text style={styles.stageHistoryMeta} numberOfLines={1}>
          {getPlanPeriodText({
            startDate: stage.start_date,
            endDate: stage.end_date,
            emptyText: t("planning.detail.unsetDate", "未设日期"),
            openEndedText: t("planning.detail.longTerm", "长期"),
            startFallbackText: t("planning.detail.startDate", "开始日期"),
          })}
        </Text>
      </View>
      <Text style={styles.stageHistoryCount}>
        {formatProjectCount(t, stage.projectCount || 0)}
      </Text>
    </View>
  );

  return (
    <>
      <ScheduleHorizontalDetailModal
        visible={visible}
        onClose={onClose}
        nativeStack={nativeStack}
      >
        {({ requestClose }) => {
          closeRef.current = requestClose;

          return (
            <View style={styles.container}>
              <ScheduleCenteredDetailCard
                cardStyle={styles.card}
                contentContainerStyle={styles.cardScrollContent}
              >
                {/* ── Title ── */}
                {isEditingTitle ? (
                  <TextInput
                    style={styles.goalTitleInput}
                    value={title}
                    onChangeText={setTitle}
                    autoFocus
                    onBlur={handleSaveTitle}
                    onSubmitEditing={handleSaveTitle}
                    returnKeyType="done"
                    placeholder={t(
                      "planning.detail.goalNamePlaceholder",
                      "输入长期目标名称...",
                    )}
                    placeholderTextColor={ac.text3}
                  />
                ) : (
                  <Bounceable onPress={() => setIsEditingTitle(true)}>
                    <Text style={styles.goalTitle}>{title}</Text>
                  </Bounceable>
                )}

                <SchedulePlanPeriodSection
                  ac={ac}
                  startDate={localStartDate}
                  endDate={localEndDate}
                  expanded={showDateSection}
                  onToggle={() => setShowDateSection((value) => !value)}
                  onPressStart={() => setIsEditingStartDate(true)}
                  onPressEnd={() => setIsEditingEndDate(true)}
                  withBottomBorder={false}
                />

                <View style={styles.divider} />

                <Bounceable
                  onPress={handleOpenThoughtTemplate}
                  contentStyle={styles.goalNoteRow}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
                    color={ac.text3}
                    style={styles.goalNoteIcon}
                  />
                  <Text style={styles.goalNoteLabel}>
                    {t("planning.detail.note", "备注")}
                  </Text>
                  <Text
                    style={[
                      styles.goalNoteText,
                      { color: hasGoalNote ? ac.text2 : ac.text3 },
                    ]}
                    numberOfLines={1}
                  >
                    {hasGoalNote ? goalNoteText : t("planning.detail.addNote", "添加备注")}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
                    color={ac.text3}
                    style={styles.goalNoteChevron}
                  />
                </Bounceable>

                <View style={styles.divider} />

                {/* ── 阶段 ── */}
                <SectionHeaderRow
                  icon="layers-outline"
                  iconSize={18}
                  iconColor={ac.text2}
                  iconStyle={styles.sectionHeaderIcon}
                  title={t("planning.detail.stage", "阶段")}
                  titleStyle={styles.sectionLabel}
                  style={styles.inCardSectionHeader}
                  right={
                    primaryStage ? (
                      <Bounceable
                        onPress={handleAdvanceStage}
                        contentStyle={[
                          styles.stageAdvanceHeaderAction,
                          isAdvancingStage && styles.stageAdvanceHeaderActionDisabled,
                        ]}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        disabled={isAdvancingStage}
                      >
                        <Text style={styles.stageAdvanceHeaderText}>
                          {t("planning.detail.nextStage", "下一阶段")}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
                          color={ac.text3}
                        />
                      </Bounceable>
                    ) : null
                  }
                />

                {primaryStage ? (
                  <View style={styles.primaryStagePanel}>
                    {isEditingStageTitle ? (
                      <View style={styles.primaryStageNameRow}>
                        <Text style={styles.primaryStageFieldLabel}>
                          {t("planning.detail.name", "名称")}
                        </Text>
                        <TextInput
                          style={styles.stageNameInput}
                          value={stageTitle}
                          onChangeText={setStageTitle}
                          autoFocus
                          onBlur={handleSavePrimaryStageTitle}
                          onSubmitEditing={handleSavePrimaryStageTitle}
                          returnKeyType="done"
                          placeholder={t("planning.detail.stageName", "阶段名称")}
                          placeholderTextColor={ac.text3}
                        />
                      </View>
                    ) : (
                      <Bounceable
                        onPress={() => setIsEditingStageTitle(true)}
                        contentStyle={styles.primaryStageNameRow}
                      >
                        <Text style={styles.primaryStageFieldLabel}>
                          {t("planning.detail.name", "名称")}
                        </Text>
                        <Text style={styles.primaryStageFieldValue} numberOfLines={1}>
                          {stageTitle ||
                            primaryStage.title ||
                            t("planning.detail.defaultStage", "默认阶段")}
                        </Text>
                        <Ionicons
                          name="create-outline"
                          size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
                          color={ac.text3}
                          style={styles.primaryStageFieldIcon}
                        />
                      </Bounceable>
                    )}

                    <Bounceable
                      onPress={() => setShowStageDateSection((value) => !value)}
                      contentStyle={styles.primaryStageDateRow}
                    >
                      <Text style={styles.primaryStageFieldLabel}>
                        {t("planning.detail.date", "日期")}
                      </Text>
                      <Text
                        style={[
                          styles.primaryStageFieldValue,
                          { color: hasPrimaryStagePeriod ? ac.text1 : ac.text3 },
                        ]}
                        numberOfLines={1}
                      >
                        {primaryStagePeriodText}
                      </Text>
                      <Ionicons
                        name={showStageDateSection ? "chevron-up" : "chevron-down"}
                        size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
                        color={showStageDateSection ? ac.text1 : ac.text3}
                        style={styles.primaryStageFieldIcon}
                      />
                    </Bounceable>

                    {showStageDateSection ? (
                      <View style={styles.stagePeriodPanel}>
                        <Bounceable
                          onPress={() => setIsEditingStageStartDate(true)}
                          contentStyle={styles.stagePeriodRow}
                        >
                          <Text style={styles.stagePeriodLabel}>
                            {t("planning.detail.startDate", "开始日期")}
                          </Text>
                          <Text style={styles.stagePeriodValue}>
                            {primaryStage?.start_date
                              ? getPlanPeriodText({
                                  startDate: primaryStage.start_date,
                                  endDate: primaryStage.start_date,
                                  emptyText: t("planning.detail.startDate", "开始日期"),
                                  startFallbackText: t("planning.detail.startDate", "开始日期"),
                                })
                              : t("planning.detail.startDate", "开始日期")}
                          </Text>
                        </Bounceable>
                        <Bounceable
                          onPress={() => setIsEditingStageEndDate(true)}
                          contentStyle={styles.stagePeriodRow}
                        >
                          <Text style={styles.stagePeriodLabel}>
                            {t("planning.detail.endDate", "截止日期")}
                          </Text>
                          <Text style={styles.stagePeriodValue}>
                            {primaryStage?.end_date
                              ? getPlanPeriodText({
                                  startDate: primaryStage.end_date,
                                  endDate: primaryStage.end_date,
                                  emptyText: t("planning.detail.longTerm", "长期"),
                                  openEndedText: t("planning.detail.longTerm", "长期"),
                                  startFallbackText: t("planning.detail.startDate", "开始日期"),
                                })
                              : t("planning.detail.longTerm", "长期")}
                          </Text>
                        </Bounceable>
                      </View>
                    ) : null}

                    <View style={styles.primaryStageProjectHeader}>
                      <Text style={styles.primaryStageProjectTitle}>
                        {t("planning.detail.projects", "项目")}
                      </Text>
                      <View style={styles.primaryStageProjectActions}>
                        <Text style={styles.primaryStageProjectCount} numberOfLines={1}>
                          {formatProjectCount(t, primaryProjects.length)}
                        </Text>
                        <InlineIconButton
                          onPress={handleAddProject}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          icon="add"
                          size={24}
                          iconSize={20}
                          color={ac.text3}
                        />
                      </View>
                    </View>

                    {primaryProjects.length > 0 ? (
                      <View style={styles.primaryProjectList}>
                        {primaryProjects.map((p, i) =>
                          renderProjectRow(p, i === primaryProjects.length - 1),
                        )}
                      </View>
                    ) : (
                      <InlineCreateAction
                        onPress={handleAddProject}
                        label={t("planning.detail.addProject", "添加项目")}
                        icon="add"
                        color={ac.text3}
                        style={styles.primaryProjectCreateRow}
                        textStyle={styles.primaryProjectCreateText}
                      />
                    )}

                  </View>
                ) : null}

                {historicalStages.length > 0 ? (
                  <View style={styles.stageHistoryBlock}>
                    <View style={styles.stageHistoryHeader}>
                      <Text style={styles.stageHistoryHeaderText}>
                        {t("planning.detail.historicalStage", "历史阶段")}
                      </Text>
                      <Text style={styles.stageHistoryHeaderCount}>
                        {t("planning.detail.unitCount", "{{count}} 个", {
                          count: historicalStages.length,
                        })}
                      </Text>
                    </View>
                    {historicalStages.map((stage, index) =>
                      renderStageHistoryRow(
                        stage,
                        index === historicalStages.length - 1,
                      ),
                    )}
                  </View>
                ) : null}
              </ScheduleCenteredDetailCard>

              <View pointerEvents="box-none" style={styles.headerOverlay}>
                <PageSheetHeader
                  onClose={requestClose}
                  closeIcon="chevron-back"
                  backgroundColor={ac.pageBg}
                  borderColor="none"
                  center={
                    <ScheduleDetailContextBadge
                      onPress={() => setShowColorPicker(true)}
                      colorType={currentColorType}
                      typeLabel={getPlanTypeLabel("goal", t)}
                    />
                  }
                  right={
                    <ToolbarIconButton
                      onPress={handleMoreOptions}
                      icon="ellipsis-horizontal"
                      color={ac.text2}
                    />
                  }
                />
              </View>
              <ColorLabelPicker
                visible={showColorPicker}
                onClose={() => setShowColorPicker(false)}
                currentColorType={localColorType}
                planId={goal.id}
                onSelect={(newType) => {
                  setLocalColorType(newType);
                  onUpdate && onUpdate();
                }}
              />
              <CustomCalendarModal
                visible={isEditingStartDate}
                onClose={() => setIsEditingStartDate(false)}
                onDateSelect={handleSaveGoalStartDate}
                selectedDate={normalizePlanPeriodDate(localStartDate)}
                title={t("planning.detail.selectStartDate", "选择开始日期")}
              />
              <CustomCalendarModal
                visible={isEditingEndDate}
                onClose={() => setIsEditingEndDate(false)}
                onDateSelect={handleSaveGoalEndDate}
                selectedDate={normalizePlanPeriodDate(localEndDate)}
                title={t("planning.detail.selectEndDate", "选择结束日期")}
              />
              <CustomCalendarModal
                visible={isEditingStageStartDate}
                onClose={() => setIsEditingStageStartDate(false)}
                onDateSelect={handleSavePrimaryStageStartDate}
                selectedDate={normalizePlanPeriodDate(primaryStage?.start_date)}
                title={t("planning.detail.selectStageStartDate", "选择阶段开始日期")}
              />
              <CustomCalendarModal
                visible={isEditingStageEndDate}
                onClose={() => setIsEditingStageEndDate(false)}
                onDateSelect={handleSavePrimaryStageEndDate}
                selectedDate={normalizePlanPeriodDate(primaryStage?.end_date)}
                title={t("planning.detail.selectStageEndDate", "选择阶段截止日期")}
              />
            </View>
          );
        }}
      </ScheduleHorizontalDetailModal>

      {/* 新建项目走 platform prompt，无需额外 Modal */}
    </>
  );
};

export default React.memo(VisionDetailModal);
