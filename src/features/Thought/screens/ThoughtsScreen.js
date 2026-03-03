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
  Keyboard,
  InteractionManager,
  RefreshControl,
  ActionSheetIOS,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  PinchGestureHandler,
  State,
  Swipeable,
  ScrollView as GHScrollView,
  RectButton,
} from "react-native-gesture-handler";
import PagerView from "react-native-pager-view";

import { useFocusEffect } from "@react-navigation/native";
import useThoughtInput from '@shared/hooks/useThoughtInput';
import useMentionPicker from '@shared/hooks/useMentionPicker';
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
  addItemLog,
  getEntityLinks,
  updatePlanParent,
  updatePlanStartDate,
  addProject,
  linkHabitToItem,
  getHabitLinkedItems,
  getBacklinks,
  syncMentionLinks,
  createThoughtPile,
  updateThoughtsParent,
  toggleThoughtPin,
} from "@shared/database";
import CalendarHeatmap from "@shared/components/charts/CalendarHeatmap";
import ThoughtCard from "../components/ThoughtCard";
import ThoughtsModals from "../components/ThoughtsModals";
import DiaryItem from "@shared/components/shared/DiaryItem";
import TaskItem from "@shared/components/shared/TaskItem";
import CustomCalendarModal from "@shared/components/ui/CustomCalendarModal";
import MilestoneAddModal from "@features/Schedule/components/MilestoneAddModal";
import ContextPicker from "@shared/components/shared/ContextPicker";
import SearchOverlay from "@shared/components/ui/SearchOverlay";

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
import { useScheduleData } from "@features/Schedule/hooks/useScheduleData";
import styles, { DEFAULT_COLORS, SHADOW } from "./ThoughtsScreen.styles";

const { width, height } = Dimensions.get("window");

// --- Minimalist Project Card ---

// Helper to get all descendant habits (recursive)
const getProjectHabits = (projectId, allPlans) => {
  if (!projectId) return [];
  const descendants = [];
  const queue = [projectId];
  while (queue.length > 0) {
    const pid = queue.shift();
    const children = allPlans.filter(
      (p) => p.type === "habit" && p.parent_id === pid,
    ); // type check strictly?
    children.forEach((c) => {
      descendants.push(c);
      queue.push(c.id);
    });
  }
  return descendants;
};


