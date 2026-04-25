import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  addProject,
  addStage,
  deleteProject,
  deleteStage,
  getBacklinks,
  getGoalFocusDailyByRange,
  getGoalStreamDailyByRange,
  getProjectsByGoal,
  getStagesByGoal,
  getThought,
  syncMentionLinks,
  updatePlanPhase,
  updatePlanTitle,
  updateStage,
} from "@shared/database";
import {
  prompt,
  showActionSheetWithOptions,
} from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";

import type {
  ProjectRecord,
  StageRecord,
} from "@shared/database/contracts";
import {
  formatVisionDate,
  getGoalRange,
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

export default function useVisionDetail({
  goal,
  visible,
  onClose,
  onUpdate,
  onOpenPlan,
  onDelete,
}: UseVisionDetailParams) {
  const navigation = useNavigation<NavigationLike>();

  const [title, setTitle] = useState("");
  const [stages, setStages] = useState<StageRecord[]>([]);
  const [stageProjects, setStageProjects] = useState<Record<string, ProjectRecord[]>>({});
  const [orphanProjects, setOrphanProjects] = useState<ProjectRecord[]>([]);
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [localColorType, setLocalColorType] = useState(goal?.color_type || "pure");
  const [stageThoughts, setStageThoughts] = useState<StageThoughtGroup[]>([]);
  const [rootThought, setRootThought] = useState<ThoughtLike | null>(null);
  const [goalFocusDaily, setGoalFocusDaily] = useState<Record<string, unknown>[]>([]);
  const [goalStreamData, setGoalStreamData] = useState<Record<string, unknown>[]>([]);
  const expandedStagesRef = useRef(expandedStages);

  useEffect(() => {
    expandedStagesRef.current = expandedStages;
  }, [expandedStages]);

  const loadData = useCallback(async () => {
    if (!goal) return;

    try {
      const { start, end } = getGoalRange();

      const [stageResult, projectResult, focusResult, streamResult] =
        await Promise.allSettled([
          getStagesByGoal(goal.id),
          getProjectsByGoal(goal.id),
          getGoalFocusDailyByRange(goal.id, start, end),
          getGoalStreamDailyByRange(goal.id, start, end),
        ]);

      const stageData =
        stageResult.status === "fulfilled" ? (stageResult.value as StageRecord[]) : [];
      const allProjects =
        projectResult.status === "fulfilled"
          ? (projectResult.value as ProjectRecord[])
          : [];
      const focusRows =
        focusResult.status === "fulfilled"
          ? (focusResult.value as Record<string, unknown>[])
          : [];
      const streamRows =
        streamResult.status === "fulfilled"
          ? (streamResult.value as Record<string, unknown>[])
          : [];

      setStages(stageData);
      setGoalFocusDaily(focusRows);
      setGoalStreamData(streamRows);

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
        getBacklinks: async (projectId) =>
          ((await getBacklinks(projectId)) as ThoughtLike[]) || [],
      });
      setStageThoughts(stageThoughtsArr);

      if (goal.root_thought_id) {
        try {
          const thought = (await getThought(goal.root_thought_id)) as ThoughtLike | null;
          setRootThought(thought || null);
        } catch {
          setRootThought(null);
        }
      } else {
        setRootThought(null);
      }
    } catch (e) {
      console.error("loadVisionDetailData failed:", e);
      setStages([]);
      setStageProjects({});
      setOrphanProjects([]);
      setStageThoughts([]);
      setGoalFocusDaily([]);
      setGoalStreamData([]);
      setRootThought(null);
    }
  }, [goal]);

  useEffect(() => {
    if (goal && visible) {
      setTitle(goal.title);
      setLocalColorType(goal.color_type || "pure");
      void loadData();
    }
  }, [goal, visible, loadData]);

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
      onClose && onClose();
      setTimeout(() => {
        const bioItem: VisionBioItem = {
          id: `stage_${stage.id}`,
          title: stage.title || "",
          content: stage.description || "",
          date: stage.start_date || getTodayDate(),
          images: [],
        };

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
          },
          onDelete: null,
        });
      }, 350);
    },
    [navigation, onClose, onUpdate],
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

  const handleOpenRootThought = useCallback(() => {
    if (!rootThought) return;
    onClose && onClose();
    setTimeout(() => {
      navigation.navigate("BioDetail", { bioItem: rootThought });
    }, 350);
  }, [rootThought, onClose, navigation]);

  const handleProjectPress = useCallback(
    (project: ProjectRecord) => {
      onClose && onClose();
      onOpenPlan && onOpenPlan(project);
    },
    [onClose, onOpenPlan],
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
    stageThoughts,
    rootThought,
    goalFocusDaily,
    goalStreamData,
    loadData,
    toggleStage,
    handleAddStage,
    handleStagePress,
    handleStageLongPress,
    handleOpenRootThought,
    handleProjectPress,
    handleAddProjectToStage,
    handleAddOrphanProject,
    handleDeleteProject,
    handleMoreOptions,
    fmtDate: formatVisionDate,
  };
}
