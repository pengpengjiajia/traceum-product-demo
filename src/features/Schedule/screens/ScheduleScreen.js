import React, { useState, useEffect, useCallback, useRef } from "react";
import { View, StyleSheet, StatusBar, Alert, InteractionManager } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useThoughtInput from "@shared/hooks/useThoughtInput";
import { usePlanNavigation } from "@shared/hooks/usePlanNavigation";
import {
  getDiaries,
  getAllNodes,
  insertPlan,
  checkInHabit,
  addItemLog,
  addProject,
  getPlanById,
  getHabitLinkedItems,
  getGraphData,
  updatePlanSchedule,
  expireUncategorizedItemsToRecycleBin,
} from "@shared/database";
import ScheduleModals from "../components/ScheduleModals";

import { useTheme } from "@shared/context/ThemeContext";
import { LinearGradient } from "expo-linear-gradient";
// New Module Imports
import { useScheduleData } from "../hooks/useScheduleData";
import ScheduleView from "../components/ScheduleView";

import { usePlanActions } from "@shared/hooks/usePlanActions";
import usePlanCreator from "../hooks/usePlanCreator";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { prompt } from "@shared/services/platformDialogs";
import { getTodayDate } from "@shared/utils/date";
import { useLanguage } from "@shared/i18n";

const isLocalDateString = (value) =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

const normalizeCreateActionOptions = (input) => {
  if (input && typeof input === "object") {
    return {
      initialTime: input.initialTime || input.startTime || "09:00",
      selectedDate: isLocalDateString(input.selectedDate) ? input.selectedDate : null,
    };
  }

  return {
    initialTime: input || "09:00",
    selectedDate: null,
  };
};

