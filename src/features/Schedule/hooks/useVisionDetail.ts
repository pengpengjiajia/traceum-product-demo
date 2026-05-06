import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  addProject,
  deleteProject,
  ensureSingleStageForGoal,
  getProjectsByGoal,
  syncMentionLinks,
  updatePlanDetails,
  updatePlanEndDate,
  updatePlanStartDate,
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

  const [title, setTitle] = useState("");
  const [primaryStage, setPrimaryStage] = useState<StageRecord | null>(null);
  const [primaryProjects, setPrimaryProjects] = useState<ProjectRecord[]>([]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localColorType, setLocalColorType] = useState(goal?.color_type || "pure");
  const [localStartDate, setLocalStartDate] = useState<string | null>(goal?.start_date || null);
  const [localEndDate, setLocalEndDate] = useState<string | null>(goal?.end_date || null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [stageTitle, setStageTitle] = useState("");
  const [isEditingStageTitle, setIsEditingStageTitle] = useState(false);

  const loadData = useCallback(async () => {
    if (!goal) return;

    try {
      const stageResult = await ensureSingleStageForGoal(
        goal.id,
        "默认阶段",
        goal.start_date || null,
        goal.end_date || null,
      );
      const projectResult = await getProjectsByGoal(goal.id);

      const allProjects = projectResult as ProjectRecord[];

      setPrimaryStage(stageResult);
      setStageTitle(stageResult?.title || "默认阶段");
      setPrimaryProjects(allProjects);
    } catch (e) {
      console.error("loadVisionDetailData failed:", e);
      setPrimaryStage(null);
      setStageTitle("");
      setPrimaryProjects([]);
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
      Alert.alert("提示", "标题不能为空");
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
  }, [goal, onUpdate, title]);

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

  const handleSavePrimaryStageDate = useCallback(
    async (dateStr: string, field: "start" | "end") => {
      const stage = await ensurePrimaryStage();
      if (!stage) {
        return false;
      }

      await updateStage(
        stage.id,
        stage.title || "默认阶段",
        stage.description,
        field === "start" ? dateStr : stage.start_date,
        field === "end" ? dateStr : stage.end_date,
        stage.images,
      );
      await loadData();
      onUpdate && onUpdate();
      return true;
    },
    [ensurePrimaryStage, loadData, onUpdate],
  );

  const handleSavePrimaryStageStartDate = useCallback(
    (dateStr: string) => handleSavePrimaryStageDate(dateStr, "start"),
    [handleSavePrimaryStageDate],
  );

  const handleSavePrimaryStageEndDate = useCallback(
    (dateStr: string) => handleSavePrimaryStageDate(dateStr, "end"),
    [handleSavePrimaryStageDate],
  );

  const handleSavePrimaryStageTitle = useCallback(async () => {
    const stage = await ensurePrimaryStage();
    if (!stage) {
      return false;
    }

    const nextTitle = stageTitle.trim();
    if (!nextTitle) {
      Alert.alert("提示", "阶段名称不能为空");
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
  }, [ensurePrimaryStage, loadData, onUpdate, stageTitle]);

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
    prompt("新建项目", "输入项目名称", async (text) => {
      if (text && text.trim() && goal?.id) {
        const primaryStage = await ensurePrimaryStage();
        await addProject(goal.id, text.trim(), primaryStage?.id || null, "", null, null);
        await loadData();
        onUpdate && onUpdate();
      }
    });
  }, [ensurePrimaryStage, goal, loadData, onUpdate]);

  const handleDeleteProject = useCallback(
    (projectId: string, projectTitle: string) => {
      Alert.alert("删除项目", `确定删除「${projectTitle}」及其所有任务吗？`, [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: async () => {
            await deleteProject(projectId);
            await loadData();
          },
        },
      ]);
    },
    [loadData],
  );

  const handleMoreOptions = useCallback(() => {
    if (!goal) return;

    showActionSheetWithOptions(
      {
        options: ["取消", "删除目标"],
        destructiveButtonIndex: 1,
        cancelButtonIndex: 0,
      },
      async (idx) => {
        if (idx === 1) {
          Alert.alert("删除", "确定删除该目标及其所有数据吗？", [
            { text: "取消" },
            {
              text: "删除",
              style: "destructive",
              onPress: () => {
                onDelete && onDelete(goal.id);
                onClose && onClose();
              },
            },
          ]);
        }
      },
    );
  }, [goal, onClose, onDelete]);

  return {
    title,
    setTitle,
    isEditingTitle,
    setIsEditingTitle,
    primaryStage,
    primaryProjects,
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
    loadData,
    handleOpenThoughtTemplate,
    handleProjectPress,
    handleAddProject,
    handleDeleteProject,
    handleSaveGoalStartDate,
    handleSaveGoalEndDate,
    handleSavePrimaryStageTitle,
    handleSavePrimaryStageStartDate,
    handleSavePrimaryStageEndDate,
    handleSaveTitle,
    handleMoreOptions,
  };
}
