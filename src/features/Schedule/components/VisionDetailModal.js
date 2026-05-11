import React, { useCallback, useMemo, useRef } from "react";
import { View, Text, TextInput } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { Ionicons } from "@expo/vector-icons";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";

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
import { getPlanPeriodText } from "./SchedulePlanPeriodSection";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";

/** Safely format stage start_date to YYYY.MM.DD — handles both YYYY-MM-DD strings and raw timestamps */
const formatStageDate = (raw) => {
  if (!raw) return null;
  const s = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.replace(/-/g, ".");
  // raw timestamp (ms or s)
  const n = Number(s);
  if (!isNaN(n) && n > 0) {
    const d = new Date(n > 1e12 ? n : n * 1000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}.${mm}.${dd}`;
  }
  return null;
};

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

  const closeWithTransition = useCallback((afterClose) => {
    closeRef.current?.(afterClose);
  }, []);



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

    handleSavePrimaryStageTitle,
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

  const [expandedStages, setExpandedStages] = React.useState(new Set());
  const toggleStageExpand = useCallback((stageId) => {
    setExpandedStages((prev) => {
      const next = new Set(prev);
      if (next.has(stageId)) next.delete(stageId);
      else next.add(stageId);
      return next;
    });
  }, []);

  const renderStageHistoryRow = (stage, isLast) => {
    const isExpanded = expandedStages.has(stage.id);
    return (
      <View key={stage.id}>
        <Bounceable
          contentStyle={[styles.stageHistoryRow, isLast && !isExpanded && { marginBottom: 0 }]}
          onPress={() => toggleStageExpand(stage.id)}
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
            {stage.projectCount > 0
              ? formatProjectCount(t, stage.projectCount)
              : null}
          </Text>
          <Ionicons
            name={isExpanded ? "chevron-up" : "chevron-down"}
            size={14}
            color={ac.text3}
            style={{ marginLeft: 4 }}
          />
        </Bounceable>
        {isExpanded && stage.projects.length > 0 ? (
          <View style={styles.stageHistoryProjectList}>
            {stage.projects.map((p, i) => (
              <Bounceable
                key={p.id}
                contentStyle={styles.stageHistoryProjectRow}
                onPress={() => handleProjectPress(p)}
              >
                <View style={styles.projectIconWrap}>
                  <Ionicons name="folder-outline" size={15} color={ac.text3} />
                </View>
                <Text style={styles.stageHistoryProjectTitle} numberOfLines={1}>
                  {p.title}
                </Text>
              </Bounceable>
            ))}
          </View>
        ) : null}
      </View>
    );
  };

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
                  {primaryStage ? (
                    <View style={styles.stageSection}>
                      <View style={styles.stageSectionHeader}>
                        <Ionicons
                          name="layers-outline"
                          size={18}
                          color={ac.text2}
                          style={styles.sectionHeaderIcon}
                        />
                        <Text style={styles.sectionLabel}>
                          {t("planning.detail.stage", "阶段")}
                        </Text>

                        {isEditingStageTitle ? (
                          <TextInput
                            style={styles.stageTitleInline}
                            value={stageTitle}
                            onChangeText={setStageTitle}
                            autoFocus
                            onBlur={handleSavePrimaryStageTitle}
                            onSubmitEditing={handleSavePrimaryStageTitle}
                            returnKeyType="done"
                            placeholder={t("planning.detail.stageName", "阶段名称")}
                            placeholderTextColor={ac.text3}
                          />
                        ) : (
                          <View style={{ flex: 1 }}>
                          <Bounceable
                            onPress={() => setIsEditingStageTitle(true)}
                            contentStyle={styles.stageTitleTouchable}
                          >
                            <Text style={styles.stageTitleText} numberOfLines={1}>
                              {stageTitle ||
                                primaryStage.title ||
                                t("planning.detail.defaultStage", "默认阶段")}
                            </Text>
                          </Bounceable>
                          </View>
                        )}
                      </View>



                      {primaryProjects.length > 0 ? (
                        <View style={styles.primaryProjectList}>
                          {primaryProjects.map((p, i) =>
                            renderProjectRow(p, i === primaryProjects.length - 1),
                          )}
                        </View>
                      ) : null}

                      <InlineCreateAction
                        onPress={handleAddProject}
                        label={t("planning.detail.addProject", "添加项目")}
                        icon="add"
                        color={ac.text3}
                        style={styles.primaryProjectCreateRow}
                        textStyle={styles.primaryProjectCreateText}
                      />

                      <View style={styles.stageFooterRow}>
                        {primaryStage.start_date ? (
                          <Text style={styles.stageDateInline}>
                            {formatStageDate(primaryStage.start_date)}
                            {" "}{t("planning.detail.stageSince", "起")}
                          </Text>
                        ) : <View />}
                        <Bounceable
                          onPress={handleAdvanceStage}
                          contentStyle={[
                            styles.stageAdvanceAction,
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
                      </View>
                    </View>
                  ) : (
                    <SectionHeaderRow
                      icon="layers-outline"
                      iconSize={18}
                      iconColor={ac.text2}
                      iconStyle={styles.sectionHeaderIcon}
                      title={t("planning.detail.stage", "阶段")}
                      titleStyle={styles.sectionLabel}
                      style={styles.inCardSectionHeader}
                    />
                  )}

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


            </View>
          );
        }}
      </ScheduleHorizontalDetailModal>

      {/* 新建项目走 platform prompt，无需额外 Modal */}
    </>
  );
};

export default React.memo(VisionDetailModal);
