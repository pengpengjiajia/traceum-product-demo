import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { View, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  ensureSingleStageForGoal,
  getAllGoals,
  updateProjectStage,
  updatePlanDetails,
  syncMentionLinks,
} from "@shared/database";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import ContextPicker from "@shared/components/domain/ContextPicker";
import ColorLabelPicker from "@shared/components/domain/ColorLabelPicker";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import PlanDetailHeader from "./plan-detail/PlanDetailHeader";
import PlanDetailBody from "./plan-detail/PlanDetailBody";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";
import { getStyles } from "./PlanDetailModal.styles";

const parseImages = (rawImages) => {
  if (Array.isArray(rawImages)) {
    return rawImages;
  }
  if (!rawImages || typeof rawImages !== "string") {
    return [];
  }
  try {
    const parsed = JSON.parse(rawImages);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const PlanDetailModal = ({
  visible,
  onClose,
  plan,
  linkedHabits = [],
  linkedProjects = [],
  onUpdate,
  onDelete,
  onAddHabit,
  onAddProject,
  onCheckInHabit,
  onHabitPress,
  isCreateMode = false,
  onCreate,
  onUpgradeHabit,
  nativeStack = false,
}) => {
  const navigation = useNavigation();
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();
  const styles = useMemo(() => getStyles(ac), [ac]);
  const closeRef = useRef(onClose);
  const closeWithTransition = useCallback((afterClose) => {
    closeRef.current?.(afterClose);
  }, []);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [colorType, setColorType] = useState("pure");
  const [isEditing, setIsEditing] = useState(false);
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [calendarTitle, setCalendarTitle] = useState("");
  const [targetDateField, setTargetDateField] = useState(null);
  const [showDateSection, setShowDateSection] = useState(false);
  const [currentGoal, setCurrentGoal] = useState(null);
  const [showContextPicker, setShowContextPicker] = useState(false);
  const [isHistoryVisible, setIsHistoryVisible] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localColorType, setLocalColorType] = useState(plan?.color_type || "pure");

  const loadGoals = useCallback(async () => {
    const allGoals = await getAllGoals();
    if (plan?.parent_id) {
      const found = allGoals.find((goal) => goal.id === plan.parent_id);
      setCurrentGoal(found);
      return;
    }
    setCurrentGoal(null);
  }, [plan?.parent_id]);

  useEffect(() => {
    if (!plan) {
      return;
    }

    setTitle(plan.title);
    setContent(plan.content || "");
    setStartDate(plan.start_date || "");
    setEndDate(plan.end_date || "");
    setColorType(plan.color_type || "pure");
    setLocalColorType(plan.color_type || "pure");
    setIsEditing(isCreateMode);
    setShowDateSection(false);

    if (plan.type === "project") {
      loadGoals();
    }
  }, [isCreateMode, loadGoals, plan, visible]);

  const handleDelete = useCallback(() => {
    if (!plan) {
      return;
    }

    Alert.alert(
      t("planning.detail.deleteProject", "删除项目"),
      t("planning.detail.deleteProjectConfirm", "确定删除「{{title}}」及其所有任务吗？", {
        title: plan.title,
      }),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("warehouse.detail.confirmDelete", "确定删除"),
          style: "destructive",
          onPress: async () => {
            try {
              const deleted = await onDelete?.(plan.id);
              if (deleted === false) {
                return;
              }
              closeWithTransition();
            } catch (error) {
              console.error("delete plan failed:", error);
              Alert.alert(
                t("planning.detail.deleteActionFailedTitle", "删除失败"),
                t("planning.detail.deleteProjectFailedMessage", "无法删除该项目"),
              );
            }
          },
        },
      ],
    );
  }, [closeWithTransition, onDelete, plan, t]);

  const handleMoreOptions = useCallback(() => {
    showActionSheetWithOptions(
      {
        options: [
          t("common.cancel", "取消"),
          t("planning.detail.deleteProject", "删除项目"),
        ],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 0,
        title: t("planning.detail.projectSettings", "项目设置"),
      },
      (idx) => {
        if (idx === 1) {
          handleDelete();
        }
      },
    );
  }, [handleDelete, t]);

  const handleSave = useCallback(() => {
    if (!plan && !isCreateMode) {
      return;
    }

    const nextTitle = title.trim();
    if (!nextTitle) {
      Alert.alert(
        t("common.notice", "提示"),
        t("planning.detail.titleRequired", "标题不能为空"),
      );
      setTitle(plan?.title || "");
      setIsEditing(true);
      return;
    }

    if (isCreateMode) {
      onCreate && onCreate(nextTitle, content, startDate, endDate, colorType);
      return;
    }

    setTitle(nextTitle);
    onUpdate && onUpdate(plan.id, nextTitle, content, startDate, endDate, colorType);
    syncMentionLinks(plan.id, plan.type || "project", content || "");
    setIsEditing(false);
  }, [
    colorType,
    content,
    endDate,
    isCreateMode,
    onCreate,
    onUpdate,
    plan,
    startDate,
    t,
    title,
  ]);

  const openCalendar = useCallback((field) => {
    setTargetDateField(field);
    setCalendarTitle(
      field === "start"
        ? t("planning.detail.selectStartDate", "选择开始日期")
        : t("planning.detail.selectEndDate", "选择截止日期"),
    );
    setIsCalendarVisible(true);
  }, [t]);

  const handleDateSelect = useCallback(
    (dateStr) => {
      if (targetDateField === "start") {
        setStartDate(dateStr);
      } else {
        setEndDate(dateStr);
      }
      return true;
    },
    [targetDateField],
  );

  const handleOpenThoughtTemplate = useCallback(() => {
    if (!plan) {
      return;
    }

    const bioItem = {
      id: plan.id,
      title,
      content: content || "",
      date: startDate || plan.start_date || getTodayDate(),
      images: parseImages(plan.images),
      type: plan.type || "project",
    };

    const openEditor = () => {
      navigation.navigate("BioDetail", {
        bioItem,
        onSave: async (updatedItem) => {
          await updatePlanDetails(
            plan.id,
            updatedItem.title,
            updatedItem.content,
            updatedItem.date,
            endDate || plan.end_date || null,
            updatedItem.images,
          );
          await syncMentionLinks(
            plan.id,
            plan.type || "project",
            updatedItem.content || "",
          );
          setTitle(updatedItem.title);
          setContent(updatedItem.content || "");
          setStartDate(updatedItem.date || "");
          onUpdate && onUpdate();
          return plan.id;
        },
      });
    };

    if (nativeStack) {
      openEditor();
      return;
    }

    closeWithTransition(openEditor);
  }, [
    closeWithTransition,
    content,
    endDate,
    navigation,
    nativeStack,
    onUpdate,
    plan,
    startDate,
    title,
  ]);

  const handleContextSelect = useCallback(
    async (ctx) => {
      if (!plan) {
        return;
      }

      if (ctx) {
        if (ctx.type !== "vision") {
          return;
        }
        const newGoalId = ctx.id;
        const primaryStage = await ensureSingleStageForGoal(newGoalId);
        const newStageId = primaryStage?.id || null;

        if (newGoalId !== plan.parent_id || newStageId !== plan.stage_id) {
          await updateProjectStage(plan.id, newGoalId, newStageId);
          setCurrentGoal({ title: ctx.title, id: ctx.id });
          onUpdate && onUpdate(plan.id, title, content, startDate, endDate, colorType);
        }
        return;
      }

      if (plan.parent_id || plan.stage_id) {
        await updateProjectStage(plan.id, null, null);
        setCurrentGoal(null);
        onUpdate && onUpdate(plan.id, title, content, startDate, endDate, colorType);
      }
    },
    [colorType, content, endDate, onUpdate, plan, startDate, title],
  );

  const handleColorSelect = useCallback(
    (newType) => {
      if (!plan) {
        return;
      }

      setLocalColorType(newType);
      setColorType(newType);
      onUpdate && onUpdate(plan.id, title, content, startDate, endDate, newType);
    },
    [content, endDate, onUpdate, plan, startDate, title],
  );

  if (!plan || !visible) {
    return null;
  }

  const visibleHabits = linkedHabits.filter((habit) => habit.status !== "done");
  const archivedHabits = linkedHabits.filter((habit) => habit.status === "done");
  const activeHabits = visibleHabits.length;
  const checkedHabits = visibleHabits.filter((habit) => habit.isCheckedToday).length;
  const progressPercent =
    activeHabits > 0 ? Math.round((checkedHabits / activeHabits) * 100) : 0;
  return (
    <ScheduleHorizontalDetailModal
      visible={visible}
      onClose={onClose}
      nativeStack={nativeStack}
    >
      {({ requestClose }) => {
        closeRef.current = requestClose;

        return (
          <View style={styles.modalBackdrop}>
            <View style={[styles.container, { backgroundColor: ac.pageBg }]}>
              <PlanDetailBody
                ac={ac}
                styles={styles}
                title={title}
                isEditing={isEditing}
                onChangeTitle={setTitle}
                onSaveTitle={handleSave}
                onBeginTitleEdit={() => setIsEditing(true)}
                currentGoal={currentGoal}
                content={content}
                onOpenGoalPicker={() => setShowContextPicker(true)}
                onOpenThoughtTemplate={handleOpenThoughtTemplate}
                plan={plan}
                startDate={startDate}
                endDate={endDate}
                showDateSection={showDateSection}
                onToggleDateSection={() => setShowDateSection((value) => !value)}
                onOpenCalendar={openCalendar}
                progressPercent={progressPercent}
                checkedHabits={checkedHabits}
                activeHabits={activeHabits}
                visibleHabits={visibleHabits}
                archivedHabits={archivedHabits}
                isHistoryVisible={isHistoryVisible}
                onToggleHistory={() => setIsHistoryVisible((prev) => !prev)}
                onAddHabit={onAddHabit}
                onUpgradeHabit={onUpgradeHabit}
                onCheckInHabit={onCheckInHabit}
                onHabitPress={onHabitPress}
              />

              <View pointerEvents="box-none" style={styles.headerOverlay}>
                <PlanDetailHeader
                  ac={ac}
                  colorType={localColorType}
                  onClose={requestClose}
                  onMoreOptions={handleMoreOptions}
                  onOpenColorPicker={() => setShowColorPicker(true)}
                />
              </View>

              <CustomCalendarModal
                visible={isCalendarVisible}
                onClose={() => setIsCalendarVisible(false)}
                onDateSelect={handleDateSelect}
                selectedDate={targetDateField === "start" ? startDate : endDate}
                title={calendarTitle}
              />

              <ContextPicker
                visible={showContextPicker}
                onClose={() => setShowContextPicker(false)}
                onSelect={handleContextSelect}
                mode="context"
                targetType="project"
                selectedId={plan.parent_id || null}
              />

              <ColorLabelPicker
                visible={showColorPicker}
                onClose={() => setShowColorPicker(false)}
                currentColorType={localColorType}
                planId={plan.id}
                onSelect={handleColorSelect}
              />
            </View>
          </View>
        );
      }}
    </ScheduleHorizontalDetailModal>
  );
};

export default React.memo(PlanDetailModal);