export default function ThoughtsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { wallpaper } = useWallpaper();
  const COLORS = theme.colors;

  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]); // Stores 'nodes'
  const [modalBacklinks, setModalBacklinks] = useState([]);
  const [isMoveModalVisible, setMoveModalVisible] = useState(false);
  const [isBatchMenuVisible, setBatchMenuVisible] = useState(false);

  // Custom Attribute State
  const [isCustomAttrMode, setIsCustomAttrMode] = useState(false);
  const [customAttrTitle, setCustomAttrTitle] = useState("");
  const [customAttrColor, setCustomAttrColor] = useState(
    CUSTOM_PALETTE_OPTIONS[0],
  );

  // Item Linking State
  const [isItemPickerVisible, setIsItemPickerVisible] = useState(false);
  const [linkedItem, setLinkedItem] = useState(null);

  // Image Viewer State
  const [viewingImageUri, setViewingImageUri] = useState(null);

  // Thought Detail State
  const [selectedThought, setSelectedThought] = useState(null);

  // --- Shared thought input hook ---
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
  const [refreshing, setRefreshing] = useState(false);

  // Selection Mode State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedThoughtIds, setSelectedThoughtIds] = useState(new Set());
  const [searchVisible, setSearchVisible] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadDiaries(),
        loadThoughts(),
        loadCategoryTree(),
        scheduleData?.onRefresh?.(),
      ]);
    } catch (e) {
      console.error("Refresh failed", e);
    } finally {
      setRefreshing(false);
    }
  }, [loadDiaries, loadThoughts, scheduleData?.onRefresh, loadCategoryTree]);
  // Active Link State for Editor
  const [activeLinkTitle, setActiveLinkTitle] = useState(null);

  // Modal State

  const [isPlanModalVisible, setIsPlanModalVisible] = useState(false); // New state for Plan Modal
  const [isHabitCreateModalVisible, setIsHabitCreateModalVisible] =
    useState(false); // Unified Create Habit Modal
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

  // Add tab animation ref
  const tabSlideAnim = useRef(
    new Animated.Value(thoughtViewMode === "list" ? 0 : 1),
  ).current;

  // Animate tab slide
  useEffect(() => {
    Animated.spring(tabSlideAnim, {
      toValue: thoughtViewMode === "list" ? 0 : 1, // Only 2 tabs: 0 or 1
      useNativeDriver: true,
      bounciness: 4,
      speed: 12,
    }).start();
  }, [thoughtViewMode]);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  // Plan & Project State
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null); // For Standalone Projects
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
  } = scheduleData; // Destructure for usages in Modals/Effects if needed

  // Aggregate logs for Global Heatmap (Soul Palette Version)
  const allHabitLogs = React.useMemo(() => {
    const dateColors = {}; // { "2023-10-01": ['pure', 'muddy', 'pure'] }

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
      setTimeout(() => {
        if (timelineScrollViewRef.current) {
          timelineScrollViewRef.current.scrollTo({
            x: Math.max(0, todayOffset),
            animated: false,
          });
          scrollOffsetRef.current = Math.max(0, todayOffset);
          hasScrolledToTodayRef.current = true;
        }
      }, 100); // 等待布局完成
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
  // Unified Load Function
  const loadThoughts = useCallback(async () => {
    const pile = route.params?.pile;
    const parentId = pile ? pile.id : null; // If pile exists, use its ID. If not, use NULL (Root).

    // Now fetching 'nodes' (Concepts) filtered by parent
    const data = await getAllNodes(parentId);
    setThoughts(data);

    // 图谱数据延迟加载：等页面动画完成后再计算，避免阻塞 UI
    // InteractionManager 会在动画帧空闲时执行回调
    InteractionManager.runAfterInteractions(async () => {
      const gData = await getGraphData();
      setGraphData(gData);
    });
  }, [route.params?.pile]); // Depend on pile params


  const handleCreateHabitSubmit = async (
    title,
    parentId,
    startDate,
    endDate,
    content,
    colorType,
    unitTemplate,
    freqType,
    freqValue,
    linkedItems,
  ) => {
    const newPlan = await insertPlan(
      "habit",
      title,
      content || "",
      startDate,
      endDate,
      parentId,
      0,
      colorType,
      unitTemplate, // targetValue removed (0)
      freqType,
      freqValue,
    );

    if (newPlan) {
      if (linkedItems && linkedItems.length > 0) {
        for (const item of linkedItems) {
          await linkHabitToItem(newPlan.id, item.id);
        }
      }

      // Upgrade Logic
      if (upgradeSourceHabit) {
        // 1. Mark old habit as done/archived
        await updatePlanStatus(upgradeSourceHabit.id, "done");
        // 2. Link Old -> New
        await createLink(upgradeSourceHabit.id, "plan", newPlan.id, "plan");
        setUpgradeSourceHabit(null);
      }
    }

    loadPlans();
  };

  const handleAddStandaloneProject = () => {
    Alert.prompt("新建项目", "输入项目名称", async (text) => {
      if (text && text.trim()) {
        await addProject(null, text.trim(), null); // No Goal, No Stage
        loadPlans(); // Reload all plans
      }
    });
  };

  // --- Grouping / Piles ---
  const handleCreatePile = () => {
    Alert.prompt(
      "新建想法堆",
      "请输入想法堆名称",
      [
        { text: "取消", style: "cancel" },
        {
          text: "创建",
          onPress: async (text) => {
            if (!text || !text.trim()) return;
            const validName = text.trim();
            // 1. Create Pile
            const pileId = await createThoughtPile(validName);
            // 2. Move Selected Thoughts to Pile
            const idsToMove = Array.from(selectedThoughtIds);
            await updateThoughtsParent(idsToMove, pileId);

            // 3. Reset UI
            setIsSelectionMode(false);
            setSelectedThoughtIds(new Set());
            loadThoughts();

            Alert.alert(
              "已创建",
              `成功归档 ${idsToMove.length} 个想法到 "${validName}"`,
            );
          },
        },
      ],
      "plain-text",
    );
  };

  const handleAddThought = () => {
    const pile = route.params?.pile;
    if (pile) {
      // Inside a pile: create thought inline via prompt
      Alert.prompt(
        "新想法",
        null,
        [
          { text: "取消", style: "cancel" },
          {
            text: "创建",
            onPress: async (text) => {
              if (!text || !text.trim()) return;
              const dateStr = new Date().toISOString().split("T")[0];
              await insertThought(
                text.trim(),
                "",
                dateStr,
                [],
                "seed",
                "thought",
                pile.id, // parent_id = pile
              );
              loadThoughts();
            },
          },
        ],
        "plain-text",
      );
      return;
    }
    // Root level: navigate to BioDetail for full editor
    navigation.navigate("BioDetail", {
      bioItem: null,
      onSave: async (newItem) => {
        await handleSaveFromDetail({ ...newItem, id: null });
      },
      onDelete: null,
    });
  };

  // STATUS_MAP, handleInputChange, pickImage, removeImage, handleAction,
  // handleSaveFromDetail, handleDeleteFromDetail, startEditing, cancelEditing,
  // confirmDelete → 已提取到 useThoughtInput hook

  const handleBatchDelete = () => {
    Alert.alert(
      "确认删除",
      `将删除选中的 ${selectedThoughtIds.size} 项，无法恢复`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "删除",
          style: "destructive",
          onPress: async () => {
            for (const id of Array.from(selectedThoughtIds)) {
              const item = thoughts.find((t) => t.id === id);
              if (item) {
                if (item.type === "diary") {
                  await deleteDiary(id);
                } else {
                  await deleteThought(id);
                }
              }
            }
            setIsSelectionMode(false);
            setSelectedThoughtIds(new Set());
            loadThoughts();
          },
        },
      ],
    );
  };

  const handleBatchPin = async (isPinned) => {
    try {
      const idsToPin = [];
      let hasDiary = false;
      for (const id of Array.from(selectedThoughtIds)) {
        const item = thoughts.find((t) => t.id === id);
        if (item && item.type === "diary") {
          hasDiary = true;
        } else {
          idsToPin.push(id);
        }
      }

      if (idsToPin.length > 0) {
        await toggleThoughtPin(idsToPin, isPinned);
      }

      setIsSelectionMode(false);
      setSelectedThoughtIds(new Set());
      setBatchMenuVisible(false);
      loadThoughts();

      if (hasDiary) {
        Alert.alert("部分操作成功", "日记暂不支持置顶，仅处理了想法。");
      }
    } catch (e) {
      console.error("Pin failed:", e);
      Alert.alert("操作失败", "出了点小问题，再试一次？");
    }
  };

  // toggleCategory, toggleItemSelection, confirmMentions
  // → 已提取到 useThoughtInput hook

  const handleSubmit = async () => {
    // Allow saving if content is empty but it's a migration/title update (for Thoughts)
    // Adjust check: need at least Title OR Content OR Image
    if (!diaryTitle && !inputText.trim() && selectedImages.length === 0) return;

    // Check for duplicate Title if creating a Thought (AND NOT Editing)
    if (currentTab === "thought" && !editingDiaryId) {
      const distinctTitle = diaryTitle ? diaryTitle.trim() : "";
      const existingThought = thoughts.find((t) => t.title === distinctTitle);

      if (existingThought) {
        // If exists, redirect user flow
        setSelectedThought(existingThought);
        // setPendingThoughtContent(inputText); // Carry over the content - REMOVED
        // setIsThoughtDetailVisible(true); // REMOVED

        // Clear input
        setDiaryTitle("");
        setInputText("");
        setSelectedImages([]);
        setIsAddModalVisible(false);
        return;
      }
    }

    const pattern = /@([^\s]+)/g;
    const matches = [...inputText.matchAll(pattern)];

    // Track for feedback
    const feedbackThoughts = [];
    const feedbackItems = [];

    // We use a Map to track {id, type} for links
    // Initialize with manually selected nodes from Autocomplete
    // Initialize with manually selected nodes from Autocomplete
    const mentionsToLink = new Map();

    // FIX: Do NOT pre-fill from currentLinkedNodes history.
    // We solely rely on scanning the inputText (below) to determine what remains.
    // This ensures deleted @tags are removed from the link list.
    /*
            currentLinkedNodes.current.forEach(str => {
                const [id, type] = str.split(':');
                mentionsToLink.set(id, { id, type });
            });
            */

    // Also track IDs for Diary Mentions (Items only currently support this table, but we can extend)
    const finalMentionIds = new Set(pendingMentionIds);

    if (matches.length > 0) {
      for (const m of matches) {
        let raw = m[1];
        // Strip common punctuation (CN/EN) from end
        const title = raw.replace(/[.,;!?，。；！？]+$/, "");
        if (!title) continue;

        // 1. Search for potential items (fuzzy match)
        const itemRes = await searchItems(title);

        // 2. Check strict text match against candidates
        const candidates = itemRes.sort(
          (a, b) => b.title.length - a.title.length,
        );
        let bestMatchItem = null;

        for (const candidate of candidates) {
          if (title.toLowerCase() === candidate.title.toLowerCase()) {
            bestMatchItem = candidate;
            break;
          }
        }

        if (bestMatchItem) {

          finalMentionIds.add(bestMatchItem.id);
          mentionsToLink.set(bestMatchItem.id, {
            id: bestMatchItem.id,
            type: "item",
          });
          feedbackItems.push(bestMatchItem.title);
        } else {
          // 3. Check for Plans (Goals/Projects/Actions)
          // We need to fetch Plans or use a cached list if available.
          // Assuming 'plans' state is available in MemoryScreen or we fetch logic.
          // Let's implement a quick fetch for safety or use `plans` if in scope.
          // `plans` is imported from database? No, it's state in MemoryScreen (line 39)?

          // Direct DB search for robust matching
          const matchedPlan = await (async () => {
            // Simple scan of cached plans if available, or fetch
            const allPlans = await getAllPlans(); // Need to ensure this is imported
            return allPlans.find(
              (p) => p.title.toLowerCase() === title.toLowerCase(),
            );
          })();

          if (matchedPlan) {
            mentionsToLink.set(matchedPlan.id, {
              id: matchedPlan.id,
              type: "plan",
            }); // Generic 'plan' or specific
            feedbackThoughts.push(`${matchedPlan.title} (${matchedPlan.type})`);
          } else {
            // 4. Default to Thought Node
            const node = await getOrCreateNode(title, "thought"); // CORRECT: default to 'thought'
            if (node) {
              finalMentionIds.add(node.id);
              mentionsToLink.set(node.id, { id: node.id, type: "thought" });
              feedbackThoughts.push(title);
            }
          }
        }
      }
    }

    // 4. Ensure all Item links (from Manual Selection or Graph Links) are included in Diary Mentions
    // FILTER: Only keep mentions that are ACTUALLY in the text (Sync Delete)
    const finalMentionsToLink = new Map();

    // Helper to check if title exists in text
    const textHasTitle = (t) => {
      // Simple check: @Title or just Title?
      // Usually search for @Title.
      // Should match logic in regex loop above.
      return inputText.includes(`@${t}`);
    };

    // First, add matches found in text loop above (most accurate)
    for (const [id, linkData] of mentionsToLink.entries()) {
      // We need to know the TITLE to verify presence if it came from currentLinkedNodes
      // But currentLinkedNodes only stores id:type.
      // However, the loop ABOVE (lines 827-862) repopulates mentionsToLink based on text matches.
      // The problem is lines 818-821 pre-filled mentionsToLink from currentLinkedNodes (history).
      // We should ONLY keep them if they are re-confirmed by the text scan, OR if we can verify their title is in text.
      // Text Scan (827-862) adds found items to mentionsToLink.
      // BUT it relies on searchItems(title).
      // STRATEGY:
      // 1. CLEAR mentionsToLink at start.
      // 2. Use currentLinkedNodes ONLY as a hint/cache for checking types, not as source of truth.
      // 3. Actually, the text loop (lines 827) is the source of truth for "What is currently mentioned".
      // Pivot: Let's refactor lines 816-821.
    }

    // RE-IMPLEMENTATION OF START OF FUNCTION (Conceptually):
    // Don't init mentionsToLink from history blindly.
    // Iterate text matches.
    // For each match (title), check if we have a known ID in currentLinkedNodes (reverse lookup?) or search DB.

    // Since I can't easily change the whole function structure in one go without big risk,
    // I will add a filter here.

    // But I don't have titles for the IDs in mentionsToLink if they came from 818.
    // Wait, currentLinkedNodes is strict ID.

    // Let's rely on the text loop (matches).
    // If I deleted the pre-fill, mentions would be rebuilt from text.
    // This solves "Zombie Links".
    // Risk: Fuzzy match might be wrong if title is ambiguous.
    // But `searchItems` + `exact match` (lines 841) is robust.

    // Let's TRY commenting out the pre-fill.
    // This forces the system to re-parse text and find matches, ensuring WYSIWYG.

    /*
            currentLinkedNodes.current.forEach(str => {
                 const [id, type] = str.split(':');
                 mentionsToLink.set(id, { id, type });
            });
            */

    // Wait, if I created a NEW Node "Graph" (ID: 123), and text is "@Graph".
    // Loop runs, searches "Graph". Finds Node 123? Yes, searchNodes/getOrCreateNode handles it.

    // So relying on text scan is safer for sync.

    // Let's clear the mentionsToLink source.
    mentionsToLink.clear();

    // But wait, the loop (827) populates it?
    // Yes. `if (bestMatchItem) mentionsToLink.set(...)`

    // So I just need to remove the initial population from 818-821.

    // However, `mentionsToLink` variable is declared as `const` at 816.
    // I can't redeclare or clear if it's not let? It is `const map`. `clear()` is fine.

    // I will replace the block 865-871 to instead finalize the ids.

    for (const [id, linkData] of mentionsToLink.entries()) {
      if (linkData.type === "item") {
        finalMentionIds.add(id);
      }
    }

    const validIds = Array.from(finalMentionIds);


    // Feedback Alert
    if (feedbackThoughts.length > 0 || feedbackItems.length > 0) {
      const msg = [
        feedbackThoughts.length
          ? `🌱 新增/关联想法: ${feedbackThoughts.join(", ")}`
          : "",
        feedbackItems.length ? `📦 关联实体: ${feedbackItems.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join("\n");
      // Small delay to ensure modal close animation doesn't conflict?
      // Or just alert.

      const allNodes = await getAllNodes();
      setTimeout(() => {
        Alert.alert(
          "关联成功",
          msg + `\n\n(Debug: DB Total Thoughts: ${allNodes.length})`,
        );
      }, 500);
    }

    // ... (rest of handleSubmit)

    // UNIFIED THOUGHT SUBMISSION (No Diaries, just Thoughts with Time)

    const dateStr = creationDate || new Date().toISOString().split("T")[0];

    if (editingDiaryId) {
      // UPDATE Existing Thought

      await updateThought(
        editingDiaryId,
        diaryTitle,
        inputText,
        dateStr,
        selectedImages,
      );

      // Optimistic Update
      setThoughts((prev) =>
        prev.map((t) =>
          t.id === editingDiaryId
            ? {
              ...t,
              title: diaryTitle,
              content: inputText,
              date: dateStr,
              images: JSON.stringify(selectedImages),
              updated_at: Date.now(),
            }
            : t,
        ),
      );
      setEditingDiaryId(null);
    } else {
      // CREATE New Thought

      // insertThought(title, content, date, images, status, type, parentId)
      const parentId = route.params?.pile ? route.params.pile.id : null;
      const newThought = await insertThought(
        diaryTitle || "无题",
        inputText,
        dateStr,
        selectedImages,
        "seed",
        "thought",
        parentId,
      );

      // Create Links
      for (const target of mentionsToLink.values()) {
        await createLink(newThought.id, "thought", target.id, target.type);
      }

      // Optimistic Update
      setThoughts((prev) => [
        {
          id: newThought.id,
          title: newThought.title,
          content: newThought.content,
          date: newThought.date,
          images: JSON.stringify(newThought.images),
          created_at: Date.now(),
          updated_at: Date.now(),
          type: "thought",
        },
        ...prev,
      ]);
    }

    setDiaryTitle("");
    setInputText("");
    setSelectedImages([]);
    setPendingMentionIds(new Set());
    currentLinkedNodes.current.clear();
    setIsAddModalVisible(false);

    // Background Refresh
    loadThoughts();
  };

  const handleMentionClick = async (itemTitle, potentialMentions = []) => {
    // Priority 1: Check Item (Physical)
    const searchRes = await searchItems(itemTitle);
    const exactItem = searchRes.find((i) => i.title === itemTitle);

    if (exactItem) {
      // It is an item -> Go to Item Detail
      const fullItem = await getItem(exactItem.id);
      if (fullItem) {
        if (isAddModalVisible) setIsAddModalVisible(false);
        setTimeout(
          () => navigation.navigate("AddItem", { item: fullItem }),
          300,
        );
        return;
      }
    }

    // Priority 2: Check Diary with this Title
    // Note: thoughts might contain it too, but we treat it as diary as per user request
    const exactDiary = diaries.find((d) => d.title === itemTitle);
    if (exactDiary) {
      // It is a Diary -> Open Diary Modal (View/Edit)
      if (isAddModalVisible) setIsAddModalVisible(false);
      setTimeout(() => {
        startEditing(exactDiary);
      }, 300);
      return;
    }

    // Priority 3: Check Thought (Legacy)
    const exactThought = thoughts.find((t) => t.title === itemTitle);
    if (exactThought) {
      // Treat as Diary (since user said "Node is a Diary")
      if (isAddModalVisible) setIsAddModalVisible(false);
      setTimeout(() => {
        // We reuse startEditing but map thought fields
        startEditing({
          id: exactThought.id,
          title: exactThought.title,
          content: exactThought.content,
          images: [],
          type: "thought", // Track origin
          updated_at: exactThought.updated_at,
        });
      }, 300);
      return;
    }

    // Priority 4: Create Prompt?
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
            setModalBacklinks([]); // New, no backlinks
            setIsAddModalVisible(true);
          }, 300);
        },
      },
    ]);
  };

  // --- Navigation Handler ---
  const handleOpenPlanDetail = (plan, type) => {
    const targetType = type || (plan ? plan.type : null);


    // DEBUG: Temporary Alert to confirm touch works
    // Alert.alert('Debug', `Opening ${targetType}: ${plan?.title}`);

    if (targetType === "goal") {
      if (plan) {
        setSelectedPlan(plan);
        setIsVisionDetailVisible(true);
      } else {
        handleAddVision();
      }
    } else if (targetType === "project") {
      if (plan) {
        setSelectedProject(plan);
      } else {
        handleAddStandaloneProject();
      }
    } else if (targetType === "habit") {
      setSelectedPlan(plan);
      setIsHabitDetailVisible(true);
    } else if (targetType === "stage") {
      // 阶段 -> 找到父级目标 -> 打开目标详情
      const stage = plan; // In this context plan is stage node
      if (stage && stage.parent_id) {
        // We need to fetch the goal. Since we are in MemoryScreen, we might need to find it from 'plans'
        const goal = plans.find((p) => p.id === stage.parent_id);
        if (goal) {
          setSelectedPlan(goal);
          setIsVisionDetailVisible(true);
        } else {
          getPlanById(stage.parent_id).then((g) => {
            if (g) {
              setSelectedPlan(g);
              setIsVisionDetailVisible(true);
            }
          });
        }
      }
    } else {
      setSelectedPlan(plan);
      setIsPlanDetailVisible(true);
    }
  };

  const handleOpenStageDetail = (stage) => {
    // Close modals
    setIsVisionDetailVisible(false);

    // Map Stage to "Unified Thought" format
    const stageAsBioItem = {
      id: stage.id,
      title: stage.title,
      content: stage.description,
      date: stage.start_date || new Date().toISOString().split("T")[0],
      images: [], // Can be populated if stage has images in future
      type: "stage",
    };

    // Try to parse images if they exist in stage object (after DB update)
    if (stage.images) {
      try {
        stageAsBioItem.images =
          typeof stage.images === "string"
            ? JSON.parse(stage.images)
            : stage.images;
      } catch (e) {
        stageAsBioItem.images = [];
      }
    }

    navigation.navigate("BioDetail", {
      bioItem: stageAsBioItem,
      onSave: async (updatedItem) => {
        // Determine end date (keep existing if possible, or null)
        // Note: BioDetail doesn't edit EndDate, so we preserve stage.end_date
        await updateStage(
          stage.id,
          updatedItem.title,
          updatedItem.content,
          updatedItem.date,
          stage.end_date, // Preserve end date
          updatedItem.images || [],
        );
        // 同步 @提及 → 关系图谱链接
        await syncMentionLinks(stage.id, "stage", updatedItem.content || "");
        loadPlans(); // Refresh data on return
      },
      onDelete: async (id) => {
        // Stage deletion logic if needed, or disable deleting from here
        Alert.alert("提示", "请在长期目标详情页删除阶段");
      },
    });
  };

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

  const renderThoughtOrPile = (item) => {
    return (
      <ThoughtCard
        key={item.id}
        item={item}
        COLORS={COLORS}
        isSelectionMode={isSelectionMode}
        selectedThoughtIds={selectedThoughtIds}
        setSelectedThoughtIds={setSelectedThoughtIds}
        setIsSelectionMode={setIsSelectionMode}
        startEditing={startEditing}
        navigation={navigation}
      />
    );
  };

  const currentPile = route.params?.pile;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: 'transparent' }}>
      {/* 壁纸渐变层 */}
      <LinearGradient
        colors={wallpaper.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* 毛玻璃覆盖层 */}
      <BlurView
        intensity={50}
        tint="light"
        style={StyleSheet.absoluteFill}
      />
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
      <View
        style={[
          styles.header,
          {
            backgroundColor: 'transparent',
            borderBottomWidth: 0,
            paddingBottom: 0,
          },
        ]}
      >
        {/* Header Row: Title on Left, Controls on Right */}
        <View
          style={[
            styles.headerTop,
            {
              alignItems: "center",
              paddingBottom: 0,
              flexDirection: "row",
              justifyContent: "space-between",
            },
          ]}
        >
          {/* Header Title with Back Button Support */}
          <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
            {currentPile && (
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={{ marginRight: 8, padding: 4 }}
              >
                <Ionicons
                  name="chevron-back"
                  size={28}
                  color={COLORS.primaryText}
                />
              </TouchableOpacity>
            )}
            <Text
              style={{
                fontSize: currentPile ? 22 : 36,
                fontFamily: "NotoSerifSC_700Bold",
                color: "#1C1C1E",
                letterSpacing: -0.5,
                flexShrink: 1,
              }}
              numberOfLines={1}
            >
              {currentPile ? currentPile.title : "想法"}
            </Text>
          </View>

          {/* View Switcher and Add Button */}
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {isSelectionMode && (
              <TouchableOpacity
                onPress={() => {
                  setIsSelectionMode(false);
                  setSelectedThoughtIds(new Set());
                  setBatchMenuVisible(false);
                }}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 6,
                  marginRight: 8,
                  backgroundColor: "rgba(0,0,0,0.05)",
                  borderRadius: 20,
                }}
              >
                <Text style={{ fontSize: 13, color: COLORS.primaryText }}>
                  取消
                </Text>
              </TouchableOpacity>
            )}
            {/* Display the view toggles ONLY IF we are not in Selection Mode AND not viewing a specific Pile */}
            {!isSelectionMode && !currentPile && (
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: "#FFF", // White container
                  borderRadius: 20,
                  padding: 3,
                  marginRight: 12,
                  position: "relative",
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 6,
                  elevation: 2,
                }}
              >
                {/* Animated Sliding Pill */}
                <Animated.View
                  style={{
                    position: "absolute",
                    left: 3,
                    top: 3,
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: "#FFF", // White active pill
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.15, // Slightly stronger shadow to separate from white background
                    shadowRadius: 3,
                    elevation: 3,
                    transform: [
                      {
                        translateX: tabSlideAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 36], // 34 width + 2 spacing = 36 step
                        }),
                      },
                    ],
                  }}
                />

                <TouchableOpacity
                  onPress={() => setThoughtViewMode("list")}
                  style={{
                    width: 34,
                    height: 34,
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1,
                  }}
                >
                  <Ionicons
                    name={thoughtViewMode === "list" ? "grid" : "grid-outline"}
                    size={15}
                    color={thoughtViewMode === "list" ? "#007AFF" : "#8E8E93"}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setThoughtViewMode("graph")}
                  style={{
                    width: 34,
                    height: 34,
                    alignItems: "center",
                    justifyContent: "center",
                    marginLeft: 2,
                    zIndex: 1,
                  }}
                >
                  <Ionicons
                    name={
                      thoughtViewMode === "graph"
                        ? "git-network"
                        : "git-network-outline"
                    }
                    size={16}
                    color={thoughtViewMode === "graph" ? "#007AFF" : "#8E8E93"}
                  />
                </TouchableOpacity>
              </View>
            )}

            {isSelectionMode ? (
              <View style={{ position: "relative", zIndex: 999 }}>
                <TouchableOpacity
                  onPress={() => setBatchMenuVisible(!isBatchMenuVisible)}
                  style={{
                    padding: 4,
                    backgroundColor: isBatchMenuVisible
                      ? "#F0F0F0"
                      : COLORS.card,
                    borderRadius: 20,
                    width: 36,
                    height: 36,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: COLORS.line,
                  }}
                >
                  <Ionicons
                    name="ellipsis-horizontal"
                    size={20}
                    color={COLORS.primaryText}
                  />
                </TouchableOpacity>

                {isBatchMenuVisible &&
                  (() => {
                    // Check if all selected items are already pinned
                    const selectedItems = Array.from(selectedThoughtIds)
                      .map((id) => thoughts.find((t) => t.id === id))
                      .filter(Boolean);
                    const isAllPinned =
                      selectedItems.length > 0 &&
                      selectedItems.every((t) => t.is_pinned === 1);

                    return (
                      <View
                        style={{
                          position: "absolute",
                          top: 44, // Directly below the 36px height button
                          right: 0,
                          backgroundColor: "#FFF",
                          borderRadius: 14,
                          width: 140,
                          shadowColor: "#000",
                          shadowOffset: { width: 0, height: 6 },
                          shadowOpacity: 0.15,
                          shadowRadius: 10,
                          elevation: 8,
                        }}
                      >
                        <TouchableOpacity
                          onPress={() => {
                            setBatchMenuVisible(false);
                            handleCreatePile();
                          }}
                          style={{
                            paddingVertical: 12,
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: "#F0F0F0",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 16,
                              color: COLORS.primaryText,
                              textAlign: "center",
                            }}
                          >
                            成堆 (Group)
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            setBatchMenuVisible(false);
                            setMoveModalVisible(true);
                          }}
                          style={{
                            paddingVertical: 12,
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: "#F0F0F0",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 16,
                              color: COLORS.primaryText,
                              textAlign: "center",
                            }}
                          >
                            移动到...
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            handleBatchPin(!isAllPinned);
                          }}
                          style={{
                            paddingVertical: 12,
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: "#F0F0F0",
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 16,
                              color: COLORS.primaryText,
                              textAlign: "center",
                            }}
                          >
                            {isAllPinned ? "取消置顶" : "置顶"}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            setBatchMenuVisible(false);
                            handleBatchDelete();
                          }}
                          style={{ paddingVertical: 12 }}
                        >
                          <Text
                            style={{
                              fontSize: 16,
                              color: COLORS.delete,
                              textAlign: "center",
                            }}
                          >
                            删除
                          </Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })()}
              </View>
            ) : (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {/* Search Button — hide inside pile */}
                {!currentPile && (
                  <TouchableOpacity
                    onPress={() => setSearchVisible(true)}
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: "#FFF",
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.05,
                      shadowRadius: 6,
                      elevation: 2,
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: 10,
                    }}
                  >
                    <Ionicons
                      name="search"
                      size={22}
                      color="#1C1C1E"
                      style={{ marginLeft: 1, marginBottom: 1 }}
                    />
                  </TouchableOpacity>
                )}
                {/* Add Button */}
                <TouchableOpacity
                  onPress={handleAddThought}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: "#FFF",
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 6,
                    elevation: 2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons
                    name="add"
                    size={24}
                    color="#1C1C1E"
                    style={{ marginLeft: 1, marginBottom: 1 }}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </View>

      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        {thoughtViewMode === "graph" ? (
          <GraphView
            nodes={graphData.nodes}
            links={graphData.links}
            onNodePress={async (node) => {

              if (node.type === "item") {
                // 实体 -> AddItem
                const fullItem = await getItem(node.id); // Ensure we have full data
                navigation.navigate("AddItem", { item: fullItem || node });
              } else if (node.type === "thought" || node.type === "diary") {
                // 统一处理想法 (Include 'diary' generic type just in case)
                // Need full data for startEditing
                const fullThought = await getThought(node.id);
                if (fullThought) {
                  startEditing({ ...fullThought, type: "thought" });
                } else {
                  // Fallback if not found (rare)
                  Alert.alert("无法打开", "该想法数据似乎已丢失");
                }
              } else if (node.type === "stage") {
                // 阶段 -> 找到父级目标 -> 打开目标详情
                const stage = await getStageById(node.id);
                if (stage && stage.plan_id) {
                  const parentGoal = await getPlanById(stage.plan_id);
                  if (parentGoal) {
                    setSelectedPlan(parentGoal);
                    setIsVisionDetailVisible(true);
                    // TODO: Maybe scroll to specific stage in future?
                  }
                }
              } else if (["goal", "project", "habit"].includes(node.type)) {
                // 计划类 -> 详情弹窗
                const fullPlan = await getPlanById(node.id);
                if (fullPlan) {
                  // Utilize the existing handler logic
                  if (node.type === "goal") {
                    setSelectedPlan(fullPlan);
                    setIsVisionDetailVisible(true);
                  } else if (node.type === "habit") {
                    setSelectedPlan(fullPlan);
                    setIsHabitDetailVisible(true);
                  } else {
                    setSelectedPlan(fullPlan);
                    setIsPlanDetailVisible(true);
                  }
                }
              }
            }}
          />
        ) : (
          <ScrollView
            contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[COLORS.accent]}
                tintColor={COLORS.accent}
              />
            }
          >
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              {/* Left Column */}
              <View style={{ flex: 1, marginRight: 6 }}>
                {thoughts
                  .filter((_, i) => i % 2 === 0)
                  .map(renderThoughtOrPile)}
              </View>

              {/* Right Column */}
              <View style={{ flex: 1, marginLeft: 6 }}>
                {thoughts
                  .filter((_, i) => i % 2 !== 0)
                  .map(renderThoughtOrPile)}
              </View>
            </View>
          </ScrollView>
        )}
      </View>

      <ThoughtsModals
        isHabitDetailVisible={isHabitDetailVisible}
        setIsHabitDetailVisible={setIsHabitDetailVisible}
        selectedPlan={selectedPlan}
        setSelectedPlan={setSelectedPlan}
        selectedPlanItems={selectedPlanItems}
        setSelectedPlanItems={setSelectedPlanItems}
        scheduleData={scheduleData}
        isHabitCreateModalVisible={isHabitCreateModalVisible}
        setIsHabitCreateModalVisible={setIsHabitCreateModalVisible}
        parentPlanId={parentPlanId}
        setParentPlanId={setParentPlanId}
        plans={plans}
        handleCreateHabitSubmit={handleCreateHabitSubmit}
        isVisionDetailVisible={isVisionDetailVisible}
        setIsVisionDetailVisible={setIsVisionDetailVisible}
        loadPlans={loadPlans}
        isPlanDetailVisible={isPlanDetailVisible}
        setIsPlanDetailVisible={setIsPlanDetailVisible}
        selectedProject={selectedProject}
        setSelectedProject={setSelectedProject}
        isMoveModalVisible={isMoveModalVisible}
        setMoveModalVisible={setMoveModalVisible}
        selectedThoughtIds={selectedThoughtIds}
        setSelectedThoughtIds={setSelectedThoughtIds}
        thoughts={thoughts}
        setIsSelectionMode={setIsSelectionMode}
        loadThoughts={loadThoughts}
        currentPileId={route.params?.pile?.id || null}
        excludeIds={Array.from(selectedThoughtIds)}
        searchVisible={searchVisible}
        setSearchVisible={setSearchVisible}
        renderThoughtOrPile={renderThoughtOrPile}
      />
    </SafeAreaView>
  );
}

