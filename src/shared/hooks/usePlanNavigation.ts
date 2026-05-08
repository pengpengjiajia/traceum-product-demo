import { useCallback } from "react";
import { Alert } from "react-native";
import {
  getItem,
  getPlanById,
  searchItems,
  syncMentionLinks,
  updateStage,
} from "@shared/database";
import { useLanguage } from "@shared/i18n";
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
  setModalBacklinks?: (links: unknown[]) => void;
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
  const { t } = useLanguage();

  const handleOpenPlanDetail = useCallback(
    (plan: PlanLike | StageLike | null, type?: string | null) => {
      const targetType = type || (plan ? plan.type : null);

      if (targetType === "goal") {
        if (plan) {
          navigation.navigate("SchedulePlanDetail", {
            detailType: "goal",
            plan,
          });
        } else {
          handleAddVision();
        }
      } else if (targetType === "project") {
        if (plan) {
          navigation.navigate("SchedulePlanDetail", {
            detailType: "project",
            plan,
          });
        } else {
          handleAddStandaloneProject();
        }
      } else if (targetType === "habit") {
        if (plan) {
          navigation.navigate("SchedulePlanDetail", {
            detailType: "habit",
            plan,
          });
        }
      } else if (targetType === "stage") {
        const stage = plan as StageLike | null;
        const goalId = stage?.parent_id || stage?.plan_id;
        if (stage && goalId) {
          const goal = plans.find((entry) => entry.id === goalId);
          if (goal) {
            navigation.navigate("SchedulePlanDetail", {
              detailType: "goal",
              plan: goal,
            });
          } else {
            getPlanById(goalId).then((loadedGoal) => {
              if (loadedGoal) {
                navigation.navigate("SchedulePlanDetail", {
                  detailType: "goal",
                  plan: loadedGoal as PlanLike,
                });
              }
            });
          }
        }
      } else {
        if (plan) {
          navigation.navigate("SchedulePlanDetail", {
            detailType: "plan",
            plan,
          });
        }
      }
    },
    [
      navigation,
      plans,
      handleAddVision,
      handleAddStandaloneProject,
    ],
  );

  const handleOpenStageDetail = useCallback(
    (stage: StageLike) => {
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
          return stage.id;
        },
        onDelete: async () => {
          Alert.alert(
            t("common.notice", "提示"),
            t("planning.detail.deleteStageInGoalDetail", "请在长期目标详情页删除阶段"),
          );
        },
      });
    },
    [navigation, loadPlans, t],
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

      Alert.alert(
        t("thoughts.mentions.notFoundTitle", "没有找到"),
        t("thoughts.mentions.createDiaryConfirm", '是否创建名为"{{title}}"的日记?', {
          title: itemTitle,
        }),
        [
          { text: t("common.cancel", "取消"), style: "cancel" },
          {
            text: t("thoughts.mentions.createDiary", "创建"),
            onPress: () => {
              if (isAddModalVisible) setIsAddModalVisible(false);
              setTimeout(() => {
                setDiaryTitle(itemTitle);
                setInputText("");
                setSelectedImages([]);
                setEditingDiaryId(null);
                setModalBacklinks?.([]);
                setIsAddModalVisible(true);
              }, 300);
            },
          },
        ],
      );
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
      t,
    ],
  );

  return {
    handleOpenPlanDetail,
    handleOpenStageDetail,
    handleMentionClick,
  };
};
