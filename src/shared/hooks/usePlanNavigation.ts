import { useCallback } from "react";
import { Alert } from "react-native";
import {
  getItem,
  getPlanById,
  searchItems,
  syncMentionLinks,
  updateStage,
} from "@shared/database";
import { getTodayDate } from "@shared/utils/date";

import type { PlanKind, PlanRecord, StageRecord } from "@shared/database/contracts";

type NavigationLike = {
  navigate: (screen: string, params?: Record<string, unknown>) => void;
};

type ThoughtLike = {
  id: string;
  title: string;
  content?: string | null;
  updated_at?: number | null;
};

type DiaryLike = {
  id: string;
  title: string;
  content?: string | null;
  images?: string[] | null;
};

type ItemLike = {
  id: string;
  title: string;
  [key: string]: unknown;
};

type BioEditableItem = {
  id: string;
  title: string;
  content?: string | null;
  date?: string | null;
  images?: string[];
  type?: string;
  updated_at?: number | null;
};

type StageLike = StageRecord & {
  parent_id?: string | null;
  description?: string | null;
};

type PlanLike = PlanRecord & {
  type?: PlanKind | "stage" | string | null;
};

interface UsePlanNavigationParams {
  navigation: NavigationLike;
  plans: PlanLike[];
  thoughts: ThoughtLike[];
  diaries: DiaryLike[];
  setSelectedPlan: (plan: PlanLike | null) => void;
  setSelectedProject: (plan: PlanLike | null) => void;
  setIsVisionDetailVisible: (visible: boolean) => void;
  setIsHabitDetailVisible: (visible: boolean) => void;
  setIsPlanDetailVisible: (visible: boolean) => void;
  handleAddVision: () => void;
  handleAddStandaloneProject: () => void;
  loadPlans: () => void | Promise<void>;
  isAddModalVisible: boolean;
  setIsAddModalVisible: (visible: boolean) => void;
  startEditing: (item: BioEditableItem) => void;
  setDiaryTitle: (title: string) => void;
  setInputText: (text: string) => void;
  setSelectedImages: (images: string[]) => void;
  setEditingDiaryId: (id: string | null) => void;
  setModalBacklinks: (links: unknown[]) => void;
}

export interface UsePlanNavigationResult {
  handleOpenPlanDetail: (plan: PlanLike | StageLike | null, type?: string | null) => void;
  handleOpenStageDetail: (stage: StageLike) => void;
  handleMentionClick: (itemTitle: string) => Promise<void>;
}

