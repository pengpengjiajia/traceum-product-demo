import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  ScrollView,
  Platform,
  Modal,
  Alert,
  Dimensions,
  Animated,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

import { Ionicons } from "@expo/vector-icons";

import useThoughtInput from '@shared/hooks/useThoughtInput';
import BookOpenOverlay from '../components/BookOpenOverlay';
import CardExpandOverlay from '../components/CardExpandOverlay';
import useMentionPicker from '@shared/hooks/useMentionPicker';
import { useSubmitHandler } from '@shared/hooks/useSubmitHandler';
import { usePlanNavigation } from '@shared/hooks/usePlanNavigation';
import { usePlanActions } from '@shared/hooks/usePlanActions';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
const GlassIconButton = GlassAddButton; // same component, alias for clarity
import usePlanFormState from '@shared/hooks/usePlanFormState';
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
  getOrCreateNode,
  createLink,
  deleteLink,
  deleteNode,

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
  getBoardChildren,
  getBoardGroups,
  getThoughtTree,
} from "@shared/database";
import ThoughtCard from "../components/ThoughtCard";
import ThoughtTreeView from "../components/ThoughtTreeView";
import ThoughtsModals from "../components/ThoughtsModals";
import BatchOpsMenu from "../components/BatchOpsMenu";
import usePileMenuAction from "@shared/hooks/usePileMenuAction";
import PilePlanPickerModal from "../components/PilePlanPickerModal";
import DiaryItem from "@shared/components/shared/DiaryItem";
import ContextPicker from "@shared/components/shared/ContextPicker";


