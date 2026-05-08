import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StatusBar, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  addItemLog,
  checkInHabit,
  createPlantLink,
  getHabitLinkedItems,
  getPlanById,
  insertPlan,
  linkHabitToItem,
  syncMentionLinks,
  updatePlanColorType,
  updatePlanDetails,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { usePlanActions } from "@shared/hooks/usePlanActions";
import { useScheduleData } from "../hooks/useScheduleData";
import ActionDetailModal from "../components/ActionDetailModal";
import PlanDetailModal from "../components/PlanDetailModal";
import PlanDraftCreateModal from "../components/PlanDraftCreateModal";
import ProjectDetailModal from "../components/ProjectDetailModal";
import VisionDetailModal from "../components/VisionDetailModal";

const DETAIL_TYPE_BY_PLAN_TYPE = {
  goal: "goal",
  project: "project",
  habit: "habit",
};

const resolveDetailType = (detailType, plan) =>
  detailType || DETAIL_TYPE_BY_PLAN_TYPE[plan?.type] || "plan";

const normalizeDraftImages = (images) => {
  if (Array.isArray(images)) {
    return images.filter(Boolean);
  }
  if (!images || typeof images !== "string") {
    return [];
  }
  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
};

const serializeDraftImages = (images) => {
  const normalized = normalizeDraftImages(images);
  return normalized.length > 0 ? JSON.stringify(normalized) : null;
};

