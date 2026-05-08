import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { View, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  getHabitsByProject,
  getPlanById,
  getStageById,
  getHabitLogs,
  getUnlinkedHabits,
  updatePlanDetails,
  updatePlanParent,
  updatePlanStartDate,
  updatePlanEndDate,
  updatePlanStatus,
  updatePlanTitle,
  syncMentionLinks,
  deleteProject,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./ProjectDetailModal.styles";
import ProjectDetailHeader from "./project-detail/ProjectDetailHeader";
import ProjectDetailBody from "./project-detail/ProjectDetailBody";
import ProjectDetailAuxModals from "./project-detail/ProjectDetailAuxModals";
import ScheduleHorizontalDetailModal from "./ScheduleHorizontalDetailModal";
import { calculateProjectProgress, enrichActionProgress } from "../utils/projectProgress";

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
  farewell: {
    label: "已告别",
    color: "#8E8E93",
    bg: "rgba(60,60,67,0.08)",
    icon: "archive-outline",
  },
  overachieved: {
    label: "已超额",
    color: "#34C759",
    bg: "rgba(52,199,89,0.12)",
    icon: "sparkles-outline",
  },
  overdue: {
    label: "已逾期",
    color: "#D64B40",
    bg: "rgba(214,75,64,0.1)",
    icon: "alert-circle-outline",
  },
};

const PROJECT_STATUS_LABEL_KEYS = {
  todo: "planning.detail.projectStatusTodo",
  in_progress: "planning.detail.projectStatusInProgress",
  done: "planning.detail.projectStatusDone",
  farewell: "planning.detail.projectStatusFarewell",
  overachieved: "planning.detail.projectStatusOverachieved",
  overdue: "planning.detail.projectStatusOverdue",
};

const COMPLETED_PROJECT_STATUSES = new Set(["done", "completed", "overachieved"]);

const isProjectPastEndDate = (project, today = getTodayDate()) =>
  Boolean(project?.end_date && today > project.end_date);

const isProjectCompleteByProgress = (stats) => {
  const total = Number(stats?.total || 0);
  const completed = Number(stats?.completed || 0);
  return total > 0 && completed >= total;
};

