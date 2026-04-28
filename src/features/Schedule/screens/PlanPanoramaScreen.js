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

const PlanPanoramaScreen = ({ navigation }) => {
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getStyles(ac), [ac]);
  const insets = useSafeAreaInsets();
  const todayStr = useMemo(() => getTodayDate(), []);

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

  const { goalGroups, getActiveActions } = usePlanPanoramaData({ plans });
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

  const handleOpenHabitCreator = useCallback((projectId) => {
    setParentPlanId(projectId || null);
    setIsHabitCreateModalVisible(true);
  }, []);

  const panoramaSummary = useMemo(() => {
    const totals = goalGroups.reduce(
      (acc, group) => {
        acc.goals += 1;
        acc.stages += group.stages.length;

        group.stages.forEach((stage) => {
          acc.projects += stage.projects.length;
          stage.projects.forEach((project) => {
            acc.actions += getActiveActions(project.id).length;
          });
        });

        group.looseChildren.forEach((child) => {
          if (child.type === "project") {
            acc.projects += 1;
            acc.actions += getActiveActions(child.item.id).length;
            return;
          }

          if (child.type === "action") {
            acc.actions += 1;
          }
        });

        return acc;
      },
      { goals: 0, stages: 0, projects: 0, actions: 0 },
    );

    return [
      totals.goals > 0 ? `${totals.goals} 个目标` : null,
      totals.stages > 0 ? `${totals.stages} 个阶段` : null,
      totals.projects > 0 ? `${totals.projects} 个项目` : null,
      totals.actions > 0 ? `${totals.actions} 个行动` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }, [goalGroups, getActiveActions]);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <PlanPanoramaHeader
        styles={styles}
        ac={ac}
        topInset={insets.top}
        onBack={() => navigation.goBack()}
        handleOpenPlanningBoard={handleOpenPlanningBoard}
        handleAddGoal={handleAddGoal}
        summary={panoramaSummary}
      />

      <PlanPanoramaListView
        styles={styles}
        ac={ac}
        goalGroups={goalGroups}
        onOpenPlanDetail={onOpenPlanDetail}
        getActiveActions={getActiveActions}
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
          setTimeout(() => setSelectedProject(project), 100);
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
              setSelectedProject((prev) => ({
                ...prev,
                title: updatedItem.title,
                content: updatedItem.content,
                start_date: updatedItem.date,
                images: updatedItem.images,
              }));
              return project.id;
            },
          });
        }}
        onOpenHabit={(habit) => {
          setSelectedProject(null);
          setTimeout(() => {
            setSelectedPlan(habit);
            getHabitLinkedItems(habit.id).then((items) => setSelectedPlanItems(items));
            setIsHabitDetailVisible(true);
          }, 100);
        }}
        onAddHabit={(projectId) => {
          setSelectedProject(null);
          setTimeout(() => {
            handleOpenHabitCreator(projectId);
          }, 100);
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
