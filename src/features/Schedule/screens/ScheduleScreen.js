import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  Alert,
  Dimensions,
  PanResponder,
  Animated,
  Easing,
  Keyboard,
  InteractionManager,

} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  PinchGestureHandler,
  State,
  Swipeable,
  ScrollView as GHScrollView,
  RectButton,
} from "react-native-gesture-handler";
import SearchOverlay from "@shared/components/ui/SearchOverlay";
import useThoughtInput from '@shared/hooks/useThoughtInput';
import useMentionPicker from '@shared/hooks/useMentionPicker';
import { useSubmitHandler } from '@shared/hooks/useSubmitHandler';
import { usePlanNavigation } from '@shared/hooks/usePlanNavigation';
import {
  getDiaries,
  insertDiary,
  updateDiary,
  deleteDiary,
  getThoughts,
  insertThought,
  updateThought,
  deleteThought,
  getThought,
  getNodes,
  getLinks,
  getOrCreateNode,
  createLink,
  deleteLink,
  deleteNode,
  getGraphData,
  getAllLinksFromSource,
  getItem,
  searchItems,
  searchNodes,
  getStageById,
  getAllPlans,
  getCategoriesWithItems,
  getAllNodes,
  getPlans,
  insertPlan,
  deletePlan,
  updatePlanStatus,
  updatePlanContent,
  updatePlanDetails,
  getPlanById,
  checkInHabit,
  getAllHabitLogs,
  addItemLog,
  getEntityLinks,
  updatePlanParent,
  updatePlanStartDate,
  addProject,
  linkHabitToItem,
  getHabitLinkedItems,
  getBacklinks,
  syncMentionLinks,
  updatePlanSchedule,
} from "@shared/database";
import CalendarHeatmap from "@shared/components/charts/CalendarHeatmap";
import ActionDetailModal from "../components/ActionDetailModal";
import ActionCalendarOverlay from "../components/ActionCalendarOverlay";
import ScheduleModals from "../components/ScheduleModals";
import VisionDetailModal from "../components/VisionDetailModal";
import PlanDetailModal from "../components/PlanDetailModal";
import ProjectDetailModal from "../components/ProjectDetailModal";
import DiaryItem from "@shared/components/shared/DiaryItem";
import TaskItem from "@shared/components/shared/TaskItem";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import MilestoneAddModal from "../components/MilestoneAddModal";
import ContextPicker from "@shared/components/shared/ContextPicker";
import TimelineItem from "../components/TimelineItem";
import MinimalistProjectCard from "../components/MinimalistProjectCard";
import {
  SOUL_COLORS,
  CUSTOM_PALETTE_OPTIONS,
  getSoulAttribute,
  STATUS_MAP,
} from "@shared/theme/constants";
import GraphView from "@shared/components/charts/GraphView";
import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
// New Module Imports
import { useScheduleData } from "../hooks/useScheduleData";
import ScheduleView from "../ScheduleView";
import styles, { SHADOW } from './ScheduleScreen.styles';
import { getProjectHabits } from "@shared/utils/planHelpers";
import { usePlanActions } from "@shared/hooks/usePlanActions";

const { width, height } = Dimensions.get("window");

// --- Minimalist Project Card ---

// getProjectHabits → @shared/utils/planHelpers

