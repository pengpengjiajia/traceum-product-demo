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

  ActionSheetIOS,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from "@expo/vector-icons";
import {

  Swipeable,
  ScrollView as GHScrollView,
  RectButton,
} from "react-native-gesture-handler";

import useThoughtInput from '@shared/hooks/useThoughtInput';
import BookOpenOverlay from '../components/BookOpenOverlay';
import PileSpreadOverlay from '../components/PileSpreadOverlay';
import useMentionPicker from '@shared/hooks/useMentionPicker';
import { useSubmitHandler } from '@shared/hooks/useSubmitHandler';
import { usePlanNavigation } from '@shared/hooks/usePlanNavigation';
import { usePlanActions } from '@shared/hooks/usePlanActions';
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
  upgradePileToBook,
  downgradeBookToPile,
  reorderBookThoughts,
  addChapterToBook,
  getLinkedPlansForThought,
} from "@shared/database";
import CalendarHeatmap from "@shared/components/charts/CalendarHeatmap";
import ThoughtCard from "../components/ThoughtCard";
import ThoughtsModals from "../components/ThoughtsModals";
import BatchOpsMenu from "../components/BatchOpsMenu";
import PileMenuButton from "../components/PileMenuButton";
import PilePlanPickerModal from "../components/PilePlanPickerModal";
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
import styles, { SHADOW } from "./ThoughtsScreen.styles";
import { getProjectHabits } from "@shared/utils/planHelpers";

const { width, height } = Dimensions.get("window");

// --- Minimalist Project Card ---

// getProjectHabits → @shared/utils/planHelpers


