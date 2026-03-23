import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Alert,
  Dimensions,
  Animated,
  InteractionManager,
} from "react-native";
import { Image } from 'expo-image';
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  State,
} from "react-native-gesture-handler";
import useThoughtInput from '@shared/hooks/useThoughtInput';
import { usePlanNavigation } from '@shared/hooks/usePlanNavigation';
import {
  getDiaries,
  getAllNodes,
  insertPlan,
  checkInHabit,
  addItemLog,
  getEntityLinks,
  addProject,
  getHabitLinkedItems,
  getGraphData,
  updatePlanSchedule,
} from "@shared/database";
import ActionDetailModal from "../components/ActionDetailModal";
import ActionCalendarOverlay from "../components/ActionCalendarOverlay";
import ScheduleModals from "../components/ScheduleModals";

import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
// New Module Imports
import { useScheduleData } from "../hooks/useScheduleData";
import ScheduleView from "../components/ScheduleView";

import { usePlanActions } from "@shared/hooks/usePlanActions";
import usePlanCreator from "../hooks/usePlanCreator";
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

export default function ScheduleScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { wallpaper, scheduleWallpaperUri, glassIntensity } = useWallpaper();
  const COLORS = theme.colors;
  const ac = useAdaptiveColors('schedule');
  const insets = useSafeAreaInsets();

  const [mainView, setMainView] = useState("dasein"); // kept for compatibility
  const [actionSubView, setActionSubView] = useState("calendar"); // 'calendar' | 'week' | 'month'
  const [searchVisible, setSearchVisible] = useState(false);
  const [showActionOverlay, setShowActionOverlay] = useState(false);
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const pagerRef = useRef(null);
  const pendingTimersRef = useRef([]);  // P0: 收集所有 setTimeout id，unmount 时统一清理
  useEffect(() => () => pendingTimersRef.current.forEach(clearTimeout), []);
  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]); // Stores 'nodes'

  // Action overlay animation
  const openActionOverlay = useCallback(() => {
    overlayAnim.setValue(0);
    setShowActionOverlay(true);
    Animated.spring(overlayAnim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 16,
      stiffness: 120,
      mass: 0.8,
    }).start();
  }, []);

  const closeActionOverlay = useCallback(() => {
    Animated.spring(overlayAnim, {
      toValue: 0,
      useNativeDriver: true,
      damping: 22,
      stiffness: 100,
      mass: 0.8,
    }).start(() => setShowActionOverlay(false));
  }, []);

  // The effective view mode passed to ScheduleView (always dasein now)
  const effectiveViewMode = 'dasein';

  // --- Shared thought input hook (replaces ~350 lines of duplicated state + handlers) ---
  const thoughtInput = useThoughtInput({
    navigation,
    loadThoughts,
    loadDiaries,
  });
  const {
    inputText, setInputText,
    diaryTitle, setDiaryTitle,
    selectedImages, setSelectedImages,
    editingDiaryId, setEditingDiaryId,
    isAddModalVisible, setIsAddModalVisible,
    handleSaveFromDetail,
    startEditing,
  } = thoughtInput;


  // --- Plan Creator Hook (封装创建行动/习惯的全部状态) ---
  const planCreator = usePlanCreator({ loadPlans, pendingTimersRef });
  const {
    isHabitCreateModalVisible, setIsHabitCreateModalVisible,
    createInitialTime, setCreateInitialTime,
    parentPlanId, setParentPlanId,
    upgradeSourceHabit, setUpgradeSourceHabit,
  } = planCreator;

  // 关闭所有详情弹窗的辅助函数
  const closeAllDetailModals = useCallback(() => {
    setIsVisionDetailVisible(false);
    setIsPlanDetailVisible(false);
    setSelectedProject(null);
    setIsHabitDetailVisible(false);
  }, []);

  const handleOpenHabitCreator = useCallback((parentId = null) => {
    planCreator.handleOpenHabitCreator(parentId, closeAllDetailModals);
  }, [planCreator, closeAllDetailModals]);

  const handleCreateAction = useCallback((time) => {
    planCreator.handleCreateAction(time, closeAllDetailModals);
  }, [planCreator, closeAllDetailModals]);

  const handleUpgradeHabit = useCallback((oldHabit) => {
    planCreator.handleUpgradeHabit(oldHabit, () => setSelectedProject(null));
  }, [planCreator]);

  // Timeline Scroll Control
  const [isTimelineScrollEnabled, setIsTimelineScrollEnabled] = useState(true);
  const timelineScrollViewRef = useRef(null);
  const scrollOffsetRef = useRef(0);
  const baseScaleRef = useRef(50); // 初始 dayWidth
  const baseFocalXRef = useRef(0);
  const baseScrollXRef = useRef(0); // Scroll position at start of pinch
  const targetScrollXRef = useRef(null); // Pending scroll target
  const isPinchingRef = useRef(false); // 是否正在缩放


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
  // Timeline Zoom State
  const [dayWidth, setDayWidth] = useState(50); // pixels per day, adjustable for zoom

  // Schedule Data Hook
  // 当打卡需要量化输入时，打开详情弹窗让用户填写
  const scheduleData = useScheduleData((plan) => {
    setSelectedPlan(plan);
    setIsHabitDetailVisible(true);
  });
  const {
    plans,
    loadPlans,
    loadHabitLogs,
  } = scheduleData;

  // Sync Zoom Scroll - 每次 dayWidth 变化时执行
  useEffect(() => {
    if (targetScrollXRef.current !== null && timelineScrollViewRef.current) {
      timelineScrollViewRef.current.scrollTo({
        x: targetScrollXRef.current,
        animated: false,
      });
      // 缩放过程中不清除 targetScrollXRef，让最终位置生效
      if (!isPinchingRef.current) {
        targetScrollXRef.current = null;
      }
    }
  }, [dayWidth]);

  // 初始化时滚动到"今天"居中位置
  const hasScrolledToTodayRef = useRef(false);
  useEffect(() => {
    // 只在首次渲染后执行一次
    if (!hasScrolledToTodayRef.current && timelineScrollViewRef.current) {
      // 今天在时间轴中的索引是 60（时间轴 = 60 天前 + 今天 + 29 天后）
      // 居中需要减去屏幕宽度的一半
      const screenWidth = Dimensions.get("window").width;
      const todayOffset = 60 * dayWidth - screenWidth / 2 + dayWidth / 2;
      const tid = setTimeout(() => {
        if (timelineScrollViewRef.current) {
          timelineScrollViewRef.current.scrollTo({
            x: Math.max(0, todayOffset),
            animated: false,
          });
          scrollOffsetRef.current = Math.max(0, todayOffset);
          hasScrolledToTodayRef.current = true;
        }
      }, 100); // 等待布局完成
      pendingTimersRef.current.push(tid);
    }
  }, [dayWidth]);

  // Pinch Gesture Handlers
  const onPinchHandlerStateChange = useCallback(
    (event) => {
      if (event.nativeEvent.state === State.BEGAN) {
        setIsTimelineScrollEnabled(false);
        isPinchingRef.current = true;
        baseScaleRef.current = dayWidth;
        baseFocalXRef.current = event.nativeEvent.focalX;
        baseScrollXRef.current = scrollOffsetRef.current;
      } else if (event.nativeEvent.oldState === State.ACTIVE) {
        isPinchingRef.current = false;
        setIsTimelineScrollEnabled(true);
      }
    },
    [dayWidth],
  );

  const onPinchGestureEvent = useCallback((event) => {
    if (event.nativeEvent.state === State.ACTIVE && isPinchingRef.current) {
      const scale = event.nativeEvent.scale;
      let newWidth = baseScaleRef.current * scale;

      // Clamp width
      if (newWidth < 20) newWidth = 20;
      if (newWidth > 150) newWidth = 150;

      // Calculate scroll correction
      // We want the time point under the focal point to remain stationary
      // (baseScrollX + baseFocalX) / baseWidth = (newScrollX + focalX) / newWidth
      // Simplified: keep focal point relative to content constant-ish
      // Using baseFocalX for stability during pinch
      const timePoint =
        (baseScrollXRef.current + baseFocalXRef.current) / baseScaleRef.current;
      const newScrollX = timePoint * newWidth - baseFocalXRef.current;

      targetScrollXRef.current = Math.max(0, newScrollX);
      setDayWidth(newWidth);
    }
  }, []);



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
  }, [
    navigation,
    loadDiaries,
    loadThoughts,
    loadPlans,
    loadHabitLogs,
  ]);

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
    // Now fetching 'nodes' (Concepts)
    const data = await getAllNodes();
    setThoughts(data);

    // 图谱数据延迟加载：等页面动画完成后再计算，避免阻塞 UI
    InteractionManager.runAfterInteractions(async () => {
      const gData = await getGraphData();
      setGraphData(gData);
    });
  }, []);

  // handleOpenHabitCreator, handleCreateAction, handleUpgradeHabit → usePlanCreator hook

  // 使用共享 hook 的 handleCreateHabitSubmit（消除重复代码）
  const { handleCreateHabitSubmit } = usePlanActions({
    goalMilestones: {},
    loadPlans,
    loadGoalMilestones: () => { },
    upgradeSourceHabit,
    setUpgradeSourceHabit,
  });

  const handleEventTimeUpdate = async (action, newStart, newEnd) => {

    if (action.frequency_type && action.frequency_type !== "once") {
      Alert.alert(
        "修改周期性行动时间",
        "这是一个周期性行动，是否将新的时间应用到所有日期的此行动？",
        [
          { text: "取消修改", style: "cancel" },
          {
            text: "仅修改今日",
            onPress: () => {
              Alert.alert(
                "提示",
                "当前版本暂不支持单独修改某一天的时间，修改将应用到所有关联行动。",
                [
                  {
                    text: "我知道了",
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
            text: "应用到全部",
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
      Alert.prompt("新建项目", "输入项目名称", async (text) => {
        if (text && text.trim()) {
          await addProject(null, text.trim(), null); // No Goal, No Stage
          loadPlans(); // Reload all plans
        }
      });
    }, 500);
  };

  // 执行实际的打卡操作（被 ActionDetailModal 回调使用）
  const performCheckIn = async (planId, date, value, unit, plan) => {
    await checkInHabit(planId, date, value, unit);

    // --- 实体关联：记录使用日志 ---
    const linkedItems = await getEntityLinks(planId);
    if (linkedItems.length > 0) {
      const title = plan ? plan.title : "未知任务";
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
      Alert.prompt("新建长期目标", "输入目标名称", async (text) => {
        if (text && text.trim()) {
          const newPlan = await insertPlan(
            "goal",
            text.trim(),
            "", // content
            new Date().toISOString().split("T")[0], // startDate today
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
            setSelectedPlan(newPlan);
            setIsVisionDetailVisible(true);
          }
        }
      });
    }, 500);
  };

  const { handleMentionClick, handleOpenPlanDetail, handleOpenStageDetail } = usePlanNavigation({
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
  });

  // ── PlanPanorama 跳转参数处理：从 route.params 自动打开对应详情 ──
  useEffect(() => {
    if (route?.params?.openPlan && route?.params?.openType) {
      const { openPlan, openType } = route.params;
      navigation.setParams({ openPlan: undefined, openType: undefined });
      const tid = setTimeout(() => {
        handleOpenPlanDetail(openPlan, openType);
      }, 300);
      pendingTimersRef.current.push(tid);
    }
  }, [route?.params?.openPlan, route?.params?.openType]);




  return (
    <View style={{ flex: 1, backgroundColor: ac.isDark ? '#1C1C1E' : (scheduleWallpaperUri ? '#F2F2F7' : wallpaper.colors[0]) }}>
      {/* 壁纸背景 — 有图片壁纸用图片+毛玻璃，否则渐变背景色 */}
      {scheduleWallpaperUri ? (
        <>
          <Image
            source={scheduleWallpaperUri}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
          <BlurView
            intensity={glassIntensity}
            tint={ac.tint}
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : (
        <>
          <LinearGradient
            colors={ac.isDark ? ['#1C1C1E', '#2C2C2E', '#1C1C1E'] : wallpaper.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView
            intensity={glassIntensity}
            tint={ac.tint}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}
      <StatusBar barStyle={ac.bar} />

      {/* Background scale-down effect (iOS style) */}
      <Animated.View style={{
        flex: 1,
        paddingTop: insets.top,
        transform: showActionOverlay ? [{
          scale: overlayAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0.92],
          }),
        }] : [],
        borderRadius: showActionOverlay ? overlayAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, 20],
        }) : 0,
        overflow: 'hidden',
      }}>
        <ScheduleView
          viewMode={effectiveViewMode}
          actionSubView={actionSubView}
          onChangeSubView={setActionSubView}
          scheduleData={scheduleData}
          onOpenCreateHabit={handleOpenHabitCreator}
          onOpenPlanDetail={handleOpenPlanDetail}
          onCreateAction={handleCreateAction}
          onEventTimeUpdate={handleEventTimeUpdate}
          onSwitchToAction={openActionOverlay}
          navigation={navigation}
          COLORS={COLORS}
          isDarkBg={ac.isDark}
          graphData={graphData}
          onSearch={() => setSearchVisible(true)}
          onAdd={() => {
            // 直接新增行动，默认当前整点
            const now = new Date();
            const hour = now.getHours().toString().padStart(2, '0');
            const startTime = `${hour}:00`;
            handleCreateAction(startTime);
          }}
        />
      </Animated.View>

      {/* ====== Action Calendar Overlay ====== */}
      {showActionOverlay && (
        <ActionCalendarOverlay
          overlayAnim={overlayAnim}
          insets={insets}
          actionSubView={actionSubView}
          onChangeSubView={setActionSubView}
          scheduleData={scheduleData}
          onOpenCreateHabit={handleOpenHabitCreator}
          onOpenPlanDetail={handleOpenPlanDetail}
          onCreateAction={handleCreateAction}
          onEventTimeUpdate={handleEventTimeUpdate}
          onClose={closeActionOverlay}
          navigation={navigation}
          COLORS={COLORS}
        />
      )}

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


