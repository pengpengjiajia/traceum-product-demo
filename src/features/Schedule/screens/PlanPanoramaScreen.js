/**
 * PlanPanoramaScreen — 规划全景
 */

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert, Animated, LayoutAnimation, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScheduleData } from "../hooks/useScheduleData";
import usePlanPanoramaData from "../hooks/usePlanPanoramaData";
import PlanPanoramaHeader from "../components/panorama/PlanPanoramaHeader";
import PlanPanoramaListView from "../components/panorama/PlanPanoramaListView";
import GlassIconButton from "@shared/components/ui/GlassAddButton";
import {
  insertPlan,
  addProject,
  getPlanById,
  getOrCreatePlanningBoard,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { prompt, showActionSheetWithOptions } from "@shared/services/platformDialogs";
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
  const scopeTransition = useRef(new Animated.Value(1)).current;
  const scopeTransitioningRef = useRef(false);

  const { plans, habitLogs, loadPlans, loadHabitLogs } = useScheduleData(() => {});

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
  const availableGoals = useMemo(
    () =>
      plans.filter(
        (plan) =>
          plan.type === "goal" &&
          plan.status !== "done" &&
          plan.status !== "farewell",
      ),
    [plans],
  );
  const availableProjects = useMemo(
    () =>
      plans.filter(
        (plan) =>
          plan.type === "project" &&
          plan.status !== "done" &&
          plan.status !== "farewell",
      ),
    [plans],
  );
  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const handlePromptAddGoal = useCallback(() => {
    prompt(
      "新增长期目标",
      "输入目标名称：",
      async (name) => {
        const title = name?.trim();
        if (!title) {
          return;
        }

        const created = await insertPlan(
          "goal",
          title,
          "",
          todayStr,
          null,
          null,
          0,
          "pure",
          null,
          null,
          null,
        );
        await loadPlans();
        if (created) {
          navigation.navigate("SchedulePlanDetail", {
            detailType: "goal",
            plan: created,
          });
        }
      },
      "plain-text",
      "",
    );
  }, [loadPlans, navigation, todayStr]);

  const handlePromptAddProject = useCallback(
    (goalId = null) => {
      const parentGoal = goalId
        ? availableGoals.find((goal) => goal.id === goalId)
        : null;
      prompt(
        "新增项目",
        parentGoal ? `归属：${parentGoal.title}` : "不关联长期目标",
        async (name) => {
          const title = name?.trim();
          if (!title) {
            return;
          }

          const projectId = await addProject(goalId, title, null, "", null, todayStr);
          await loadPlans();
          const createdProject = await getPlanById(projectId);
          if (createdProject) {
            navigation.navigate("SchedulePlanDetail", {
              detailType: "project",
              plan: createdProject,
            });
          }
        },
        "plain-text",
        "",
      );
    },
    [availableGoals, loadPlans, navigation, todayStr],
  );

  const handleSelectProjectGoal = useCallback(() => {
    const goalOptions = availableGoals.map((goal) => goal.title);
    const standaloneIndex = goalOptions.length;
    const cancelIndex = goalOptions.length + 1;

    showActionSheetWithOptions(
      {
        title: "新增项目",
        message: "选择项目所属长期目标",
        options: [...goalOptions, "不关联长期目标", "取消"],
        cancelButtonIndex: cancelIndex,
      },
      (selectedIndex) => {
        if (selectedIndex === cancelIndex) {
          return;
        }

        const goalId =
          selectedIndex === standaloneIndex
            ? null
            : availableGoals[selectedIndex]?.id || null;
        setTimeout(() => handlePromptAddProject(goalId), 260);
      },
    );
  }, [availableGoals, handlePromptAddProject]);

  const onOpenPlanDetail = useCallback(
    (plan, type) => {
      if (!plan) {
        return;
      }

      navigation.navigate("SchedulePlanDetail", {
        detailType: type || plan.type,
        plan,
      });
    },
    [navigation],
  );

  const handleOpenPlanningBoard = useCallback(async () => {
    const board = await getOrCreatePlanningBoard();
    if (board?.id) {
      navigation.navigate("Whiteboard", { board, boardType: "panorama" });
    }
  }, [navigation]);

  const handleTogglePanoramaScope = useCallback(() => {
    if (scopeTransitioningRef.current) {
      return;
    }

    scopeTransitioningRef.current = true;
    Animated.timing(scopeTransition, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) {
        scopeTransitioningRef.current = false;
        return;
      }

      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setPanoramaScope((currentScope) =>
        currentScope === PANORAMA_SCOPE_CURRENT
          ? PANORAMA_SCOPE_ALL
          : PANORAMA_SCOPE_CURRENT,
      );

      Animated.timing(scopeTransition, {
        toValue: 1,
        duration: 140,
        useNativeDriver: true,
      }).start(() => {
        scopeTransitioningRef.current = false;
      });
    });
  }, [scopeTransition]);

  const listTransitionStyle = useMemo(() => ({
    opacity: scopeTransition,
    transform: [
      {
        translateY: scopeTransition.interpolate({
          inputRange: [0, 1],
          outputRange: [6, 0],
        }),
      },
    ],
  }), [scopeTransition]);
  const fabBottom = useMemo(
    () => Math.max(insets.bottom + 16, 24),
    [insets.bottom],
  );

  const handleOpenHabitCreator = useCallback(
    (projectOrId) => {
      const parentProject =
        typeof projectOrId === "object"
          ? projectOrId
          : plans.find((plan) => plan.id === projectOrId) || null;

      navigation.navigate("SchedulePlanDetail", {
        detailType: "habit-create",
        parentPlanId: parentProject?.id || projectOrId || null,
        parentPlan: parentProject,
      });
    },
    [navigation, plans],
  );

  const handleSelectActionProject = useCallback(() => {
    if (availableProjects.length === 0) {
      Alert.alert("先创建项目", "行动需要归属到项目。", [
        { text: "取消", style: "cancel" },
        {
          text: "新增项目",
          onPress: () => setTimeout(handleSelectProjectGoal, 260),
        },
      ]);
      return;
    }

    if (availableProjects.length === 1) {
      handleOpenHabitCreator(availableProjects[0]);
      return;
    }

    const projectOptions = availableProjects.map((project) => {
      const parentGoal = project.parent_id
        ? plans.find((plan) => plan.id === project.parent_id)
        : null;
      return parentGoal ? `${parentGoal.title} / ${project.title}` : project.title;
    });
    const cancelIndex = projectOptions.length;

    showActionSheetWithOptions(
      {
        title: "新增行动",
        message: "选择行动所属项目",
        options: [...projectOptions, "取消"],
        cancelButtonIndex: cancelIndex,
      },
      (selectedIndex) => {
        if (selectedIndex === cancelIndex) {
          return;
        }

        const selectedProject = availableProjects[selectedIndex];
        if (selectedProject) {
          handleOpenHabitCreator(selectedProject);
        }
      },
    );
  }, [
    availableProjects,
    handleOpenHabitCreator,
    handleSelectProjectGoal,
    plans,
  ]);

  const handleOpenCreateMenu = useCallback(() => {
    showActionSheetWithOptions(
      {
        title: "新增规划",
        options: ["长期目标", "项目", "行动", "取消"],
        cancelButtonIndex: 3,
      },
      (selectedIndex) => {
        if (selectedIndex === 0) {
          setTimeout(handlePromptAddGoal, 260);
        } else if (selectedIndex === 1) {
          handleSelectProjectGoal();
        } else if (selectedIndex === 2) {
          handleSelectActionProject();
        }
      },
    );
  }, [handlePromptAddGoal, handleSelectActionProject, handleSelectProjectGoal]);

  return (
    <View style={styles.container}>
      <PlanPanoramaHeader
        styles={styles}
        ac={ac}
        topInset={insets.top}
        onBack={() => navigation.goBack()}
        scope={panoramaScope}
        scopeTransition={scopeTransition}
        onToggleScope={handleTogglePanoramaScope}
        handleOpenPlanningBoard={handleOpenPlanningBoard}
      />

      <Animated.View style={[styles.panoramaListTransition, listTransitionStyle]}>
        <PlanPanoramaListView
          styles={styles}
          ac={ac}
          scope={panoramaScope}
          goalGroups={goalGroups}
          hasAnyPlans={hasAnyPlans}
          onOpenPlanDetail={onOpenPlanDetail}
          isCheckedToday={isCheckedToday}
        />
      </Animated.View>

      <GlassIconButton
        onPress={handleOpenCreateMenu}
        icon="add"
        size={52}
        iconSize={28}
        style={[styles.fabButton, { bottom: fabBottom }]}
      />
    </View>
  );
};

export default PlanPanoramaScreen;