import {
  SOUL_COLORS,
  CUSTOM_PALETTE_OPTIONS,
  getSoulAttribute,
  STATUS_MAP,
} from "@shared/theme/constants";
// GraphView removed — thoughts page now focuses on list view only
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
  const { wallpaper, thoughtsWallpaperUri, glassIntensity } = useWallpaper();
  const COLORS = theme.colors;

  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]); // Stores 'nodes'
  const [modalBacklinks, setModalBacklinks] = useState([]);
  const [isMoveModalVisible, setMoveModalVisible] = useState(false);
  const [isBatchMenuVisible, setBatchMenuVisible] = useState(false);

  // 白板预览（pile 内页显示）
  const [boardCards, setBoardCards] = useState([]);
  const [boardGroups, setBoardGroups] = useState([]);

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
  // loadThoughts is defined below (L367+); use ref wrapper to avoid temporal dead zone
  const loadThoughtsRef = useRef(() => { });
  const thoughtInput = useThoughtInput({
    navigation,
    loadThoughts: (...args) => loadThoughtsRef.current(...args),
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
  const [viewMode, setViewMode] = useState('card'); // 'card' | 'tree'
  const [treeData, setTreeData] = useState([]);

  // Active Link State for Editor
  const [activeLinkTitle, setActiveLinkTitle] = useState(null);

  // Modal State — Plan Form（提取到共享 Hook）
  const planForm = usePlanFormState();
  const {
    isPlanModalVisible, setIsPlanModalVisible,
    isHabitCreateModalVisible, setIsHabitCreateModalVisible,
    planType, setPlanType, planTitle, setPlanTitle,
    parentPlanId, setParentPlanId, targetValue, setTargetValue,
    planColorType, setPlanColorType, unitTemplate, setUnitTemplate,
    freqType, setFreqType, freqValue, setFreqValue,
    targetGoalType, setTargetGoalType, targetDate, setTargetDate,
    upgradeSourceHabit, setUpgradeSourceHabit,
    planStartDate, setPlanStartDate, planEndDate, setPlanEndDate,
    planContent, setPlanContent,
    isCalendarVisible, setIsCalendarVisible,
    calendarMode, setCalendarMode, calendarMonth, setCalendarMonth,
    isParentContextPickerVisible, setIsParentContextPickerVisible,
  } = planForm;

  const [heatmapMode, setHeatmapMode] = useState("year");

  // ===== 翻书动画状态 =====
  const [bookOverlay, setBookOverlay] = useState({ visible: false, book: null, layout: null, mode: 'expand' });
  const bookDataRef = useRef(null);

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

  // Pile linked plans
  const [pileLinkedPlans, setPileLinkedPlans] = useState([]);
  const [showPilePlanPicker, setShowPilePlanPicker] = useState(false);


  // Graph view removed — page always in list mode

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
    const parentId = pile ? pile.id : null;

    const data = await getAllNodes(parentId);
    setThoughts(data);

    // 树视图数据（仅根页面加载完整树）
    if (!parentId) {
      const tree = await getThoughtTree();
      setTreeData(tree);
    }

    // 白板预览数据一并加载（避免单独 useEffect 导致二次异步）
    if (pile?.id) {
      const [children, grps] = await Promise.all([
        getBoardChildren(pile.id),
        getBoardGroups(pile.id),
      ]);
      setBoardCards(children);
      setBoardGroups(grps);
    } else {
      setBoardCards([]);
      setBoardGroups([]);
    }
  }, [route.params?.pile]);
  loadThoughtsRef.current = loadThoughts;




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

  // --- 卡片展开动画状态 ---
  const [expandOverlay, setExpandOverlay] = useState({
    visible: false,
    rect: null,
    item: null,
    mode: 'expand',
  });

  const handleCardExpand = useCallback((item, layout) => {
    setExpandOverlay({ visible: true, rect: layout, item, mode: 'expand' });
  }, []);

  const handleExpandEnd = useCallback(() => {
    const item = expandOverlay.item;
    if (!item) return;
    // 展开完成 → 导航到 BioDetail（无过渡动画，由 CardExpandOverlay 代替）
    navigation.navigate('BioDetail', {
      bioItem: item,
      noAnimation: true,
      onSave: async (saved) => {
        await handleSaveFromDetail(saved);
      },
      onDelete: handleDeleteFromDetail,
    });
  }, [expandOverlay.item, navigation, handleSaveFromDetail, handleDeleteFromDetail]);

  const handleCollapseEnd = useCallback(() => {
    setExpandOverlay({ visible: false, rect: null, item: null, mode: 'expand' });
  }, []);

  // 监听导航 focus 事件 — 从 BioDetail 返回时触发收缩
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (expandOverlay.visible && expandOverlay.mode === 'expand') {
        setExpandOverlay(prev => ({ ...prev, mode: 'collapse' }));
      }
    });
    return unsubscribe;
  }, [navigation, expandOverlay.visible, expandOverlay.mode]);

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
        onCardExpand={handleCardExpand}
      />
    );
  };

  const currentPile = route.params?.pile;

  const handleMenuPress = usePileMenuAction({
    currentPile, navigation, updateThought,
    upgradePileToBook, downgradeBookToPile,
    loadThoughts, setShowPilePlanPicker,
  });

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
          <BlurView intensity={glassIntensity} tint="light" style={StyleSheet.absoluteFill} />
        </>
      ) : (
        <>
          <LinearGradient
            colors={wallpaper.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView intensity={glassIntensity} tint="light" style={StyleSheet.absoluteFill} />
        </>
      )}
      <StatusBar barStyle={theme.dark ? "light-content" : "dark-content"} />
      <View style={{ flex: 1, backgroundColor: 'transparent' }}>
        <ScrollView
          contentContainerStyle={{ padding: 12, paddingTop: 4, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
        >
              <>
              {/* ====== Header（随内容滚动） ====== */}
              <View
                style={[
                  styles.headerTop,
                  {
                    alignItems: 'center',
                    paddingBottom: 0,
                    paddingHorizontal: 0,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    backgroundColor: 'transparent',
                  },
                ]}
              >
                {/* Header Title */}
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                  {currentPile && (
                    <TouchableOpacity
                      onPress={() => navigation.goBack()}
                      style={{ marginRight: 4, padding: 4 }}
                    >
                      <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
                    </TouchableOpacity>
                  )}
                  <Text
                    style={{
                      fontSize: currentPile ? 20 : 36,
                      fontFamily: 'NotoSerifSC_700Bold',
                      color: '#1C1C1E',
                      letterSpacing: -0.5,
                      flexShrink: 1,
                    }}
                    numberOfLines={1}
                  >
                    {currentPile ? (currentPile.type === 'book' ? '📖 ' : '') + currentPile.title : '想法'}
                  </Text>
                </View>

                {/* Right Buttons */}
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {isSelectionMode && (
                    <TouchableOpacity
                      onPress={() => { setIsSelectionMode(false); setSelectedThoughtIds(new Set()); setBatchMenuVisible(false); }}
                      style={{ paddingHorizontal: 16, paddingVertical: 6, marginRight: 8, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 20 }}
                    >
                      <Text style={{ fontSize: 13, color: COLORS.primaryText }}>取消</Text>
                    </TouchableOpacity>
                  )}
                  {isSelectionMode ? (
                    <View style={{ position: 'relative', zIndex: 999 }}>
                      <TouchableOpacity
                        onPress={() => setBatchMenuVisible(!isBatchMenuVisible)}
                        style={{
                          padding: 4, backgroundColor: isBatchMenuVisible ? '#F0F0F0' : COLORS.card,
                          borderRadius: 20, width: 36, height: 36,
                          alignItems: 'center', justifyContent: 'center',
                          borderWidth: 1, borderColor: COLORS.line,
                        }}
                      >
                        <Ionicons name="ellipsis-horizontal" size={20} color={COLORS.primaryText} />
                      </TouchableOpacity>
                      <BatchOpsMenu
                        isBatchMenuVisible={isBatchMenuVisible}
                        setBatchMenuVisible={setBatchMenuVisible}
                        selectedThoughtIds={selectedThoughtIds}
                        thoughts={thoughts}
                        COLORS={COLORS}
                        onCreatePile={handleCreatePile}
                        onCreateBook={() => {
                          Alert.prompt('新建册', '请输入册名称',
                            [{ text: '取消', style: 'cancel' },
                            {
                              text: '创建', onPress: async (text) => {
                                if (!text || !text.trim()) return;
                                const validName = text.trim();
                                const pileId = await createThoughtPile(validName);
                                const idsToMove = Array.from(selectedThoughtIds);
                                await updateThoughtsParent(idsToMove, pileId);
                                await upgradePileToBook(pileId);
                                setIsSelectionMode(false); setSelectedThoughtIds(new Set()); loadThoughts();
                                Alert.alert('已创建', `成功将 ${idsToMove.length} 个想法整理为册「${validName}」`);
                              }
                            }], 'plain-text'
                          );
                        }}
                        onMoveToModal={() => setMoveModalVisible(true)}
                        onBatchPin={handleBatchPin}
                        onBatchDelete={handleBatchDelete}
                      />
                    </View>
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      {!isSelectionMode && currentPile ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <GlassIconButton
                            onPress={handleMenuPress}
                            icon="ellipsis-horizontal"
                            size={36}
                            iconSize={20}
                          />
                          <GlassIconButton
                            onPress={handleAddThought}
                            icon="add"
                            size={36}
                            iconSize={24}
                          />
                        </View>
                      ) : !isSelectionMode && !currentPile ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <GlassIconButton
                            onPress={() => {
                              setViewMode(prev => prev === 'card' ? 'tree' : 'card');
                              Haptics.selectionAsync();
                            }}
                            icon={viewMode === 'card' ? 'list-outline' : 'grid-outline'}
                            size={36}
                            iconSize={20}
                          />
                          <GlassIconButton
                            onPress={() => setSearchVisible(true)}
                            icon="search"
                            size={36}
                            iconSize={20}
                          />
                          <GlassIconButton
                            onPress={handleAddThought}
                            icon="add"
                            size={36}
                            iconSize={24}
                          />
                        </View>
                      ) : (
                        <GlassAddButton onPress={handleAddThought} size={36} />
                      )}
                    </View>
                  )}
                </View>
              </View>

              {/* 堆/册关联的项目/目标（独立行） */}
              {currentPile && pileLinkedPlans.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingBottom: 4, gap: 6 }}>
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
                          backgroundColor: 'rgba(0,0,0,0.04)', borderRadius: 10,
                        }}
                      >
                        <Text style={{ fontSize: 11, color: '#888' }}>{icon} {p.title}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Tree View */}
              {viewMode === 'tree' && !currentPile && (
                <ThoughtTreeView
                  treeData={treeData}
                  isSelectionMode={isSelectionMode}
                  selectedThoughtIds={selectedThoughtIds}
                  onPressThought={(node) => {
                    if (isSelectionMode) {
                      setSelectedThoughtIds(prev => {
                        const next = new Set(prev);
                        if (next.has(node.id)) {
                          next.delete(node.id);
                        } else {
                          next.add(node.id);
                        }
                        if (next.size === 0) setIsSelectionMode(false);
                        return next;
                      });
                    } else {
                      const item = thoughts.find(t => t.id === node.id) || node;
                      startEditing(item);
                    }
                  }}
                  onPressPile={(pile) => {
                    navigation.push('ThoughtPile', { pile });
                  }}
                  onLongPressThought={(node) => {
                    setSelectedThoughtIds(prev => {
                      const next = new Set(prev);
                      next.add(node.id);
                      return next;
                    });
                    setIsSelectionMode(true);
                  }}
                />
              )}
            </>

          {/* ── Masonry two-column layout ── */}
          {viewMode === 'card' && (() => {
            const items = thoughts;
            const leftCol = [];
            const rightCol = [];
            items.forEach((item, i) => {
              if (i % 2 === 0) leftCol.push(item);
              else rightCol.push(item);
            });
            return (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  {leftCol.map(item => (
                    <View key={item.id}>{renderThoughtOrPile(item)}</View>
                  ))}
                </View>
                <View style={{ flex: 1 }}>
                  {rightCol.map(item => (
                    <View key={item.id}>{renderThoughtOrPile(item)}</View>
                  ))}
                </View>
              </View>
            );
          })()}
        </ScrollView>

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

      {/* 卡片展开动画 Overlay */}
      <CardExpandOverlay
        visible={expandOverlay.visible}
        sourceRect={expandOverlay.rect}
        item={expandOverlay.item}
        mode={expandOverlay.mode}
        onExpandEnd={handleExpandEnd}
        onCollapseEnd={handleCollapseEnd}
      />
    </View>
  );
}