export default function ScheduleScreen({ navigation, route }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const ac = useAdaptiveColors("schedule");
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const [searchVisible, setSearchVisible] = useState(false);
  const pendingTimersRef = useRef([]); // P0: 收集所有 setTimeout id，unmount 时统一清理
  useEffect(() => () => pendingTimersRef.current.forEach(clearTimeout), []);
  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]); // Stores 'nodes'

  // The effective view mode passed to ScheduleView (always dasein now)
  const effectiveViewMode = "dasein";

  // --- Shared thought input hook (replaces ~350 lines of duplicated state + handlers) ---
  const thoughtInput = useThoughtInput({
    navigation,
    loadThoughts,
    loadDiaries,
  });
  const {
    setInputText,
    setDiaryTitle,
    setSelectedImages,
    setEditingDiaryId,
    isAddModalVisible,
    setIsAddModalVisible,
    startEditing,
  } = thoughtInput;

  // --- Plan Creator Hook (封装创建行动/习惯的全部状态) ---
  const planCreator = usePlanCreator({ loadPlans, pendingTimersRef });
  const {
    isHabitCreateModalVisible,
    setIsHabitCreateModalVisible,
    createInitialTime,
    setCreateInitialTime,
    parentPlanId,
    setParentPlanId,
    upgradeSourceHabit,
    setUpgradeSourceHabit,
  } = planCreator;

  // 关闭所有详情弹窗的辅助函数
  const closeAllDetailModals = useCallback(() => {
    setIsVisionDetailVisible(false);
    setIsPlanDetailVisible(false);
    setSelectedProject(null);
    setIsHabitDetailVisible(false);
  }, []);

  const handleOpenHabitCreator = useCallback(
    (parentId = null) => {
      closeAllDetailModals();
      const parentPlan = typeof parentId === "object" ? parentId : null;
      navigation.navigate("SchedulePlanDetail", {
        detailType: "habit-create",
        parentPlanId: parentPlan?.id || parentId || null,
        parentPlan,
      });
    },
    [closeAllDetailModals, navigation],
  );

  const handleCreateAction = useCallback(
    (input) => {
      const createOptions = normalizeCreateActionOptions(input);
      closeAllDetailModals();
      navigation.navigate("SchedulePlanDetail", {
        detailType: "habit-create",
        parentPlanId: null,
        parentPlan: null,
        initialTime: createOptions.initialTime,
        initialDate: createOptions.selectedDate,
      });
    },
    [closeAllDetailModals, navigation],
  );

  // Graph View State
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  // Plan & Project State
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isPlanDetailVisible, setIsPlanDetailVisible] = useState(false);

  const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
  // Habit Detail State
  const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);
  const [selectedPlanItems, setSelectedPlanItems] = useState([]);

  // Schedule Data Hook
  // 当打卡需要量化输入时，进入原生 Stack 详情页让用户填写
  const scheduleData = useScheduleData((plan) => {
    navigation.navigate("SchedulePlanDetail", {
      detailType: "habit",
      plan,
    });
  });
  const { plans, loadPlans, loadHabitLogs } = scheduleData;

  const loadDiaries = useCallback(async () => {
    const data = await getDiaries();
    setDiaries(data);
  }, []);

  const lastFocusLoadRef = useRef(0);
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      const now = Date.now();
      if (now - lastFocusLoadRef.current < 3000) return; // 3s 节流
      lastFocusLoadRef.current = now;
      loadDiaries();
      loadThoughts();
      loadPlans();
      loadHabitLogs();
    });
    return unsubscribe;
  }, [navigation, loadDiaries, loadThoughts, loadPlans, loadHabitLogs]);

  // 当行动详情模态框打开时，加载该行动关联的实体
  useEffect(() => {
    if (isHabitDetailVisible && selectedPlan) {
      const loadLinkedItems = async () => {
        try {
          // 使用 getHabitLinkedItems 从 habit_items 表加载，包含 link_unit
          const items = await getHabitLinkedItems(selectedPlan.id);
          setSelectedPlanItems(items);
        } catch (error) {
          console.error("加载关联实体失败:", error);
          setSelectedPlanItems([]);
        }
      };
      loadLinkedItems();
    } else {
      // 模态框关闭时清空
      setSelectedPlanItems([]);
    }
  }, [isHabitDetailVisible, selectedPlan]);

  // --- Nodes (Thoughts) Logic ---
  const loadThoughts = useCallback(async () => {
    try {
      // Now fetching 'nodes' (Concepts)
      const data = await getAllNodes();
      setThoughts(data);
    } catch (e) {
      console.error("加载想法节点失败:", e);
      setThoughts([]);
    }

    // 图谱数据延迟加载：等页面动画完成后再计算，避免阻塞 UI
    InteractionManager.runAfterInteractions(async () => {
      try {
        const days = await AsyncStorage.getItem("uncategorized_sediment_days");
        const sedimentDays = days ? parseInt(days, 10) || 0 : 0;
        if (sedimentDays > 0) {
          await expireUncategorizedItemsToRecycleBin(sedimentDays);
        }
        const gData = await getGraphData();
        setGraphData(gData);
      } catch (e) {
        console.error("加载图谱失败:", e);
        setGraphData({ nodes: [], links: [] });
      }
    });
  }, []);

  // handleOpenHabitCreator, handleCreateAction, handleUpgradeHabit → usePlanCreator hook

  // 使用共享 hook 的 handleCreateHabitSubmit（消除重复代码）
  const { handleCreateHabitSubmit } = usePlanActions({
    loadPlans,
    upgradeSourceHabit,
    setUpgradeSourceHabit,
    t,
  });

  const handleEventTimeUpdate = async (action, newStart, newEnd) => {
    const isRepeatingAction = ["daily", "weekly", "interval"].includes(action?.frequency_type);
    if (isRepeatingAction) {
      Alert.alert(
        t("planning.detail.repeatActionTimeTitle", "修改周期性行动时间"),
        t(
          "planning.detail.repeatActionTimeMessage",
          "这是一个周期性行动，是否将新的时间应用到所有日期的此行动？",
        ),
        [
          { text: t("planning.detail.cancelTimeChange", "取消修改"), style: "cancel" },
          {
            text: t("planning.detail.editTodayOnly", "仅修改今日"),
            onPress: () => {
              Alert.alert(
                t("common.notice", "提示"),
                t(
                  "planning.detail.singleDateEditUnsupported",
                  "当前版本暂不支持单独修改某一天的时间，修改将应用到所有关联行动。",
                ),
                [
                  {
                    text: t("planning.detail.gotIt", "我知道了"),
                    onPress: async () => {
                      await updatePlanSchedule(action.id, {
                        start_time: newStart,
                        end_time: newEnd,
                      });
                      loadPlans();
                    },
                  },
                ],
              );
            },
          },
          {
            text: t("planning.detail.applyToAll", "应用到全部"),
            onPress: async () => {
              await updatePlanSchedule(action.id, {
                start_time: newStart,
                end_time: newEnd,
              });
              loadPlans();
            },
          },
        ],
      );
    } else {
      // 单次行动
      await updatePlanSchedule(action.id, {
        start_time: newStart,
        end_time: newEnd,
      });
      loadPlans();
    }
  };

  const handleAddStandaloneProject = () => {
    // Delay to let any previous Alert dismiss first (iOS drops back-to-back alerts)
    setTimeout(() => {
      prompt(
        t("planning.create.addProjectTitle", "新建项目"),
        t("planning.detail.enterProjectName", "输入项目名称"),
        async (text) => {
          if (text && text.trim()) {
            const projectId = await addProject(null, text.trim(), null); // No Goal, No Stage
            await loadPlans(); // Reload all plans
            const createdProject = await getPlanById(projectId);
            navigation.navigate("SchedulePlanDetail", {
              detailType: "project",
              plan: createdProject || { id: projectId, title: text.trim(), type: "project" },
            });
          }
        },
      );
    }, 500);
  };

  // 执行实际的打卡操作（被 ActionDetailModal 回调使用）
  const performCheckIn = async (planId, date, value, unit, plan) => {
    await checkInHabit(planId, date, value, unit);

    // --- 实体关联：记录使用日志 ---
    const linkedItems = await getHabitLinkedItems(planId);
    if (linkedItems.length > 0) {
      const title = plan ? plan.title : t("planning.detail.unknownTask", "未知任务");
      const valueStr = value && unit ? ` ${value}${unit}` : "";
      for (const item of linkedItems) {
        await addItemLog(item.id, "use", planId, `${title}${valueStr}`, date);
      }
    }
    loadHabitLogs(); // Refresh
  };

  const handleAddVision = () => {
    // Delay to let any previous Alert dismiss first (iOS drops back-to-back alerts)
    setTimeout(() => {
      prompt(
        t("planning.create.addGoalTitle", "新建长期目标"),
        t("planning.create.addGoalMessage", "输入目标名称："),
        async (text) => {
          if (text && text.trim()) {
            const newPlan = await insertPlan(
              "goal",
              text.trim(),
              "", // content
              getTodayDate(), // startDate today
              null, // endDate
              null, // parentId
              0, // targetValue
              "pure", // colorType default
              null, // unitTemplate
              null, // freqType
              null, // freqValue
            );
            await loadPlans();

            if (newPlan) {
              navigation.navigate("SchedulePlanDetail", {
                detailType: "goal",
                plan: newPlan,
              });
            }
          }
        },
      );
    }, 500);
  };

  const { handleOpenPlanDetail } = usePlanNavigation({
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
  });

  const openPlanParam = route?.params?.openPlan;
  const openTypeParam = route?.params?.openType;

  // ── PlanPanorama 跳转参数处理：从 route.params 自动打开对应详情 ──
  useEffect(() => {
    if (openPlanParam && openTypeParam) {
      navigation.setParams({ openPlan: undefined, openType: undefined });
      const tid = setTimeout(() => {
        handleOpenPlanDetail(openPlanParam, openTypeParam);
      }, 300);
      pendingTimersRef.current.push(tid);
    }
  }, [handleOpenPlanDetail, navigation, openPlanParam, openTypeParam]);

  const scheduleGradientColors = ac.isDark
    ? ["#1C1C1E", "#1C1C1E", "#1C1C1E"]
    : [ac.pageBg, ac.pageBg, ac.pageBg];

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: ac.isDark ? "#1C1C1E" : scheduleGradientColors[0],
      }}
    >
      <LinearGradient
        colors={scheduleGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <StatusBar barStyle={ac.bar} />

      {/* Background scale-down effect (iOS style) */}
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <ScheduleView
          viewMode={effectiveViewMode}
          scheduleData={scheduleData}
          onOpenCreateHabit={handleOpenHabitCreator}
          onOpenPlanDetail={handleOpenPlanDetail}
          onCreateAction={handleCreateAction}
          onEventTimeUpdate={handleEventTimeUpdate}
          navigation={navigation}
          COLORS={COLORS}
          isDarkBg={ac.isDark}
          graphData={graphData}
          onSearch={() => setSearchVisible(true)}
          onAdd={(opts) => {
            // 支持从指针胶囊传入时间（记录行动/安排行动），否则默认当前整点
            const startTime =
              opts?.startTime ||
              `${new Date().getHours().toString().padStart(2, "0")}:00`;
            handleCreateAction({
              startTime,
              selectedDate: opts?.selectedDate,
            });
          }}
        />
      </View>

      <ScheduleModals
        isHabitDetailVisible={isHabitDetailVisible}
        setIsHabitDetailVisible={setIsHabitDetailVisible}
        selectedPlan={selectedPlan}
        setSelectedPlan={setSelectedPlan}
        selectedPlanItems={selectedPlanItems}
        setSelectedPlanItems={setSelectedPlanItems}
        performCheckIn={performCheckIn}
        scheduleData={scheduleData}
        isHabitCreateModalVisible={isHabitCreateModalVisible}
        setIsHabitCreateModalVisible={setIsHabitCreateModalVisible}
        parentPlanId={parentPlanId}
        setParentPlanId={setParentPlanId}
        createInitialTime={createInitialTime}
        setCreateInitialTime={setCreateInitialTime}
        plans={plans}
        handleCreateHabitSubmit={handleCreateHabitSubmit}
        isVisionDetailVisible={isVisionDetailVisible}
        setIsVisionDetailVisible={setIsVisionDetailVisible}
        loadPlans={loadPlans}
        isPlanDetailVisible={isPlanDetailVisible}
        setIsPlanDetailVisible={setIsPlanDetailVisible}
        selectedProject={selectedProject}
        setSelectedProject={setSelectedProject}
        handleOpenHabitCreator={handleOpenHabitCreator}
        handleOpenPlanDetail={handleOpenPlanDetail}
        navigation={navigation}
        searchVisible={searchVisible}
        setSearchVisible={setSearchVisible}
      />
    </View>
  );
}
