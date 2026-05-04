import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { View, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  updateProjectStatus,
  getHabitsByProject,
  checkInHabit,
  getPlanById,
  getStageById,
  checkIsHabitDoneToday,
  getHabitLogs,
  getUnlinkedHabits,
  updatePlanDetails,
  updatePlanParent,
  updatePlanStartDate,
  updatePlanEndDate,
  deleteProject,
} from "@shared/database";
import { calculateStreak } from "../utils/actionHelpers";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { syncMentionLinks } from "@shared/database";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./ProjectDetailModal.styles";
import ProjectDetailHeader from "./project-detail/ProjectDetailHeader";
import ProjectDetailBody from "./project-detail/ProjectDetailBody";
import ProjectDetailAuxModals from "./project-detail/ProjectDetailAuxModals";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";

const STATUS_MAP = {
  todo: { label: "待开始", color: "#8E8E93", bg: "#F4F5F9", icon: "hourglass-outline" },
  in_progress: {
    label: "进行中",
    color: "#007AFF",
    bg: "#E3F2FD",
    icon: "play-circle-outline",
  },
  done: {
    label: "已完成",
    color: "#3C3C43",
    bg: "rgba(60,60,67,0.08)",
    icon: "checkmark-circle-outline",
  },
};

const ProjectDetailModal = ({
  visible,
  onClose,
  project,
  themeColor = "#007AFF",
  onUpdate,
  onOpenPlan,
  onOpenHabit,
  onAddHabit,
  onEditProject,
  nativeStack = false,
}) => {
  const navigation = useNavigation();
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);
  const closeRef = useRef(onClose);
  const closeWithTransition = useCallback((afterClose) => {
    closeRef.current?.(afterClose);
  }, []);

  const [actions, setActions] = useState([]);
  const [goal, setGoal] = useState(null);
  const [stage, setStage] = useState(null);
  const [stats, setStats] = useState({ total: 0, completed: 0, percent: 0 });
  const [isEditingStartDate, setIsEditingStartDate] = useState(false);
  const [isEditingEndDate, setIsEditingEndDate] = useState(false);
  const [showDateSection, setShowDateSection] = useState(false);
  const [localStartDate, setLocalStartDate] = useState(null);
  const [localEndDate, setLocalEndDate] = useState(null);
  const [isLinkActionModalVisible, setIsLinkActionModalVisible] = useState(false);
  const [, setUnlinkedActions] = useState([]);
  const [showContextPicker, setShowContextPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localColorType, setLocalColorType] = useState(project?.color_type || "pure");

  const loadDeepData = useCallback(async () => {
    if (!project) {
      return;
    }

    const today = getTodayDate();
    let currentStatus = project.status;

    if (project.start_date && project.end_date) {
      let targetStatus = currentStatus;

      if (today < project.start_date) {
        targetStatus = "todo";
      } else if (today >= project.start_date && today <= project.end_date) {
        targetStatus = "in_progress";
      } else if (today > project.end_date && currentStatus !== "overachieved") {
        targetStatus = "done";
      }

      if (targetStatus !== currentStatus) {
        await updateProjectStatus(project.id, targetStatus);
        project.status = targetStatus;
        currentStatus = targetStatus;
        onUpdate && onUpdate();
      }
    }

    let goalData = null;
    let stageData = null;
    if (project.parent_id) {
      goalData = await getPlanById(project.parent_id);
    }
    if (project.stage_id) {
      stageData = await getStageById(project.stage_id);
    }
    setGoal(goalData);
    setStage(stageData);
    const habitsData = await getHabitsByProject(project.id);
    const taggedHabits = await Promise.all(
      habitsData.map(async (habit) => {
        const isChecked = await checkIsHabitDoneToday(habit.id);
        const logs = await getHabitLogs(habit.id);
        const logsMap = { [habit.id]: new Set((logs || []).map((log) => log.date)) };
        const streak = calculateStreak(habit.id, logsMap);

        return {
          ...habit,
          type: "habit",
          isCheckedToday: isChecked,
          streak,
        };
      }),
    );

    setActions(taggedHabits);

    const total = taggedHabits.length;
    const completed = taggedHabits.filter((habit) => habit.isCheckedToday).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    setStats({ total, completed, percent });
  }, [onUpdate, project]);

  useEffect(() => {
    if (project && visible) {
      loadDeepData();
      setLocalStartDate(project.start_date);
      setLocalEndDate(project.end_date);
      setLocalColorType(project.color_type || "pure");
      setShowDateSection(false);
    }
  }, [loadDeepData, project, visible]);

  const handleStatusSelect = useCallback(() => {
    const options = ["待开始", "进行中", "✅ 已完成", "取消"];
    const values = ["todo", "in_progress", "done"];
    const cancelIndex = 3;

    showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex: cancelIndex,
        title: "项目状态",
        message: "请根据当前进度调整状态",
      },
      async (idx) => {
        if (idx === cancelIndex) {
          return;
        }

        const nextStatus = values[idx];
        if (nextStatus === "done" && stats.percent < 100) {
          Alert.alert("确认完成？", "当前项目下还有未完成的行动，确定要标记为完成吗？", [
            { text: "取消", style: "cancel" },
            {
              text: "确认完成",
              onPress: async () => {
                await updateProjectStatus(project.id, nextStatus);
                project.status = nextStatus;
                onUpdate && onUpdate();
              },
            },
          ]);
          return;
        }

        await updateProjectStatus(project.id, nextStatus);
        project.status = nextStatus;
        onUpdate && onUpdate();
      },
    );
  }, [onUpdate, project, stats.percent]);

  const handleHabitCheckIn = useCallback(
    async (habitId) => {
      await checkInHabit(habitId, getTodayDate());
      loadDeepData();
      onUpdate && onUpdate();
    },
    [loadDeepData, onUpdate],
  );

  const handleEditProject = useCallback(() => {
    if (!project) {
      return;
    }

    const bioItem = {
      id: project.id,
      title: project.title,
      content: project.content || "",
      date: project.start_date || getTodayDate(),
      images: project.images
        ? typeof project.images === "string"
          ? JSON.parse(project.images)
          : project.images
        : [],
      type: "project",
    };

    const openEditor = () => {
      if (typeof onEditProject === "function") {
        onEditProject(project);
        return;
      }

      navigation.navigate("BioDetail", {
        bioItem,
        onSave: async (updatedItem) => {
          await updatePlanDetails(
            project.id,
            updatedItem.title,
            updatedItem.content,
            updatedItem.date,
            project.end_date || null,
            updatedItem.images,
          );
          await updatePlanStartDate(project.id, updatedItem.date);
          await syncMentionLinks(
            project.id,
            project.type || "project",
            updatedItem.content || "",
          );
          onUpdate && onUpdate();
          return project.id;
        },
      });
    };

    if (nativeStack) {
      openEditor();
      return;
    }

    closeWithTransition(openEditor);
  }, [closeWithTransition, nativeStack, navigation, onEditProject, onUpdate, project]);

  const handleDeleteProject = useCallback(() => {
    if (!project) {
      return;
    }

    Alert.alert(
      "删除项目",
      `确定删除「${project.title}」及其所有关联数据吗？此操作无法撤销。`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteProject(project.id);
              onUpdate && onUpdate();
              closeWithTransition();
            } catch (error) {
              console.error("删除项目失败:", error);
              Alert.alert("错误", "删除失败，请重试");
            }
          },
        },
      ],
    );
  }, [closeWithTransition, onUpdate, project]);

  const handleMoreOptions = useCallback(() => {
    showActionSheetWithOptions(
      {
        options: ["取消", "更改状态", "编辑详情", "删除项目"],
        destructiveButtonIndex: 3,
        cancelButtonIndex: 0,
        title: "项目设置",
      },
      async (idx) => {
        if (idx === 1) {
          handleStatusSelect();
        } else if (idx === 2) {
          handleEditProject();
        } else if (idx === 3) {
          handleDeleteProject();
        }
      },
    );
  }, [handleDeleteProject, handleEditProject, handleStatusSelect]);

  const handleSaveStartDate = useCallback(
    async (dateStr) => {
      if (!project) {
        return;
      }
      try {
        setLocalStartDate(dateStr);
        await updatePlanStartDate(project.id, dateStr);
        onUpdate && onUpdate();
        return true;
      } catch (error) {
        console.error("[handleSaveStartDate] Error:", error);
        Alert.alert("保存失败", "开始日期暂时无法保存，请稍后重试。");
        return false;
      }
    },
    [onUpdate, project],
  );

  const handleSaveEndDate = useCallback(
    async (dateStr) => {
      if (!project) {
        return;
      }
      try {
        setLocalEndDate(dateStr);
        await updatePlanEndDate(project.id, dateStr);
        onUpdate && onUpdate();
        return true;
      } catch (error) {
        console.error("[handleSaveEndDate] Error:", error);
        Alert.alert("保存失败", "结束日期暂时无法保存，请稍后重试。");
        return false;
      }
    },
    [onUpdate, project],
  );

  const handleCreateAction = useCallback(() => {
    if (nativeStack) {
      onAddHabit && onAddHabit(project);
      return;
    }

    closeWithTransition(() => {
      onAddHabit && onAddHabit(project.id);
    });
  }, [closeWithTransition, nativeStack, onAddHabit, project]);

  const handleOpenHabitWithTransition = useCallback(
    (habit) => {
      if (nativeStack) {
        onOpenHabit && onOpenHabit(habit);
        return;
      }

      closeWithTransition(() => {
        onOpenHabit && onOpenHabit(habit);
      });
    },
    [closeWithTransition, nativeStack, onOpenHabit],
  );

  const handleLinkExistingAction = useCallback(async () => {
    const unlinked = await getUnlinkedHabits();
    if (unlinked.length === 0) {
      Alert.alert("提示", "暂无未关联的行动可供选择");
      return;
    }
    setUnlinkedActions(unlinked);
    setIsLinkActionModalVisible(true);
  }, []);

  const handleLinkAction = useCallback(
    async (actionId) => {
      try {
        await updatePlanParent(actionId, project.id);
        setIsLinkActionModalVisible(false);
        loadDeepData();
        onUpdate && onUpdate();
      } catch (error) {
        console.error("[handleLinkAction] Error:", error);
        Alert.alert("错误", "关联失败，请重试");
      }
    },
    [loadDeepData, onUpdate, project],
  );

  if (!project) {
    return null;
  }

  const detail = {
    ac,
    styles,
    project,
    goal,
    stage,
    status: STATUS_MAP[project.status] || STATUS_MAP.todo,
    stats,
    actions,
    localStartDate,
    localEndDate,
    showDateSection,
    localColorType,
    themeColor,
    onClose: closeWithTransition,
    onUpdate,
    onOpenPlan,
    onOpenHabit: handleOpenHabitWithTransition,
    handleMoreOptions,
    handleOpenThoughtTemplate: handleEditProject,
    handleGoalSelect: () => setShowContextPicker(true),
    handleCreateAction,
    handleLinkExistingAction,
    handleHabitCheckIn,
    setShowDateSection,
    setShowColorPicker,
    setIsEditingStartDate,
    setIsEditingEndDate,
    showContextPicker,
    setShowContextPicker,
    showColorPicker,
    setLocalColorType,
    isEditingStartDate,
    isEditingEndDate,
    isLinkActionModalVisible,
    setIsLinkActionModalVisible,
    loadDeepData,
    handleSaveStartDate,
    handleSaveEndDate,
    handleLinkAction,
  };

  return (
    <ScheduleHorizontalDetailModal
      visible={visible}
      onClose={onClose}
      nativeStack={nativeStack}
    >
      {({ requestClose }) => {
        closeRef.current = requestClose;

        return (
          <View style={styles.container}>
            <ProjectDetailBody detail={detail} />
            <View pointerEvents="box-none" style={styles.headerOverlay}>
              <ProjectDetailHeader detail={detail} />
            </View>
            <ProjectDetailAuxModals detail={detail} />
          </View>
        );
      }}
    </ScheduleHorizontalDetailModal>
  );
};

export default React.memo(ProjectDetailModal);
