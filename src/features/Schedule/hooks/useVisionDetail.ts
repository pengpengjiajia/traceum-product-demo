import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  addProject,
  addStage,
  deleteProject,
  deleteStage,
  getBacklinks,
  getProjectsByGoal,
  getStagesByGoal,
  syncMentionLinks,
  updatePlanDetails,
  updatePlanEndDate,
  updatePlanPhase,
  updatePlanStartDate,
  updatePlanTitle,
  updateStage,
} from "@shared/database";
import { prompt, showActionSheetWithOptions } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";

import type { ProjectRecord, StageRecord } from "@shared/database/contracts";
import type { BacklinkRecord } from "@shared/database/relationshipTypes";
import {
  formatVisionDate,
  groupProjectsByStage,
  loadStageThoughtGroups,
} from "./useVisionDetail.helpers";

import type {
  NavigationLike,
  StageThoughtGroup,
  ThoughtLike,
  UseVisionDetailParams,
  VisionBioItem,
} from "./useVisionDetail.types";

const toThoughtLike = (backlink: BacklinkRecord): ThoughtLike => ({
  ...backlink,
  id: String(backlink.id),
});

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
  const [stages, setStages] = useState<StageRecord[]>([]);
  const [stageProjects, setStageProjects] = useState<Record<string, ProjectRecord[]>>({});
  const [orphanProjects, setOrphanProjects] = useState<ProjectRecord[]>([]);
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localColorType, setLocalColorType] = useState(goal?.color_type || "pure");
  const [localStartDate, setLocalStartDate] = useState<string | null>(goal?.start_date || null);
  const [localEndDate, setLocalEndDate] = useState<string | null>(goal?.end_date || null);
  const [stageThoughts, setStageThoughts] = useState<StageThoughtGroup[]>([]);
  const expandedStagesRef = useRef(expandedStages);

  useEffect(() => {
    expandedStagesRef.current = expandedStages;
  }, [expandedStages]);

  const loadData = useCallback(async () => {
    if (!goal) return;

    try {
      const [stageResult, projectResult] = await Promise.allSettled([
        getStagesByGoal(goal.id),
        getProjectsByGoal(goal.id),
      ]);

      const stageData =
        stageResult.status === "fulfilled" ? (stageResult.value as StageRecord[]) : [];
      const allProjects =
        projectResult.status === "fulfilled"
          ? (projectResult.value as ProjectRecord[])
          : [];

      setStages(stageData);

      const { grouped, orphans } = groupProjectsByStage(stageData, allProjects);

      setStageProjects(grouped);
      setOrphanProjects(orphans);

      if (Object.keys(expandedStagesRef.current).length === 0 && stageData.length > 0) {
        const expanded: Record<string, boolean> = {};
        stageData.forEach((stage) => {
          expanded[stage.id] = true;
        });
        setExpandedStages(expanded);
      }

      const stageThoughtsArr = await loadStageThoughtGroups({
        stageData,
        grouped,
        orphans,
        loadProjectBacklinks: async (projectId) =>
          (await getBacklinks(projectId, "project")).map(toThoughtLike),
      });
      setStageThoughts(stageThoughtsArr);
    } catch (e) {
      console.error("loadVisionDetailData failed:", e);
      setStages([]);
      setStageProjects({});
      setOrphanProjects([]);
      setStageThoughts([]);
    }
  }, [goal]);

  useEffect(() => {
    if (goal && visible) {
      setTitle(goal.title);
      setLocalColorType(goal.color_type || "pure");
      setLocalStartDate(goal.start_date || null);
      setLocalEndDate(goal.end_date || null);
      void loadData();
    }
  }, [goal, visible, loadData]);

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

  const toggleStage = useCallback((stageId: string) => {
    setExpandedStages((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  }, []);

  const handleAddStage = useCallback(() => {
    if (!goal) return;

    prompt("新建阶段", '输入阶段名称（如"系统学习期"）', async (text) => {
      if (text && text.trim()) {
        const today = getTodayDate();
        await addStage(goal.id, text.trim(), "", today, null);
        await loadData();
      }
    });
  }, [goal, loadData]);

  const handleStagePress = useCallback(
    (stage: StageRecord & { start_date?: string | null; end_date?: string | null }) => {
      const bioItem: VisionBioItem = {
        id: stage.id,
        title: stage.title || "",
        content: stage.description || "",
        date: stage.start_date || getTodayDate(),
        images: [],
        type: "stage",
      };
      const openEditor = () => {
        navigation.navigate("BioDetail", {
          bioItem,
          onSave: async (newItem: VisionBioItem) => {
            await updateStage(
              stage.id,
              newItem.title,
              newItem.content,
              stage.start_date,
              stage.end_date,
            );
            await syncMentionLinks(stage.id, "stage", newItem.content || "");
            onUpdate && onUpdate();
            return stage.id;
          },
          onDelete: null,
        });
      };

      if (nativeStack) {
        openEditor();
        return;
      }

      onClose?.(openEditor);
    },
    [nativeStack, navigation, onClose, onUpdate],
  );

  const handleStageLongPress = useCallback(
    (
      stage: StageRecord & {
        start_date?: string | null;
        end_date?: string | null;
        description?: string | null;
      },
    ) => {
      showActionSheetWithOptions(
        {
          options: ["取消", "设置开始日期", "设置结束日期", "编辑策略", "删除阶段"],
          destructiveButtonIndex: 4,
          cancelButtonIndex: 0,
        },
        async (idx) => {
          if (idx === 1) {
            prompt(
              "开始日期",
              "格式: YYYY-MM-DD",
              async (dateStr) => {
                if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
                  await updateStage(
                    stage.id,
                    stage.title,
                    stage.description,
                    dateStr.trim(),
                    stage.end_date,
                  );
                  await loadData();
                }
              },
              "plain-text",
              stage.start_date || "",
            );
          } else if (idx === 2) {
            prompt(
              "结束日期",
              "格式: YYYY-MM-DD（留空表示进行中）",
              async (dateStr) => {
                const endDate =
                  dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())
                    ? dateStr.trim()
                    : null;
                await updateStage(
                  stage.id,
                  stage.title,
                  stage.description,
                  stage.start_date,
                  endDate,
                );
                await loadData();
              },
              "plain-text",
              stage.end_date || "",
            );
          } else if (idx === 3) {
            handleStagePress(stage);
          } else if (idx === 4) {
            Alert.alert("删除阶段", `确定要删除「${stage.title}」吗？`, [
              { text: "取消", style: "cancel" },
              {
                text: "删除",
                style: "destructive",
                onPress: async () => {
                  await deleteStage(stage.id);
                  await loadData();
                },
              },
            ]);
          }
        },
      );
    },
    [loadData, handleStagePress],
  );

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

  const handleAddProjectToStage = useCallback(
    (stageId: string) => {
      prompt("新建项目", "输入项目名称", async (text) => {
        if (text && text.trim() && goal?.id) {
          await addProject(goal.id, text.trim(), stageId, "", null, null);
          await loadData();
          onUpdate && onUpdate();
        }
      });
    },
    [goal, loadData, onUpdate],
  );

  const handleAddOrphanProject = useCallback(() => {
    prompt("新建独立项目", "输入项目名称", async (text) => {
      if (text && text.trim() && goal?.id) {
        await addProject(goal.id, text.trim(), null, "", null, null);
        await loadData();
        onUpdate && onUpdate();
      }
    });
  }, [goal, loadData, onUpdate]);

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
        options: ["取消", "编辑标题", "标记完成", "归档", "删除目标"],
        destructiveButtonIndex: 4,
        cancelButtonIndex: 0,
      },
      async (idx) => {
        if (idx === 1) {
          prompt(
            "编辑标题",
            null,
            async (text) => {
              if (text && text.trim()) {
                setTitle(text.trim());
                await updatePlanTitle(goal.id, text.trim());
                await syncMentionLinks(goal.id, goal.type || "goal", goal.content || "");
                onUpdate && onUpdate();
              }
            },
            "plain-text",
            title,
          );
        } else if (idx === 2) {
          await updatePlanPhase(goal.id, "star");
          onUpdate && onUpdate();
          Alert.alert("🌟 已达成", "恭喜你实现了这个目标！");
        } else if (idx === 3) {
          await updatePlanPhase(goal.id, "archived");
          onUpdate && onUpdate();
          onClose && onClose();
        } else if (idx === 4) {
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
  }, [goal, title, onUpdate, onClose, onDelete]);

  return {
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
    stageThoughts,
    loadData,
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
    fmtDate: formatVisionDate,
  };
}
