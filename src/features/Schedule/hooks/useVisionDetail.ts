import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useLanguage } from "@shared/i18n/LanguageContext";
import {
  advanceGoalStage,
  addProject,
  deleteProject,
  ensureSingleStageForGoal,
  getProjectsByGoal,
  getStagesByGoal,
  syncMentionLinks,
  updatePlanDetails,
  updatePlanEndDate,
  updatePlanStartDate,
  updatePlanStatus,
  updatePlanTitle,
  updateStage,
} from "@shared/database";
import { prompt, showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";

import type { ProjectRecord, StageRecord } from "@shared/database/contracts";

import type {
  NavigationLike,
  UseVisionDetailParams,
  VisionBioItem,
} from "./useVisionDetail.types";

type StageWithProjects = StageRecord & {
  projectCount: number;
  projects: ProjectRecord[];
};

export default function useVisionDetail({
  goal,
  visible,
  onClose,
  onUpdate,
  onOpenPlan,
  onDelete,
  nativeStack = false,
}: UseVisionDetailParams) {
  const navigation = useNavigation<NavigationLike>();
  const { t } = useLanguage();

  const [title, setTitle] = useState("");
  const [primaryStage, setPrimaryStage] = useState<StageRecord | null>(null);
  const [primaryProjects, setPrimaryProjects] = useState<ProjectRecord[]>([]);
  const [historicalStages, setHistoricalStages] = useState<StageWithProjects[]>([]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localColorType, setLocalColorType] = useState(goal?.color_type || "pure");
  const [localStartDate, setLocalStartDate] = useState<string | null>(goal?.start_date || null);
  const [localEndDate, setLocalEndDate] = useState<string | null>(goal?.end_date || null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [stageTitle, setStageTitle] = useState("");
  const [isEditingStageTitle, setIsEditingStageTitle] = useState(false);
  const [isAdvancingStage, setIsAdvancingStage] = useState(false);
  const isAdvancingStageRef = useRef(false);

  const loadData = useCallback(async () => {
    if (!goal) return;

    try {
      const stageResult = await ensureSingleStageForGoal(
        goal.id,
        "默认阶段",
        goal.start_date || null,
        goal.end_date || null,
      );
      const [projectResult, stageListResult] = await Promise.all([
        getProjectsByGoal(goal.id),
        getStagesByGoal(goal.id),
      ]);

      const allProjects = projectResult as ProjectRecord[];
      const stageList = stageListResult as StageRecord[];
      const currentStageId = stageResult?.id || null;
      const projectsInCurrentStage = currentStageId
        ? allProjects.filter((project) => project.stage_id === currentStageId)
        : [];
      const history = stageList
        .filter((stage) => stage.id !== currentStageId)
        .map((stage) => {
          // Time-overlap: project.start_date <= stage.end_date AND (project.end_date IS NULL OR project.end_date >= stage.start_date)
          const matched = allProjects.filter((p) => {
            if (!stage.start_date || !p.start_date) return false;
            const stageEnd = stage.end_date || "9999-12-31";
            const projEnd = p.end_date || "9999-12-31";
            return p.start_date <= stageEnd && projEnd >= stage.start_date;
          });
          return {
            ...stage,
            projectCount: matched.length,
            projects: matched,
          };
        })
        .reverse();

      setPrimaryStage(stageResult);
      setStageTitle(stageResult?.title || "默认阶段");
      setPrimaryProjects(projectsInCurrentStage);
      setHistoricalStages(history);
    } catch (e) {
      console.error("loadVisionDetailData failed:", e);
      setPrimaryStage(null);
      setStageTitle("");
      setPrimaryProjects([]);
      setHistoricalStages([]);
    }
  }, [goal]);

  useEffect(() => {
    if (goal && visible) {
      setTitle(goal.title);
      setLocalColorType(goal.color_type || "pure");
      setLocalStartDate(goal.start_date || null);
      setLocalEndDate(goal.end_date || null);
      setIsEditingTitle(false);
      setIsEditingStageTitle(false);
      void loadData();
    }
  }, [goal, visible, loadData]);

  const handleSaveTitle = useCallback(async () => {
    if (!goal) {
      return;
    }

    const nextTitle = title.trim();
    if (!nextTitle) {
      Alert.alert(
        t("common.notice", "提示"),
        t("planning.detail.titleRequired", "标题不能为空"),
      );
      setTitle(goal.title || "");
      return;
    }

    if (nextTitle !== goal.title) {
      setTitle(nextTitle);
      await updatePlanTitle(goal.id, nextTitle);
      await syncMentionLinks(goal.id, goal.type || "goal", goal.content || "");
      onUpdate && onUpdate();
    }

    setIsEditingTitle(false);
  }, [goal, onUpdate, t, title]);

  const handleSaveGoalStartDate = useCallback(
    async (dateStr: string) => {
      if (!goal) {
        return false;
      }

      setLocalStartDate(dateStr);
      await updatePlanStartDate(goal.id, dateStr);
      onUpdate && onUpdate();
      return true;
    },
    [goal, onUpdate],
  );

  const handleSaveGoalEndDate = useCallback(
    async (dateStr: string) => {
      if (!goal) {
        return false;
      }

      setLocalEndDate(dateStr);
      await updatePlanEndDate(goal.id, dateStr);

      // P1 铁律：把 end_date 从过去改到未来必须重置终态 status，
      // 否则规划全景 FINAL_PLAN_STATUSES 过滤会隐藏该目标。
      const today = getTodayDate();
      const DONE_STATUSES = new Set(["done", "completed"]);
      if (dateStr >= today && DONE_STATUSES.has(goal.status)) {
        await updatePlanStatus(goal.id, "active");
        (goal as any).status = "active";
      }

      onUpdate && onUpdate();
      return true;
    },
    [goal, onUpdate],
  );

  const ensurePrimaryStage = useCallback(async () => {
    if (!goal) {
      return null;
    }

    return (
      primaryStage ||
      (await ensureSingleStageForGoal(
        goal.id,
        "默认阶段",
        goal.start_date || null,
        goal.end_date || null,
      ))
    );
  }, [goal, primaryStage]);



  const handleSavePrimaryStageTitle = useCallback(async () => {
    const stage = await ensurePrimaryStage();
    if (!stage) {
      return false;
    }

    const nextTitle = stageTitle.trim();
    if (!nextTitle) {
      Alert.alert(
        t("common.notice", "提示"),
        t("planning.detail.stageNameRequired", "阶段名称不能为空"),
      );
      setStageTitle(stage.title || "默认阶段");
      setIsEditingStageTitle(false);
      return false;
    }

    if (nextTitle !== stage.title) {
      await updateStage(
        stage.id,
        nextTitle,
        stage.description,
        stage.start_date,
        stage.end_date,
        stage.images,
      );
      setPrimaryStage({ ...stage, title: nextTitle });
      setStageTitle(nextTitle);
      await loadData();
      onUpdate && onUpdate();
    }

    setIsEditingStageTitle(false);
    return true;
  }, [ensurePrimaryStage, loadData, onUpdate, stageTitle, t]);

  const handleOpenThoughtTemplate = useCallback(() => {
    if (!goal) return;

    const bioItem = {
      id: goal.id,
      title: title || goal.title || "",
      content: goal.content || "",
      date: localStartDate || goal.start_date || getTodayDate(),
      images: [],
      type: goal.type || "goal",
    };

    const openEditor = () => {
      navigation.navigate("BioDetail", {
        bioItem,
        onSave: async (newItem: VisionBioItem) => {
          await updatePlanDetails(
            goal.id,
            newItem.title,
            newItem.content,
            newItem.date,
            localEndDate || goal.end_date || null,
            newItem.images,
          );
          await syncMentionLinks(goal.id, goal.type || "goal", newItem.content || "");
          setLocalStartDate(newItem.date || null);
          onUpdate && onUpdate();
          return goal.id;
        },
        onDelete: null,
      });
    };

    if (nativeStack) {
      openEditor();
      return;
    }

    onClose?.(openEditor);
  }, [goal, localEndDate, localStartDate, nativeStack, navigation, onClose, onUpdate, title]);

  const handleProjectPress = useCallback(
    (project: ProjectRecord) => {
      if (nativeStack) {
        onOpenPlan && onOpenPlan(project);
        return;
      }

      onClose?.(() => {
        onOpenPlan && onOpenPlan(project);
      });
    },
    [nativeStack, onClose, onOpenPlan],
  );

  const handleAddProject = useCallback(() => {
    prompt(
      t("planning.detail.newProject", "新建项目"),
      t("planning.detail.enterProjectName", "输入项目名称"),
      async (text) => {
        if (text && text.trim() && goal?.id) {
          const primaryStage = await ensurePrimaryStage();
          await addProject(goal.id, text.trim(), primaryStage?.id || null, "", null, null);
          await loadData();
          onUpdate && onUpdate();
        }
      },
    );
  }, [ensurePrimaryStage, goal, loadData, onUpdate, t]);

  const runAdvanceStage = useCallback(
    async (carryOpenProjects: boolean) => {
      if (!goal || isAdvancingStageRef.current) {
        return;
      }

      isAdvancingStageRef.current = true;
      setIsAdvancingStage(true);

      try {
        const nextStage = await advanceGoalStage(goal.id, { carryOpenProjects });
        if (!nextStage) {
          Alert.alert(
            t("planning.detail.nextStageFailedTitle", "下一阶段失败"),
            t("planning.detail.nextStageFailedMessage", "当前阶段暂时无法完成迭代，请稍后重试。"),
          );
          return;
        }

        await loadData();
        onUpdate && onUpdate();
      } finally {
        isAdvancingStageRef.current = false;
        setIsAdvancingStage(false);
      }
    },
    [goal, loadData, onUpdate, t],
  );

  const handleAdvanceStage = useCallback(() => {
    if (!goal || isAdvancingStageRef.current) {
      return;
    }

    Alert.alert(
      t("planning.detail.nextStage", "下一阶段"),
      t("planning.detail.nextStageConfirmSimple", "当前阶段会归入历史，未完成项目将自动带入新阶段。"),
      [
        { text: t("common.cancel", "取消"), style: "cancel" },
        {
          text: t("planning.detail.confirm", "确认"),
          onPress: () => {
            void runAdvanceStage(true);
          },
        },
      ],
    );
  }, [goal, runAdvanceStage, t]);

  const handleDeleteProject = useCallback(
    (projectId: string, projectTitle: string) => {
      Alert.alert(
        t("planning.detail.deleteProject", "删除项目"),
        t("planning.detail.deleteProjectConfirm", "确定删除「{{title}}」及其所有任务吗？", {
          title: projectTitle,
        }),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: t("common.delete", "删除"),
            style: "destructive",
            onPress: async () => {
              await deleteProject(projectId);
              await loadData();
            },
          },
        ],
      );
    },
    [loadData, t],
  );

  const handleMoreOptions = useCallback(() => {
    if (!goal) return;

    showActionSheetWithOptions(
      {
        options: [
          t("common.cancel", "取消"),
          t("planning.detail.endGoal", "结束目标"),
          t("planning.detail.deleteGoal", "删除目标"),
        ],
        destructiveButtonIndex: 2,
        cancelButtonIndex: 0,
      },
      async (idx) => {
        if (idx === 1) {
          Alert.alert(
            t("planning.detail.endGoal", "结束目标"),
            t("planning.detail.endGoalConfirm", "确定结束该目标吗？结束日期将记录为今天。"),
            [
              { text: t("common.cancel", "取消") },
              {
                text: t("planning.detail.confirmEnd", "结束"),
                onPress: async () => {
                  try {
                    const today = getTodayDate();
                    await updatePlanEndDate(goal.id, today);
                    await updatePlanStatus(goal.id, "done");
                    onUpdate && onUpdate();
                    onClose && onClose();
                  } catch (error) {
                    console.error("end goal failed:", error);
                  }
                },
              },
            ],
          );
        } else if (idx === 2) {
          Alert.alert(
            t("common.delete", "删除"),
            t("planning.detail.deleteGoalConfirm", "确定删除该目标及其所有数据吗？"),
            [
              { text: t("common.cancel", "取消") },
              {
                text: t("common.delete", "删除"),
                style: "destructive",
                onPress: async () => {
                  try {
                    const deleted = await onDelete?.(goal.id);
                    if (deleted === false) {
                      return;
                    }
                    onUpdate && onUpdate();
                    onClose && onClose();
                  } catch (error) {
                    console.error("delete goal failed:", error);
                    Alert.alert(
                      t("planning.detail.deleteActionFailedTitle", "删除失败"),
                      t("planning.detail.deleteGoalFailedMessage", "无法删除该目标"),
                    );
                  }
                },
              },
            ],
          );
        }
      },
    );
  }, [goal, onClose, onDelete, onUpdate, t]);

  return {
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
    loadData,
    handleOpenThoughtTemplate,
    handleProjectPress,
    handleAddProject,
    handleAdvanceStage,
    handleDeleteProject,
    handleSaveGoalStartDate,
    handleSaveGoalEndDate,
    handleSavePrimaryStageTitle,
    handleSaveTitle,
    handleMoreOptions,
  };
}