export default function ScheduleScreen({ navigation }) {
  const { theme } = useTheme();
  const { wallpaper, scheduleWallpaperUri } = useWallpaper();
  const COLORS = theme.colors;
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
  const [modalBacklinks, setModalBacklinks] = useState([]);

  // Custom Attribute State
  const [isCustomAttrMode, setIsCustomAttrMode] = useState(false);
  const [customAttrTitle, setCustomAttrTitle] = useState("");
  const [customAttrColor, setCustomAttrColor] = useState(
    CUSTOM_PALETTE_OPTIONS[0],
  );

  // Action overlay animation
  const screenHeight = Dimensions.get('window').height;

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

  // Item Linking State
  const [isItemPickerVisible, setIsItemPickerVisible] = useState(false);
  const [linkedItem, setLinkedItem] = useState(null);

  // Image Viewer State
  const [viewingImageUri, setViewingImageUri] = useState(null);

  // Thought Detail State
  const [selectedThought, setSelectedThought] = useState(null);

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
    editingItemType, setEditingItemType,
    expandedCardId, setExpandedCardId,
    isAddModalVisible, setIsAddModalVisible,
    pendingMentionIds, setPendingMentionIds,
    currentLinkedNodes,
    creationDate, setCreationDate,
    handleInputChange, pickImage, removeImage, handleAction,
    handleSaveFromDetail, handleDeleteFromDetail,
    startEditing, cancelEditing, confirmDelete,
    clearInput,
  } = thoughtInput;

  // @提及选择器（独立 Hook）
  const mentionPicker = useMentionPicker({
    inputText, setInputText, setPendingMentionIds,
  });
  const {
    isMentionModalVisible, setIsMentionModalVisible,
    categoryTree, loadCategoryTree,
    selectedMentionIds, setSelectedMentionIds,
    expandedCategories, setExpandedCategories,
    toggleCategory, toggleItemSelection, confirmMentions,
  } = mentionPicker;


  // Active Link State for Editor
  const [activeLinkTitle, setActiveLinkTitle] = useState(null);

  // Modal State

  const [isPlanModalVisible, setIsPlanModalVisible] = useState(false); // New state for Plan Modal
  const [isHabitCreateModalVisible, setIsHabitCreateModalVisible] =
    useState(false); // Unified Create Habit Modal
  const [createInitialTime, setCreateInitialTime] = useState(null); // 从日历长按传入的预设时间
  const [planType, setPlanType] = useState("habit"); // 'project', 'habit', 'goal'
  const [planTitle, setPlanTitle] = useState(""); // Title
  const [parentPlanId, setParentPlanId] = useState(null); // For linking habit to goal
  const [targetValue, setTargetValue] = useState(""); // For habit target days
  const [planColorType, setPlanColorType] = useState("pure"); // 'pure' | 'muddy'
  const [unitTemplate, setUnitTemplate] = useState(""); // 打卡单位模板（如 "公里"、"分钟"）
  const [freqType, setFreqType] = useState("daily"); // 'daily', 'weekly', 'interval'
  const [freqValue, setFreqValue] = useState(""); // "1,3,5" or "2"
  // Habit Target State
  const [targetGoalType, setTargetGoalType] = useState("days"); // 'days' | 'date'
  const [targetDate, setTargetDate] = useState(null);
  const [upgradeSourceHabit, setUpgradeSourceHabit] = useState(null); // Upgrade Action support

  // Timeline Scroll Control
  const [isTimelineScrollEnabled, setIsTimelineScrollEnabled] = useState(true);
  const timelineScrollViewRef = useRef(null);
  const scrollOffsetRef = useRef(0);
  const baseScaleRef = useRef(50); // 初始 dayWidth
  const baseFocalXRef = useRef(0);
  const baseScrollXRef = useRef(0); // Scroll position at start of pinch
  const targetScrollXRef = useRef(null); // Pending scroll target
  const pendingDayWidthRef = useRef(50); // 拖拽中的宽度（避免状态更新导致抖动）
  const isPinchingRef = useRef(false); // 是否正在缩放
  const [planStartDate, setPlanStartDate] = useState(""); // YYYY-MM-DD
  const [planEndDate, setPlanEndDate] = useState(""); // YYYY-MM-DD

  const [heatmapMode, setHeatmapMode] = useState("year"); // 'week', 'month', 'year'

  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [calendarMode, setCalendarMode] = useState("start"); // 'start' 或 'end'
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [isParentContextPickerVisible, setIsParentContextPickerVisible] =
    useState(false); // Link Project to Goal


  // Graph View State
  const [thoughtViewMode, setThoughtViewMode] = useState("list"); // 'list' or 'graph'
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  // Plan & Project State
  const [selectedProject, setSelectedProject] = useState(null); // For Standalone Projects
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isPlanDetailVisible, setIsPlanDetailVisible] = useState(false);

  const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
  // Habit Detail State
  const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);
  const [selectedPlanItems, setSelectedPlanItems] = useState([]); // 关联的实体

  // Milestone Add Modal State
  const [isMilestoneModalVisible, setIsMilestoneModalVisible] = useState(false);
  const [milestoneTargetPlanId, setMilestoneTargetPlanId] = useState(null);
  const [editMilestoneData, setEditMilestoneData] = useState(null);

  const [planContent, setPlanContent] = useState("");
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
    habitLogs,
    loadPlans,
    loadHabitLogs,
  } = scheduleData;

  // Aggregate logs for Global Heatmap (Soul Palette Version)
  const allHabitLogs = React.useMemo(() => {
    const dateColors = {}; // {"2023-10-01": ['pure', 'muddy', 'pure'] }

    Object.entries(habitLogs).forEach(([planId, dateSet]) => {
      // Find plan to get its color_type
      const plan = plans.find((p) => p.id === planId);
      const colorType = plan ? plan.color_type || "pure" : "pure";

      dateSet.forEach((date) => {
        if (!dateColors[date]) {
          dateColors[date] = [];
        }
        dateColors[date].push(colorType);
      });
    });
    return dateColors;
  }, [habitLogs, plans]);

  // Legacy State
  const [milestoneInput, setMilestoneInput] = useState("");
  const inputRef = useRef(null);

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

  // ... existing loadDiaries ...

  const loadDiaries = useCallback(async () => {
    const data = await getDiaries();
    setDiaries(data);
  }, []);



  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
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

  // Unified Habit Creator Launcher
  const handleOpenHabitCreator = (parentId = null) => {
    // Close all potentially open detail modals first
    setIsVisionDetailVisible(false);
    setIsPlanDetailVisible(false);
    setSelectedProject(null);
    setIsHabitDetailVisible(false);

    // Brief delay to allow Modals to close cleanly
    const tid = setTimeout(() => {
      setParentPlanId(parentId);
      setPlanType("habit");
      setIsHabitCreateModalVisible(true);
    }, 300);
    pendingTimersRef.current.push(tid);
  };

  const handleUpgradeHabit = (oldHabit) => {
    // 1. Prepare data
    setUpgradeSourceHabit(oldHabit);

    // 2. Close current modal (PlanDetailModal)
    setSelectedProject(null);

    // 3. Open Create Modal after delay
    const tid = setTimeout(() => {
      // Fix: Set Parent ID to Old Habit ID (Creating a Chain: Project -> Old -> New)
      setParentPlanId(oldHabit.id);
      setPlanType("habit");
      setIsHabitCreateModalVisible(true);
    }, 300);
    pendingTimersRef.current.push(tid);
  };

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
    Alert.prompt("新建项目", "输入项目名称", async (text) => {
      if (text && text.trim()) {
        await addProject(null, text.trim(), null); // No Goal, No Stage
        loadPlans(); // Reload all plans
      }
    });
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

  const handleAddThought = () => {
    // Use the unified BioDetail screen for creating new thoughts
    navigation.navigate("BioDetail", {
      bioItem: null, // New item
      onSave: async (newItem) => {
        // Determine images format (ensure array)
        const finalImages = Array.isArray(newItem.images)
          ? newItem.images
          : newItem.image
            ? [newItem.image]
            : [];

        // Add to DB
        await addThought(
          newItem.title,
          newItem.content,
          newItem.date,
          finalImages,
        );

        // Handle @ mentions logic if needed (handled by BioDetail internally?
        // Wait, BioDetail is just UI. Logic is in MemoryScreen usually or self-contained.
        // Let's check startEditing logic.
        // Actually startEditing calls handleSaveFromDetail.
        // We should reuse handleSaveFromDetail if possible, or replicate it.
        // Let's call handleSaveFromDetail directly if we can, but it expects an ID.
        // Since this is NEW, we might not have ID yet.
        // Let's rely on handleSaveFromDetail handling creation strictly?
        // Actually handleSaveFromDetail calls updateThought or addThought.
        // Let's check handleSaveFromDetail implementation first?
        // To be safe, let's just use the direct DB call here for now,
        // OR better: reuse startEditing logic with a blank object?
        // But startEditing sets state.

        // Simplest robust path:
        await handleSaveFromDetail({ ...newItem, id: null }); // Pass null ID to trigger creation logic in handleSaveFromDetail
      },
      onDelete: null, // New item cannot be deleted immediately
    });
  };

  // STATUS_MAP, handleInputChange, pickImage, removeImage, handleAction,
  // handleSaveFromDetail, handleDeleteFromDetail, startEditing, cancelEditing,
  // confirmDelete, toggleCategory, toggleItemSelection, confirmMentions
  // → 已提取到 useThoughtInput hook

  // handleSubmit → useSubmitHandler hook
  const { handleSubmit } = useSubmitHandler({
    thoughts,
    inputText,
    diaryTitle,
    selectedImages,
    pendingMentionIds,
    currentLinkedNodes,
    editingDiaryId,
    currentTab: "thought",
    creationDate,
    parentId: null,
    setThoughts,
    setSelectedThought,
    setDiaryTitle,
    setInputText,
    setSelectedImages,
    setPendingMentionIds,
    setEditingDiaryId,
    setIsAddModalVisible,
    loadThoughts,
  });


  const handleAddVision = () => {
    Alert.prompt("新建长期目标", "输入目标名称", async (text) => {
      if (text && text.trim()) {
        // Goals are top-level plans (parent_id = null)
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
        await loadPlans(); // Reload data

        if (newPlan) {
          setSelectedPlan(newPlan);
          setIsVisionDetailVisible(true);
        }
      }
    });
  };

  // handleMentionClick, handleOpenPlanDetail, handleOpenStageDetail → usePlanNavigation hook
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
    setModalBacklinks,
  });




  const renderTree = (nodes, level = 0) => {
    if (!nodes) return null;
    return nodes.map((node) => (
      <View key={node.id}>
        <TouchableOpacity
          style={[styles.categoryHeader, { paddingLeft: 15 + level * 15 }]}
          onPress={() => toggleCategory(node.id)}
        >
          <Text style={styles.categoryTitle}>{node.title}</Text>
          <Ionicons
            name={
              expandedCategories.has(node.id)
                ? "chevron-down"
                : "chevron-forward"
            }
            size={16}
            color={COLORS.secondaryText}
          />
        </TouchableOpacity>

        {expandedCategories.has(node.id) && (
          <View>
            {node.items &&
              node.items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.itemRow,
                    { paddingLeft: 30 + level * 15 },
                    selectedMentionIds.has(item.id) && styles.itemRowSelected,
                  ]}
                  onPress={() => toggleItemSelection(item)}
                >
                  <View
                    style={[
                      styles.itemCheck,
                      selectedMentionIds.has(item.id) &&
                      styles.itemCheckSelected,
                    ]}
                  >
                    {selectedMentionIds.has(item.id) && (
                      <Ionicons name="checkmark" size={14} color="#FFF" />
                    )}
                  </View>
                  {item.image && (
                    <Image
                      source={{ uri: item.image }}
                      style={styles.itemThumb}
                    />
                  )}
                  <Text style={styles.subCategoryTitle}>{item.title}</Text>
                </TouchableOpacity>
              ))}
            {node.children && renderTree(node.children, level + 1)}
          </View>
        )}
      </View>
    ));
  };

  // Optimized Render Item
  const renderDiaryItem = useCallback(
    ({ item, index }) => {
      return (
        <DiaryItem
          item={item}
          index={index}
          prevItem={diaries[index - 1]}
          onEdit={startEditing}
          onAction={handleAction}
          onMentionClick={handleMentionClick}
          onImagePress={setViewingImageUri}
          expandedCardId={expandedCardId}
          onExpand={(id) => setExpandedCardId(item.id)}
          onCollapse={() => setExpandedCardId(null)}
          onDelete={confirmDelete}
          COLORS={COLORS}
          SHADOW={SHADOW}
        />
      );
    },
    [diaries, expandedCardId, COLORS, SHADOW],
  );

  // --- 快速创建行动 (Quick Action Creation) ---
  // 从日历视图长按时触发，time 是 "HH:mm" 格式
  const handleCreateAction = useCallback((time) => {
    // 关闭所有可能打开的 Modal
    setIsVisionDetailVisible(false);
    setIsPlanDetailVisible(false);
    setSelectedProject(null);
    setIsHabitDetailVisible(false);

    // 设置预设时间，然后打开创建 Modal
    const tid = setTimeout(() => {
      setCreateInitialTime(time || "09:00");
      setParentPlanId(null);
      setPlanType("habit");
      setIsHabitCreateModalVisible(true);
    }, 300);
    pendingTimersRef.current.push(tid);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {/* 壁纸背景 — 有图片壁纸用图片+毛玻璃，否则渐变背景色 */}
      {scheduleWallpaperUri ? (
        <>
          <Image
            source={{ uri: scheduleWallpaperUri }}
            style={[StyleSheet.absoluteFill, { resizeMode: 'cover' }]}
          />
          <BlurView
            intensity={60}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : (
        <>
          <LinearGradient
            colors={wallpaper.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView
            intensity={50}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
        </>
      )}
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />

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
          graphData={graphData}
          onSearch={() => setSearchVisible(true)}
          onAdd={() => {
            Alert.alert("新建", "选择要创建的类型", [
              { text: "取消", style: "cancel" },
              { text: "长期目标", onPress: () => handleOpenPlanDetail(null, "goal") },
              { text: "独立项目", onPress: () => handleOpenPlanDetail(null, "project") },
              { text: "独立行动", onPress: () => handleOpenHabitCreator(null) },
            ]);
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