export default function ThoughtsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { wallpaper, thoughtsWallpaperUri } = useWallpaper();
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

  // Selection Mode State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedThoughtIds, setSelectedThoughtIds] = useState(new Set());
  const [searchVisible, setSearchVisible] = useState(false);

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


  const [planStartDate, setPlanStartDate] = useState(""); // YYYY-MM-DD
  const [planEndDate, setPlanEndDate] = useState(""); // YYYY-MM-DD

  const [heatmapMode, setHeatmapMode] = useState("year"); // 'week', 'month', 'year'

  // ===== 翻书动画状态 =====
  const [bookOverlay, setBookOverlay] = useState({ visible: false, book: null, layout: null, mode: 'expand' });
  const bookDataRef = useRef(null); // ref 避免 stale closure

  const handleBookOpen = useCallback((book, layout) => {
    bookDataRef.current = { book, layout };
    setBookOverlay({ visible: true, book, layout, mode: 'expand' });
  }, []);

  const handleBookTransitionEnd = useCallback(() => {
    const data = bookDataRef.current;
    setBookOverlay({ visible: false, book: null, layout: null, mode: 'expand' });
    if (data?.book) {
      navigation.push('ThoughtPile', { pile: data.book, bookPosition: data.layout });
    }
    bookDataRef.current = null;
  }, [navigation]);

  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [calendarMode, setCalendarMode] = useState("start"); // 'start' 或 'end'
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [isParentContextPickerVisible, setIsParentContextPickerVisible] =
    useState(false); // Link Project to Goal

  // Pile linked plans
  const [pileLinkedPlans, setPileLinkedPlans] = useState([]);
  const [showPilePlanPicker, setShowPilePlanPicker] = useState(false);


  // Graph View State
  const [thoughtViewMode, setThoughtViewMode] = useState("list"); // 'list' or 'graph'

  // Add tab animation ref
  const tabSlideAnim = useRef(
    new Animated.Value(thoughtViewMode === "list" ? 0 : 1),
  ).current;

  // 堆内页面入场动画（背景 + 头部淡入）
  const pileEntranceAnim = useRef(new Animated.Value(pileSourcePosition ? 0 : 1)).current;
  useEffect(() => {
    if (pileSourcePosition) {
      Animated.timing(pileEntranceAnim, {
        toValue: 1,
        duration: 350,
        delay: 100, // 让卡片先开始移动
        useNativeDriver: true,
      }).start();
    }
  }, []);

  // Animate tab slide
  useEffect(() => {
    Animated.spring(tabSlideAnim, {
      toValue: thoughtViewMode === "list" ? 0 : 1,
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


  // 使用共享 hook 的 handleCreateHabitSubmit（消除重复代码，同时修复缺失 startTime/endTime 的 bug）
  const { handleCreateHabitSubmit } = usePlanActions({
    goalMilestones: {},
    loadPlans,
    loadGoalMilestones: () => { },
    upgradeSourceHabit,
    setUpgradeSourceHabit,
  });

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
    // Unified: always navigate to BioDetail rich editor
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
    parentId: route.params?.pile ? route.params.pile.id : null,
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
        const newPlan = await insertPlan(
          "goal",
          text.trim(),
          "",
          new Date().toISOString().split("T")[0],
          null, null, 0, "pure", null, null, null,
        );
        await loadPlans();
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

  // 堆内页面的入场动画计数器
  // 堆内页面：从 route.params 获取源堆位置
  const isInsidePile = !!route.params?.pile;
  const pileSourcePosition = route.params?.pilePosition || null;
  let cardAnimCounter = 0;

  const renderThoughtOrPile = (item) => {
    const animIndex = isInsidePile ? cardAnimCounter++ : undefined;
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
        pileSourcePosition={pileSourcePosition}
        enterAnimIndex={animIndex}
        onBookOpen={handleBookOpen}
      />
    );
  };

  const currentPile = route.params?.pile;

  // 加载堆/册关联的项目/目标
  const loadPileLinkedPlans = useCallback(async () => {
    if (currentPile?.id) {
      const linked = await getLinkedPlansForThought(currentPile.id);
      setPileLinkedPlans(linked || []);
    } else {
      setPileLinkedPlans([]);
    }
  }, [currentPile?.id]);

  useEffect(() => { loadPileLinkedPlans(); }, [loadPileLinkedPlans]);
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent', paddingTop: insets.top }}>
      {/* 壁纸背景 — 有图片壁纸用图片+毛玻璃，否则渐变背景色 */}
      {thoughtsWallpaperUri ? (
        <>
          <Image
            source={{ uri: thoughtsWallpaperUri }}
            style={[StyleSheet.absoluteFill, { resizeMode: 'cover' }]}
          />
          <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
        </>
      ) : (
        <>
          <LinearGradient
            colors={wallpaper.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} />
        </>
      )}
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
              {currentPile ? (currentPile.type === 'book' ? '📖 ' : '') + currentPile.title : "想法"}
            </Text>
            {/* 堆/册关联的项目/目标 */}
            {currentPile && pileLinkedPlans.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginLeft: 8, gap: 4 }}>
                {pileLinkedPlans.map(p => {
                  const icon = p.type === 'goal' ? '🎯' : '📋';
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onLongPress={() => {
                        Alert.alert('取消关联', `取消与「${p.title}」的关联？`, [
                          { text: '取消', style: 'cancel' },
                          {
                            text: '确定', style: 'destructive', onPress: async () => {
                              await deleteLink(currentPile.id, String(p.id), 'plan');
                              loadPileLinkedPlans();
                            }
                          },
                        ]);
                      }}
                      style={{
                        flexDirection: 'row', alignItems: 'center',
                        paddingHorizontal: 8, paddingVertical: 3,
                        backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 10,
                      }}
                    >
                      <Text style={{ fontSize: 11, color: '#666' }}>{icon} {p.title}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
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

                <BatchOpsMenu
                  isBatchMenuVisible={isBatchMenuVisible}
                  setBatchMenuVisible={setBatchMenuVisible}
                  selectedThoughtIds={selectedThoughtIds}
                  thoughts={thoughts}
                  COLORS={COLORS}
                  onCreatePile={handleCreatePile}
                  onCreateBook={() => {
                    Alert.prompt(
                      '新建册', '请输入册名称',
                      [{ text: '取消', style: 'cancel' },
                      {
                        text: '创建', onPress: async (text) => {
                          if (!text || !text.trim()) return;
                          const validName = text.trim();
                          const pileId = await createThoughtPile(validName);
                          const idsToMove = Array.from(selectedThoughtIds);
                          await updateThoughtsParent(idsToMove, pileId);
                          await upgradePileToBook(pileId);
                          setIsSelectionMode(false);
                          setSelectedThoughtIds(new Set());
                          loadThoughts();
                          Alert.alert('已创建', `成功将 ${idsToMove.length} 个想法整理为册「${validName}」`);
                        }
                      }
                      ], 'plain-text'
                    );
                  }}
                  onMoveToModal={() => setMoveModalVisible(true)}
                  onBatchPin={handleBatchPin}
                  onBatchDelete={handleBatchDelete}
                />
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
                {/* ••• Menu Button for Pile/Book */}
                {!isSelectionMode && (
                  <PileMenuButton
                    currentPile={currentPile}
                    navigation={navigation}
                    updateThought={updateThought}
                    upgradePileToBook={upgradePileToBook}
                    downgradeBookToPile={downgradeBookToPile}
                    loadThoughts={loadThoughts}
                    setShowPilePlanPicker={setShowPilePlanPicker}
                  />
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

      <PilePlanPickerModal
        visible={showPilePlanPicker}
        onClose={() => setShowPilePlanPicker(false)}
        plans={plans}
        pileLinkedPlans={pileLinkedPlans}
        currentPileId={currentPile?.id}
        onLinkPlan={async (p) => {
          if (currentPile?.id) {
            await createLink(currentPile.id, 'thought', String(p.id), 'plan');
            await loadPileLinkedPlans();
            setShowPilePlanPicker(false);
          }
        }}
      />

      {/* 翻书动画 Overlay */}
      <BookOpenOverlay
        visible={bookOverlay.visible}
        book={bookOverlay.book}
        sourceLayout={bookOverlay.layout}
        onTransitionEnd={handleBookTransitionEnd}
        onCollapseEnd={() => setBookOverlay(prev => ({ ...prev, visible: false }))}
        mode={bookOverlay.mode}
      />
    </View>
  );
}