export const usePlanNavigation = ({
  navigation,
  plans,
  thoughts,
  diaries,
  setSelectedPlan,
  setSelectedProject,
  setIsVisionDetailVisible,
  setIsHabitDetailVisible,
  setIsPlanDetailVisible,
  handleAddVision,
  handleAddStandaloneProject,
  loadPlans,
  isAddModalVisible,
  setIsAddModalVisible,
  startEditing,
  setDiaryTitle,
  setInputText,
  setSelectedImages,
  setEditingDiaryId,
  setModalBacklinks,
}: UsePlanNavigationParams): UsePlanNavigationResult => {
  const handleOpenPlanDetail = useCallback(
    (plan: PlanLike | StageLike | null, type?: string | null) => {
      const targetType = type || (plan ? plan.type : null);

      if (targetType === "goal") {
        if (plan) {
          setSelectedPlan(plan as PlanLike);
          setIsVisionDetailVisible(true);
        } else {
          handleAddVision();
        }
      } else if (targetType === "project") {
        if (plan) {
          setSelectedProject(plan as PlanLike);
        } else {
          handleAddStandaloneProject();
        }
      } else if (targetType === "habit") {
        setSelectedPlan(plan as PlanLike);
        setIsHabitDetailVisible(true);
      } else if (targetType === "stage") {
        const stage = plan as StageLike | null;
        const goalId = stage?.parent_id || stage?.plan_id;
        if (stage && goalId) {
          const goal = plans.find((entry) => entry.id === goalId);
          if (goal) {
            setSelectedPlan(goal);
            setIsVisionDetailVisible(true);
          } else {
            getPlanById(goalId).then((loadedGoal) => {
              if (loadedGoal) {
                setSelectedPlan(loadedGoal as PlanLike);
                setIsVisionDetailVisible(true);
              }
            });
          }
        }
      } else {
        setSelectedPlan(plan as PlanLike | null);
        setIsPlanDetailVisible(true);
      }
    },
    [
      plans,
      setSelectedPlan,
      setSelectedProject,
      setIsVisionDetailVisible,
      setIsHabitDetailVisible,
      setIsPlanDetailVisible,
      handleAddVision,
      handleAddStandaloneProject,
    ],
  );

  const handleOpenStageDetail = useCallback(
    (stage: StageLike) => {
      setIsVisionDetailVisible(false);

      const stageAsBioItem: BioEditableItem = {
        id: stage.id,
        title: stage.title,
        content: stage.description,
        date: stage.start_date || getTodayDate(),
        images: [],
        type: "stage",
      };

      if (stage.images) {
        try {
          stageAsBioItem.images = Array.isArray(stage.images)
            ? stage.images
            : JSON.parse(stage.images);
        } catch {
          stageAsBioItem.images = [];
        }
      }

      navigation.navigate("BioDetail", {
        bioItem: stageAsBioItem,
        onSave: async (updatedItem: BioEditableItem) => {
          await updateStage(
            stage.id,
            updatedItem.title,
            updatedItem.content,
            updatedItem.date,
            stage.end_date,
            updatedItem.images || [],
          );
          await syncMentionLinks(stage.id, "stage", updatedItem.content || "");
          await loadPlans();
        },
        onDelete: async () => {
          Alert.alert("提示", "请在长期目标详情页删除阶段");
        },
      });
    },
    [navigation, setIsVisionDetailVisible, loadPlans],
  );

  const handleMentionClick = useCallback(
    async (itemTitle: string) => {
      const searchRes = (await searchItems(itemTitle)) as ItemLike[];
      const exactItem = searchRes.find((item) => item.title === itemTitle);

      if (exactItem) {
        const fullItem = await getItem(exactItem.id);
        if (fullItem) {
          if (isAddModalVisible) setIsAddModalVisible(false);
          setTimeout(() => navigation.navigate("AddItem", { item: fullItem }), 300);
          return;
        }
      }

      const exactDiary = diaries.find((diary) => diary.title === itemTitle);
      if (exactDiary) {
        if (isAddModalVisible) setIsAddModalVisible(false);
        setTimeout(() => {
          startEditing(exactDiary);
        }, 300);
        return;
      }

      const exactThought = thoughts.find((thought) => thought.title === itemTitle);
      if (exactThought) {
        if (isAddModalVisible) setIsAddModalVisible(false);
        setTimeout(() => {
          startEditing({
            id: exactThought.id,
            title: exactThought.title,
            content: exactThought.content,
            images: [],
            type: "thought",
            updated_at: exactThought.updated_at,
          });
        }, 300);
        return;
      }

      Alert.alert("没有找到", `是否创建名为"${itemTitle}"的日记?`, [
        { text: "取消", style: "cancel" },
        {
          text: "创建",
          onPress: () => {
            if (isAddModalVisible) setIsAddModalVisible(false);
            setTimeout(() => {
              setDiaryTitle(itemTitle);
              setInputText("");
              setSelectedImages([]);
              setEditingDiaryId(null);
              setModalBacklinks([]);
              setIsAddModalVisible(true);
            }, 300);
          },
        },
      ]);
    },
    [
      navigation,
      diaries,
      thoughts,
      isAddModalVisible,
      setIsAddModalVisible,
      startEditing,
      setDiaryTitle,
      setInputText,
      setSelectedImages,
      setEditingDiaryId,
      setModalBacklinks,
    ],
  );

  return {
    handleOpenPlanDetail,
    handleOpenStageDetail,
    handleMentionClick,
  };
};