export default function SchedulePlanDetailScreen({ route, navigation }) {
  const ac = useAdaptiveColors("schedule");
  const params = route?.params || {};
  const routePlan = params.plan || null;
  const detailType = resolveDetailType(params.detailType, routePlan);
  const createDraft = params.createDraft || null;
  const [currentPlan, setCurrentPlan] = useState(routePlan);
  const [linkedItems, setLinkedItems] = useState([]);
  const scheduleData = useScheduleData(() => {});
  const { plans, habitLogs, loadPlans, loadHabitLogs, handleDeletePlan } = scheduleData;

  const noopSetUpgradeSourceHabit = useCallback(() => {}, []);
  const { handleCreateHabitSubmit } = usePlanActions({
    loadPlans,
    upgradeSourceHabit: null,
    setUpgradeSourceHabit: noopSetUpgradeSourceHabit,
  });

  useEffect(() => {
    setCurrentPlan(routePlan);
  }, [routePlan]);

  const refreshCurrentPlan = useCallback(async () => {
    await loadPlans();
    if (!currentPlan?.id) {
      return;
    }

    const fresh = await getPlanById(currentPlan.id);
    if (fresh) {
      setCurrentPlan(fresh);
    }
  }, [currentPlan?.id, loadPlans]);

  const refreshLinkedItems = useCallback(
    async (planId = currentPlan?.id) => {
      if (!planId) {
        setLinkedItems([]);
        return [];
      }

      const items = await getHabitLinkedItems(planId);
      setLinkedItems(items || []);
      return items || [];
    },
    [currentPlan?.id],
  );

  useFocusEffect(
    useCallback(() => {
      void refreshCurrentPlan();
      void loadHabitLogs();
      if (detailType === "habit" && currentPlan?.id) {
        void refreshLinkedItems(currentPlan.id);
      }
    }, [
      currentPlan?.id,
      detailType,
      loadHabitLogs,
      refreshCurrentPlan,
      refreshLinkedItems,
    ]),
  );

  const closeDetail = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  const openPlanDetail = useCallback(
    (plan, nextType) => {
      if (!plan) {
        return;
      }
      navigation.push("SchedulePlanDetail", {
        detailType: resolveDetailType(nextType, plan),
        plan,
      });
    },
    [navigation],
  );

  const openHabitCreator = useCallback(
    (parentPlan) => {
      navigation.push("SchedulePlanDetail", {
        detailType: "habit-create",
        parentPlanId: parentPlan?.id || parentPlan || null,
        parentPlan: typeof parentPlan === "object" ? parentPlan : null,
      });
    },
    [navigation],
  );

  const performCheckIn = useCallback(
    async (planId, date, value, unit) => {
      await checkInHabit(planId, date, value, unit);

      const items = await getHabitLinkedItems(planId);
      if (items.length > 0) {
        const sourcePlan =
          currentPlan?.id === planId
            ? currentPlan
            : plans.find((plan) => plan.id === planId);
        const title = sourcePlan ? sourcePlan.title : "未知任务";
        const valueStr = value && unit ? ` ${value}${unit}` : "";
        for (const item of items) {
          await addItemLog(item.id, "use", planId, `${title}${valueStr}`, date);
        }
      }

      await loadHabitLogs();
    },
    [currentPlan, loadHabitLogs, plans],
  );

  const handleUpdateItems = useCallback(
    async (newItems) => {
      setLinkedItems(newItems);
      if (!currentPlan?.id) {
        return;
      }

      const currentIds = linkedItems.map((item) => item.id);
      for (const item of newItems) {
        if (!currentIds.includes(item.id)) {
          await linkHabitToItem(currentPlan.id, item.id);
        }
      }
      await refreshLinkedItems(currentPlan.id);
    },
    [currentPlan?.id, linkedItems, refreshLinkedItems],
  );

  const handleActionUpdate = useCallback(async () => {
    await refreshCurrentPlan();
    await refreshLinkedItems();
  }, [refreshCurrentPlan, refreshLinkedItems]);

  const handlePlanUpdate = useCallback(
    async (id, title, content, startDate, endDate, colorType) => {
      await updatePlanDetails(id, title, content, startDate, endDate);
      if (colorType) {
        await updatePlanColorType(id, colorType);
      }
      await refreshCurrentPlan();
    },
    [refreshCurrentPlan],
  );

  const handlePlanUpdateOrRefresh = useCallback(
    async (...args) => {
      if (args[0]) {
        await handlePlanUpdate(...args);
        return;
      }

      await refreshCurrentPlan();
    },
    [handlePlanUpdate, refreshCurrentPlan],
  );

  const handleCreateHabit = useCallback(
    async (...args) => {
      const maybeCreateOptions = args.length > 12 ? args[12] || null : null;
      const createArgs = args.slice(0, 12);
      const optionImages = maybeCreateOptions && "images" in maybeCreateOptions
        ? maybeCreateOptions.images
        : createDraft?.images;
      await handleCreateHabitSubmit(...createArgs, {
        ...maybeCreateOptions,
        sourceThoughtId: maybeCreateOptions?.sourceThoughtId || createDraft?.sourceThoughtId || null,
        images: normalizeDraftImages(optionImages),
      });
      await loadPlans();
    },
    [createDraft?.images, createDraft?.sourceThoughtId, handleCreateHabitSubmit, loadPlans],
  );

  const handleCreatePlanFromDraft = useCallback(
    async ({
      type,
      title,
      content,
      startDate,
      endDate,
      colorType,
      sourceThoughtId,
      images: draftImages,
    }) => {
      const sourceThoughtIdText = sourceThoughtId ? String(sourceThoughtId) : null;
      const created = await insertPlan(
        type,
        title,
        content || "",
        startDate,
        endDate || null,
        null,
        0,
        colorType || "pure",
        null,
        null,
        null,
        null,
        null,
        sourceThoughtIdText,
        serializeDraftImages(draftImages),
      );

      if (!created) {
        throw new Error("insertPlan returned null");
      }

      if (sourceThoughtIdText) {
        await createPlantLink(sourceThoughtIdText, "thought", String(created.id), type);
      }
      if (content) {
        await syncMentionLinks(created.id, type, content || "");
      }

      await loadPlans();
    },
    [loadPlans],
  );

  const parentPlan = useMemo(
    () =>
      params.parentPlan ||
      plans.find((plan) => plan.id === params.parentPlanId) ||
      null,
    [params.parentPlan, params.parentPlanId, plans],
  );

  let detail = null;
  if (detailType === "goal") {
    detail = (
      <VisionDetailModal
        visible
        nativeStack
        onClose={closeDetail}
        plan={currentPlan}
        onUpdate={handlePlanUpdateOrRefresh}
        onProjectPress={(project) => openPlanDetail(project, "project")}
        onDelete={handleDeletePlan}
      />
    );
  } else if (detailType === "project") {
    detail = (
      <ProjectDetailModal
        visible
        nativeStack
        onClose={closeDetail}
        project={currentPlan}
        onUpdate={refreshCurrentPlan}
        onOpenHabit={(habit) => openPlanDetail(habit, "habit")}
        onAddHabit={(projectId) => openHabitCreator(projectId)}
      />
    );
  } else if (detailType === "habit") {
    detail = (
      <ActionDetailModal
        visible
        nativeStack
        onClose={closeDetail}
        habit={currentPlan}
        linkedItems={linkedItems}
        habitLogs={currentPlan?.id ? habitLogs[currentPlan.id] : null}
        onCheckIn={performCheckIn}
        onUpdate={handleActionUpdate}
        onUpdateParent={(parent) => {
          setCurrentPlan((previous) =>
            previous ? { ...previous, parent_id: parent?.id || null } : previous,
          );
          void loadPlans();
        }}
        onUpdateItems={handleUpdateItems}
        onDelete={handleDeletePlan}
      />
    );
  } else if (detailType === "habit-create") {
    detail = (
      <ActionDetailModal
        visible
        nativeStack
        isCreateMode
        onClose={closeDetail}
        parentPlan={parentPlan}
        initialTime={params.initialTime || null}
        initialDate={params.initialDate || params.selectedDate || null}
        initialTitle={createDraft?.title || null}
        initialContent={createDraft?.content || null}
        initialImages={createDraft?.images || null}
        onCreate={handleCreateHabit}
        onUpdate={loadPlans}
      />
    );
  } else if (detailType === "project-create" || detailType === "goal-create") {
    const createType = detailType === "goal-create" ? "goal" : "project";
    detail = (
      <PlanDraftCreateModal
        visible
        nativeStack
        createType={createType}
        draft={createDraft}
        onClose={closeDetail}
        onCreate={handleCreatePlanFromDraft}
      />
    );
  } else {
    detail = (
      <PlanDetailModal
        visible
        nativeStack
        onClose={closeDetail}
        plan={currentPlan}
        onUpdate={handlePlanUpdateOrRefresh}
        onDelete={handleDeletePlan}
        onAddHabit={() => openHabitCreator(currentPlan)}
        onHabitPress={(habit) => openPlanDetail(habit, "habit")}
        onCheckInHabit={performCheckIn}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: ac.pageBg }}>
      <StatusBar barStyle={ac.bar} />
      {detail}
    </View>
  );
}
