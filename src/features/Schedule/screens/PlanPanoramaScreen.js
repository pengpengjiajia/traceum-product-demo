/**
 * PlanPanoramaScreen — 规划全景
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScheduleData } from "../hooks/useScheduleData";
import usePlanPanoramaData from "../hooks/usePlanPanoramaData";
import VisionDetailModal from "../components/VisionDetailModal";
import ProjectDetailModal from "../components/ProjectDetailModal";
import ActionDetailModal from "../components/ActionDetailModal";
import PlanPanoramaHeader from "../components/panorama/PlanPanoramaHeader";
import PlanPanoramaListView from "../components/panorama/PlanPanoramaListView";
import {
  linkHabitToItem,
  getHabitLinkedItems,
  updatePlanDetails,
  updatePlanStartDate,
  syncMentionLinks,
  insertPlan,
  getOrCreatePlanningBoard,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { usePlanActions } from "@shared/hooks/usePlanActions";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import { getStyles } from "./PlanPanoramaScreen.styles";
import { enableLayoutAnimationExperimental } from "@shared/platform/layoutAnimation";

enableLayoutAnimationExperimental();

const PANORAMA_SCOPE_CURRENT = "current";
const PANORAMA_SCOPE_ALL = "all";

const PlanPanoramaScreen = ({ navigation }) => {
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);
  const insets = useSafeAreaInsets();
  const todayStr = useMemo(() => getTodayDate(), []);
  const [panoramaScope, setPanoramaScope] = useState(PANORAMA_SCOPE_CURRENT);

  const scheduleData = useScheduleData(() => {});
  const { plans, habitLogs, loadPlans, loadHabitLogs } = scheduleData;

  const isCheckedToday = useCallback(
    (id) => habitLogs[id]?.has(todayStr) || false,
    [habitLogs, todayStr],
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadPlans();
      loadHabitLogs();
    });
    return unsubscribe;
  }, [navigation, loadPlans, loadHabitLogs]);

  const { goalGroups, hasAnyPlans } = usePlanPanoramaData({
    plans,
    scope: panoramaScope,
    dateStr: todayStr,
  });
  const noopSetUpgradeSourceHabit = useCallback(() => {}, []);
  const { handleCreateHabitSubmit } = usePlanActions({
    loadPlans,
    upgradeSourceHabit: null,
    setUpgradeSourceHabit: noopSetUpgradeSourceHabit,
  });

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const handleAddGoal = useCallback(() => {
    prompt(
      "新增长期目标",
      "输入目标名称：",
      [
        { text: "取消", style: "cancel" },
        {
          text: "创建",
          onPress: async (name) => {
            const title = name?.trim();
            if (title) {
              const created = await insertPlan("goal", title, null, null, null);
              if (created) {
                await loadPlans();
              }
            }
          },
        },
      ],
      "plain-text",
      "",
    );
  }, [loadPlans]);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
  const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);
  const [isHabitCreateModalVisible, setIsHabitCreateModalVisible] = useState(false);
  const [parentPlanId, setParentPlanId] = useState(null);
  const [selectedPlanItems, setSelectedPlanItems] = useState([]);

  const onOpenPlanDetail = useCallback((plan, type) => {
    setSelectedPlan(plan);
    if (type === "goal") {
      setIsVisionDetailVisible(true);
    } else if (type === "project") {
      setSelectedProject(plan);
    } else if (type === "habit") {
      getHabitLinkedItems(plan.id).then((items) => setSelectedPlanItems(items));
      setIsHabitDetailVisible(true);
    }
  }, []);

  const handleOpenPlanningBoard = useCallback(async () => {
    const board = await getOrCreatePlanningBoard();
    if (board?.id) {
      navigation.navigate("Whiteboard", { board, boardType: "panorama" });
    }
  }, [navigation]);

  const handleTogglePanoramaScope = useCallback(() => {
    setPanoramaScope((currentScope) =>
      currentScope === PANORAMA_SCOPE_CURRENT
        ? PANORAMA_SCOPE_ALL
        : PANORAMA_SCOPE_CURRENT,
    );
  }, []);

  const handleOpenHabitCreator = useCallback((projectId) => {
    setParentPlanId(projectId || null);
    setIsHabitCreateModalVisible(true);
  }, []);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <PlanPanoramaHeader
        styles={styles}
        ac={ac}
        topInset={insets.top}
        onBack={() => navigation.goBack()}
        scope={panoramaScope}
        onToggleScope={handleTogglePanoramaScope}
        handleOpenPlanningBoard={handleOpenPlanningBoard}
        handleAddGoal={handleAddGoal}
      />

      <PlanPanoramaListView
        styles={styles}
        ac={ac}
        scope={panoramaScope}
        goalGroups={goalGroups}
        hasAnyPlans={hasAnyPlans}
        onOpenPlanDetail={onOpenPlanDetail}
        isCheckedToday={isCheckedToday}
      />

      <VisionDetailModal
        visible={isVisionDetailVisible}
        onClose={() => {
          setIsVisionDetailVisible(false);
          setSelectedPlan(null);
          loadPlans();
        }}
        plan={selectedPlan}
        onProjectPress={(project) => {
          setIsVisionDetailVisible(false);
          setSelectedPlan(null);
          setSelectedProject(project);
        }}
        onDelete={scheduleData.handleDeletePlan}
      />

      <ProjectDetailModal
        visible={!!selectedProject}
        onClose={() => {
          setSelectedProject(null);
          loadPlans();
        }}
        project={selectedProject}
        onUpdate={loadPlans}
        onEditProject={(project) => {
          const bioItem = {
            id: project.id,
            title: project.title,
            content: project.content,
            date: project.start_date || getTodayDate(),
            images: project.images
              ? typeof project.images === "string"
                ? JSON.parse(project.images)
                : project.images
              : [],
            type: "project",
          };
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
              loadPlans();
              return project.id;
            },
          });
        }}
        onOpenHabit={(habit) => {
          setSelectedProject(null);
          setSelectedPlan(habit);
          getHabitLinkedItems(habit.id).then((items) => setSelectedPlanItems(items));
          setIsHabitDetailVisible(true);
        }}
        onAddHabit={(projectId) => {
          setSelectedProject(null);
          handleOpenHabitCreator(projectId);
        }}
      />

      <ActionDetailModal
        visible={isHabitCreateModalVisible}
        onClose={() => {
          setIsHabitCreateModalVisible(false);
          setParentPlanId(null);
          loadPlans();
        }}
        isCreateMode={true}
        parentPlan={plans.find((plan) => plan.id === parentPlanId)}
        onCreate={handleCreateHabitSubmit}
        onUpdate={loadPlans}
      />

      <ActionDetailModal
        visible={isHabitDetailVisible}
        onClose={() => {
          setIsHabitDetailVisible(false);
          setSelectedPlan(null);
          loadPlans();
        }}
        habit={selectedPlan}
        linkedItems={selectedPlanItems}
        onCheckIn={async (planId, date, value, unit) => {
          await scheduleData.performCheckIn?.(planId, date, value, unit, selectedPlan);
          scheduleData.loadHabitLogs();
        }}
        onUpdateItems={async (newItems) => {
          setSelectedPlanItems(newItems);
          if (selectedPlan) {
            const currentIds = selectedPlanItems.map((item) => item.id);
            for (const item of newItems) {
              if (!currentIds.includes(item.id)) {
                await linkHabitToItem(selectedPlan.id, item.id);
              }
            }
            const refreshed = await getHabitLinkedItems(selectedPlan.id);
            setSelectedPlanItems(refreshed);
          }
        }}
        onUpdate={() => {
          loadPlans();
          if (selectedPlan) {
            getHabitLinkedItems(selectedPlan.id).then((items) =>
              setSelectedPlanItems(items),
            );
          }
        }}
        onDelete={scheduleData.handleDeletePlan}
      />
    </View>
  );
};

export default PlanPanoramaScreen;