const getProjectStatusKey = (project, stats = null, today = getTodayDate()) => {
  const status = project?.status;
  if (status === "farewell") {
    return "farewell";
  }

  if (project?.start_date && today < project.start_date) {
    return "todo";
  }

  if (!isProjectPastEndDate(project, today)) {
    return "in_progress";
  }

  if (status === "overachieved") {
    return "overachieved";
  }

  if (COMPLETED_PROJECT_STATUSES.has(status) || isProjectCompleteByProgress(stats)) {
    return "done";
  }

  return "overdue";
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
  const { t } = useLanguage();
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
  const [localTitle, setLocalTitle] = useState(project?.title || "");
  const [isEditingTitle, setIsEditingTitle] = useState(false);

  const loadDeepData = useCallback(async () => {
    if (!project) {
      return;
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
        const logs = await getHabitLogs(habit.id);
        return {
          ...enrichActionProgress(habit, logs || []),
          type: "habit",
        };
      }),
    );

    setActions(taggedHabits);
    setStats(calculateProjectProgress(taggedHabits));
  }, [onUpdate, project]);

  useEffect(() => {
    if (project && visible) {
      loadDeepData();
      setLocalStartDate(project.start_date);
      setLocalEndDate(project.end_date);
      setLocalColorType(project.color_type || "pure");
      setLocalTitle(project.title || "");
      setIsEditingTitle(false);
      setShowDateSection(false);
    }
  }, [loadDeepData, project, visible]);

  const handleSaveTitle = useCallback(async () => {
    if (!project) {
      return;
    }

    const nextTitle = localTitle.trim();
    if (!nextTitle) {
      Alert.alert(
        t("common.notice", "提示"),
        t("planning.detail.titleRequired", "标题不能为空"),
      );
      setLocalTitle(project.title || "");
      return;
    }

    if (nextTitle !== project.title) {
      setLocalTitle(nextTitle);
      project.title = nextTitle;
      await updatePlanTitle(project.id, nextTitle);
      await syncMentionLinks(
        project.id,
        project.type || "project",
        project.content || "",
      );
      onUpdate && onUpdate();
    }

    setIsEditingTitle(false);
  }, [localTitle, onUpdate, project, t]);

  const handleEditProject = useCallback(() => {
    if (!project) {
      return;
    }

    const bioItem = {
      id: project.id,
      title: localTitle || project.title,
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
  }, [
    closeWithTransition,
    localTitle,
    nativeStack,
    navigation,
    onEditProject,
    onUpdate,
    project,
  ]);

  const handleDeleteProject = useCallback(() => {
    if (!project) {
      return;
    }

    Alert.alert(
      t("planning.detail.deleteProject", "删除项目"),
      t(
        "planning.detail.deleteProjectDeepConfirm",
        "确定删除「{{title}}」及其所有关联数据吗？此操作无法撤销。",
        { title: project.title },
      ),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("common.delete", "删除"),
          style: "destructive",
          onPress: async () => {
            try {
              await deleteProject(project.id);
              onUpdate && onUpdate();
              closeWithTransition();
            } catch (error) {
              console.error("删除项目失败:", error);
              Alert.alert(
                t("common.error", "错误"),
                t("planning.detail.deleteProjectRetryMessage", "删除失败，请重试"),
              );
            }
          },
        },
      ],
    );
  }, [closeWithTransition, onUpdate, project, t]);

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
      async (idx) => {
        if (idx === 1) {
          handleDeleteProject();
        }
      },
    );
  }, [handleDeleteProject, t]);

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
        Alert.alert(
          t("planning.detail.saveFailedTitle", "保存失败"),
          t("planning.detail.startDateSaveFailed", "开始日期暂时无法保存，请稍后重试。"),
        );
        return false;
      }
    },
    [onUpdate, project, t],
  );

  const handleSaveEndDate = useCallback(
    async (dateStr) => {
      if (!project) {
        return;
      }
      try {
        setLocalEndDate(dateStr);
        await updatePlanEndDate(project.id, dateStr);

        // P1 铁律：把 end_date 从过去改到未来必须立刻重置终态 status，
        // 否则规划全景 FINAL_PLAN_STATUSES 过滤会隐藏该项目。
        const today = getTodayDate();
        if (
          dateStr >= today &&
          COMPLETED_PROJECT_STATUSES.has(project.status)
        ) {
          await updatePlanStatus(project.id, "active");
          project.status = "active";
        }

        onUpdate && onUpdate();
        return true;
      } catch (error) {
        console.error("[handleSaveEndDate] Error:", error);
        Alert.alert(
          t("planning.detail.saveFailedTitle", "保存失败"),
          t("planning.detail.endDateSaveFailed", "截止日期暂时无法保存，请稍后重试。"),
        );
        return false;
      }
    },
    [onUpdate, project, t],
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
      Alert.alert(
        t("common.notice", "提示"),
        t("planning.detail.noUnlinkedActions", "暂无未关联的行动可供选择"),
      );
      return;
    }
    setUnlinkedActions(unlinked);
    setIsLinkActionModalVisible(true);
  }, [t]);

  const handleLinkAction = useCallback(
    async (actionId) => {
      try {
        await updatePlanParent(actionId, project.id);
        setIsLinkActionModalVisible(false);
        loadDeepData();
        onUpdate && onUpdate();
      } catch (error) {
        console.error("[handleLinkAction] Error:", error);
        Alert.alert(
          t("common.error", "错误"),
          t("planning.detail.linkActionFailedMessage", "关联失败，请重试"),
        );
      }
    },
    [loadDeepData, onUpdate, project, t],
  );

  const projectDisplaySnapshot = useMemo(() => {
    if (!project) {
      return null;
    }

    return {
      ...project,
      start_date: localStartDate ?? project.start_date ?? null,
      end_date: localEndDate ?? project.end_date ?? null,
    };
  }, [localEndDate, localStartDate, project]);

  if (!project) {
    return null;
  }

  const statusKey = getProjectStatusKey(projectDisplaySnapshot, stats);
  const statusMeta = STATUS_MAP[statusKey] || STATUS_MAP.todo;

  const detail = {
    ac,
    styles,
    project: projectDisplaySnapshot,
    title: localTitle,
    isEditingTitle,
    goal,
    stage,
    statusKey,
    status: {
      ...statusMeta,
      label: t(PROJECT_STATUS_LABEL_KEYS[statusKey], statusMeta.label),
    },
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
    setLocalTitle,
    setIsEditingTitle,
    handleSaveTitle,
    handleMoreOptions,
    handleOpenThoughtTemplate: handleEditProject,
    handleGoalSelect: () => setShowContextPicker(true),
    handleCreateAction,
    handleLinkExistingAction,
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
