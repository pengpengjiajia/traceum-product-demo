import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import InlineCreateAction from "@shared/components/ui/InlineCreateAction";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import PageSheetHeader from "@shared/components/ui/PageSheetHeader";
import SectionHeaderRow from "@shared/components/ui/SectionHeaderRow";
import { Ionicons } from "@expo/vector-icons";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getTodayDate } from "@shared/utils/date";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import useVisionDetail from "../hooks/useVisionDetail";
import getVisionDetailStyles from "./VisionDetailModal.styles";
import ScheduleDetailContextBadge from "./ScheduleDetailContextBadge";
import ScheduleCenteredDetailCard from "./ScheduleCenteredDetailCard";
import SchedulePlanPeriodSection from "./SchedulePlanPeriodSection";
import ScheduleThoughtPreviewCard from "./ScheduleThoughtPreviewCard";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";

const VisionDetailModal = ({
  visible,
  onClose,
  goal: goalProp,
  plan, // ScheduleModals 用 plan=
  themeColor = "#007AFF",
  onUpdate,
  onOpenPlan,
  onProjectPress, // ScheduleModals 用 onProjectPress=
  onOpenHabit,
  onAddProject,
  onDelete,
  nativeStack = false,
}) => {
  // 兼容两种调用方式: goal= 或 plan=
  const goal = goalProp || plan;
  const openPlan = onOpenPlan || onProjectPress;

  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getVisionDetailStyles(ac), [ac]);
  const closeRef = useRef(onClose);
  const [showDateSection, setShowDateSection] = useState(false);
  const [isEditingStartDate, setIsEditingStartDate] = useState(false);
  const [isEditingEndDate, setIsEditingEndDate] = useState(false);
  const closeWithTransition = useCallback((afterClose) => {
    closeRef.current?.(afterClose);
  }, []);

  useEffect(() => {
    if (visible && goal) {
      setShowDateSection(false);
    }
  }, [goal, visible]);

  const {
    title,
    stages,
    stageProjects,
    orphanProjects,
    expandedStages,
    showColorPicker,
    setShowColorPicker,
    localColorType,
    setLocalColorType,
    localStartDate,
    localEndDate,
    toggleStage,
    handleAddStage,
    handleStagePress,
    handleStageLongPress,
    handleOpenThoughtTemplate,
    handleProjectPress,
    handleAddProjectToStage,
    handleAddOrphanProject,
    handleDeleteProject,
    handleSaveGoalStartDate,
    handleSaveGoalEndDate,
    handleMoreOptions,
    fmtDate,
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

  if (!visible || !goal) return null;

  const renderProjectRow = (proj, isLast) => {
    const total = proj.total_tasks || 0;
    const completed = proj.completed_tasks || 0;
    const progress = total > 0 ? completed / total : 0;

    return (
      <Bounceable
        key={proj.id}
        contentStyle={[styles.projectRow, isLast && { borderBottomWidth: 0 }]}
        onPress={() => handleProjectPress(proj)}
        onLongPress={() => handleDeleteProject(proj.id, proj.title)}
      >
        <View style={styles.projectIconWrap}>
          <Ionicons name="rocket-outline" size={14} color="#8E8E93" />
        </View>
        <View style={styles.projectInfo}>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {proj.title}
          </Text>
          {total > 0 && (
            <View style={styles.progressRow}>
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
              </View>
              <Text style={styles.projectStats}>
                {completed}/{total}
              </Text>
            </View>
          )}
        </View>
        <Ionicons name="chevron-forward" size={16} color="#D1D1D6" />
      </Bounceable>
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
                <Text style={styles.goalTitle}>{title}</Text>

                <ScheduleThoughtPreviewCard
                  ac={ac}
                  content={goal.content}
                  onPress={handleOpenThoughtTemplate}
                />

                <View style={styles.divider} />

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

                {/* ── 阶段与项目 ── */}
                <SectionHeaderRow
                  icon="layers"
                  iconSize={13}
                  iconColor="#3C3C43"
                  title="阶段与项目"
                  titleStyle={styles.sectionLabel}
                  style={styles.inCardSectionHeader}
                  right={
                    <InlineIconButton
                      onPress={handleAddStage}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      icon="add-circle-outline"
                      size={20}
                      iconSize={18}
                      color="#C7C7CC"
                    />
                  }
                />

                {stages.length === 0 && (
                  <InlineCreateAction
                    onPress={handleAddStage}
                    label="添加第一个阶段"
                    icon="add"
                    color="#8E8E93"
                    variant="dashed"
                    style={styles.emptyStageBtn}
                    textStyle={styles.emptyStageText}
                    iconSize={16}
                  />
                )}

                {stages.map((stage) => {
                  const isExpanded = expandedStages[stage.id];
                  const projects = stageProjects[stage.id] || [];
                  const today = getTodayDate();

                  let statusColor = "#E5E5EA";
                  let statusIcon = "time-outline";
                  if (stage.start_date && stage.start_date <= today) {
                    if (stage.end_date && stage.end_date < today) {
                      statusColor = "#3C3C43";
                      statusIcon = "checkmark-circle";
                    } else {
                      statusColor = "#3C3C43";
                      statusIcon = "radio-button-on";
                    }
                  }

                  return (
                    <View key={stage.id} style={{ marginBottom: 6 }}>
                      <Bounceable
                        contentStyle={styles.stageHeader}
                        onPress={() => toggleStage(stage.id)}
                        onLongPress={() => handleStageLongPress(stage)}
                      >
                        <Ionicons
                          name={statusIcon}
                          size={16}
                          color={statusColor}
                          style={{ marginRight: 10 }}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.stageTitle} numberOfLines={1}>
                            {stage.title}
                          </Text>
                          {(stage.start_date || stage.end_date) && (
                            <Text style={styles.stageDate}>
                              {fmtDate(stage.start_date) || "未设定"} —{" "}
                              {fmtDate(stage.end_date) || "进行中"}
                            </Text>
                          )}
                        </View>
                        <Bounceable
                          onPress={() => handleStagePress(stage)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          style={{ paddingHorizontal: 6 }}
                        >
                          <Ionicons name="create-outline" size={15} color="#C7C7CC" />
                        </Bounceable>
                        <Ionicons
                          name={isExpanded ? "chevron-up" : "chevron-down"}
                          size={16}
                          color="#C7C7CC"
                        />
                      </Bounceable>

                      {isExpanded && projects.length > 0 && (
                        <View style={styles.stageContent}>
                          {projects.map((p, i) =>
                            renderProjectRow(p, i === projects.length - 1),
                          )}
                        </View>
                      )}
                      {isExpanded && projects.length === 0 && (
                        <EmptyStateBlock
                          title="暂无关联项目"
                          style={{ paddingVertical: 14, paddingHorizontal: 0 }}
                          titleStyle={[
                            styles.emptyHint,
                            { marginTop: 0, fontWeight: "400" },
                          ]}
                        />
                      )}
                      {isExpanded && (
                        <InlineCreateAction
                          onPress={() => handleAddProjectToStage(stage.id)}
                          label="添加项目"
                          icon="add"
                          color="#8E8E93"
                          style={styles.addProjectBtn}
                          textStyle={styles.addProjectText}
                          iconSize={14}
                        />
                      )}
                    </View>
                  );
                })}

                {/* ── 未分配项目 ── */}
                {orphanProjects.length > 0 && (
                  <>
                    <View style={styles.divider} />
                    <SectionHeaderRow
                      icon="albums"
                      iconSize={13}
                      iconColor="#8E8E93"
                      title="未分配项目"
                      titleStyle={[styles.sectionLabel, { color: "#8E8E93" }]}
                      style={styles.inCardSectionHeader}
                      right={
                        <InlineIconButton
                          onPress={handleAddOrphanProject}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          icon="add-circle-outline"
                          size={20}
                          iconSize={18}
                          color="#C7C7CC"
                        />
                      }
                    />
                    {orphanProjects.map((p, i) =>
                      renderProjectRow(p, i === orphanProjects.length - 1),
                    )}
                  </>
                )}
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
                      typeLabel="长期目标"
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
                selectedDate={localStartDate}
                title="选择开始日期"
              />
              <CustomCalendarModal
                visible={isEditingEndDate}
                onClose={() => setIsEditingEndDate(false)}
                onDateSelect={handleSaveGoalEndDate}
                selectedDate={localEndDate}
                title="选择结束日期"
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
