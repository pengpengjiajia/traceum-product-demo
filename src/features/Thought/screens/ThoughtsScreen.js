import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Image,
  ScrollView,
  Alert,
} from "react-native";
import s from './ThoughtsScreen.styles';
import { SafeAreaView } from "react-native-safe-area-context";

import * as Haptics from 'expo-haptics';

import { Ionicons } from "@expo/vector-icons";

import useThoughtInput from '@shared/hooks/useThoughtInput';
import BookOpenOverlay from '../components/BookOpenOverlay';


import { usePlanNavigation } from '@shared/hooks/usePlanNavigation';
import { usePlanActions } from '@shared/hooks/usePlanActions';
import useThoughtBooklets from '../hooks/useThoughtBooklets';

import usePlanFormState from '@shared/hooks/usePlanFormState';
import {
  getDiaries,
  deleteDiary,
  updateThought,
  deleteThought,
  createManualLink,
  deleteLink,
  getAllNodes,
  insertPlan,
  addProject,
  getHabitLinkedItems,
  createThoughtPile,
  updateThoughtsParent,
  toggleThoughtPin,
  upgradePileToBook,
  downgradeBookToPile,
  getLinkedPlansForThought,
  getThoughtTree,
  getAllCategoryBoards,
} from "@shared/database";
import ThoughtCard from "../components/ThoughtCard";
import ThoughtTreeView from "../components/ThoughtTreeView";
import ThoughtsModals from "../components/ThoughtsModals";
import usePileMenuAction from "@shared/hooks/usePileMenuAction";
import PilePlanPickerModal from "../components/PilePlanPickerModal";



import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import GlassIconButton from '@shared/components/ui/GlassAddButton';
import { useScheduleData } from "@features/Schedule/hooks/useScheduleData";
import Bounceable from '@shared/components/ui/Bounceable';
import GlassEditBar, { EDIT_BAR_BTN, EDIT_BAR_DIVIDER, EDIT_BAR_TEXT } from '@shared/components/ui/GlassEditBar';
import DraggablePillRow from '@features/Home/components/DraggablePillRow';
import WarehouseHeader from '@features/Home/components/WarehouseHeader';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';





export default function ThoughtsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { wallpaper, thoughtsWallpaperUri, glassIntensity } = useWallpaper();
  const COLORS = theme.colors;
  const ac = useAdaptiveColors('thought');
  const tabBarVis = useTabBarVisibility();

  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]); // Stores 'nodes'
  const [isMoveModalVisible, setMoveModalVisible] = useState(false);
  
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
    isAddModalVisible, setIsAddModalVisible,
    startEditing,
  } = thoughtInput;


  // Selection Mode State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedThoughtIds, setSelectedThoughtIds] = useState(new Set());
  const [searchVisible, setSearchVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isDraggingCategory, setIsDraggingCategory] = useState(false);

  // 动画隐藏/显示底部系统导航栏
  useEffect(() => {
    if (isSelectionMode || searchVisible) tabBarVis?.hide();
    else tabBarVis?.show();
  }, [isSelectionMode, searchVisible, tabBarVis]);

  const [viewMode, setViewMode] = useState('card'); // 'card' | 'tree'
  const [categoryBoards, setCategoryBoards] = useState([]);
  const [treeData, setTreeData] = useState([]);

  // Modal State — Plan Form（提取到共享 Hook）
  const planForm = usePlanFormState();
  const {
    isHabitCreateModalVisible, setIsHabitCreateModalVisible,
    parentPlanId, setParentPlanId,
    upgradeSourceHabit, setUpgradeSourceHabit,
  } = planForm;


  // ===== 翻书动画状态 =====
  const [bookOverlay, setBookOverlay] = useState({ visible: false, book: null, layout: null, mode: 'expand' });
  const bookDataRef = useRef(null);

  const handleBookOpen = useCallback((book, layout) => {
    bookDataRef.current = { book, layout };
    setBookOverlay({ visible: true, book, layout, mode: 'expand' });
  }, []);

  // Plan & Project State (must be before useThoughtBooklets which needs `plans`)
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null); // For Standalone Projects
  const [isPlanDetailVisible, setIsPlanDetailVisible] = useState(false);
  const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
  const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);
  const [selectedPlanItems, setSelectedPlanItems] = useState([]); // 关联的实体

  // Schedule Data Hook (must be before useThoughtBooklets which needs `plans`)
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

  // 堆内页面判断（必须在 useThoughtBooklets 之前声明，TDZ 安全）
  const isInsidePile = !!route.params?.pile;
  const pileSourcePosition = route.params?.pilePosition || null;
  let cardAnimCounter = 0;

  // ─── 3 本常驻册子（提取至 useThoughtBooklets hook） ───
  // 必须在 handleBookTransitionEnd 之前调用（handleBookTransitionEnd 使用 setActiveDrawerTab / loadTabContent）
  const initialBookletTab = route.params?.bookletTab || null;
  const isInsideBooklet = !!initialBookletTab;
  const {
    activeDrawerTab, setActiveDrawerTab,
    allContainers,
    pillsData,
    displayItems,
    isLeafTabSelected,
    loadTabContent,
    handlePillPress,
    // 编辑模式回调（顶层）
    handlePillAdd,
    handlePillDelete,
    handlePillRename,
    handlePillReorder,
    // N级子栏
    selectionPath,
    subPillRows,
    handleSubPillPress,
    handleSubCategoryAdd,
    handleSubCategoryDelete,
    handleSubCategoryReorder,
  } = useThoughtBooklets({
    thoughts, plans, categoryBoards, isInsidePile,
    navigation, initialBookletTab,
    onDataChanged: loadThoughts,
  });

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





  const loadDiaries = useCallback(async () => {
    const data = await getDiaries();
    setDiaries(data);
  }, []);



  const loadCategoryBoards = useCallback(async () => {
    const boards = await getAllCategoryBoards();
    setCategoryBoards(boards);
  }, []);

  // ── Ref-Sync activeDrawerTab（focus 回调闭包安全） ──
  const activeDrawerTabRef = useRef(activeDrawerTab);
  activeDrawerTabRef.current = activeDrawerTab;

  const lastFocusRef = useRef(0);
  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      // 节流：3s 内不重复全量加载（防 Tab 快速切换抖动）
      const now = Date.now();
      if (now - lastFocusRef.current < 3000) return;
      lastFocusRef.current = now;

      Promise.all([
        loadDiaries(),
        loadThoughts(),
        loadPlans(),
        loadHabitLogs(),
        loadCategoryBoards(),
      ]);
      // 刷新当前分类标签下的内容（否则从编辑器返回后新想法不会出现）
      const currentTab = activeDrawerTabRef.current;
      if (currentTab && currentTab !== '__all__') {
        loadTabContent(currentTab);
      }
    });
    return unsubscribe;
  }, [
    navigation,
    loadDiaries,
    loadThoughts,
    loadPlans,
    loadHabitLogs,
    loadCategoryBoards,
    loadTabContent,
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

    if (!parentId) {
      try {
        const { db } = require('@shared/database/core');

        // === 诊断：查看 ALL categories（不限 domain） ===
        const allCats = await db.getAllAsync(`SELECT id, title, domain, parent_id FROM categories`);
        console.log('[DIAG] ALL categories=', allCats.length, allCats.map(c => ({ id: c.id, title: c.title, domain: c.domain, parent_id: c.parent_id })));

        // === 核心修复：找到 parent_id='__all__' 但不是有效想法子分类的幽灵分类 ===
        // 这些是被 UI 删除但未从 DB 清理的分类
        const ghostCats = await db.getAllAsync(
          `SELECT id, title FROM categories WHERE parent_id = '__all__'`
        );
        if (ghostCats.length > 0) {
          console.log('[GHOST] 发现 __all__ 子分类=', ghostCats.map(c => c.title));
          for (const gc of ghostCats) {
            // 将指向此分类的想法释放到根级
            const moved = await db.runAsync(
              `UPDATE thoughts SET parent_id = NULL WHERE parent_id = ?`, gc.id
            );
            console.log(`[FIX] 分类 "${gc.title}" (${gc.id}): 释放 ${moved?.changes} 条想法`);
            // 删除幽灵分类
            await db.runAsync(`DELETE FROM categories WHERE id = ?`, gc.id);
            console.log(`[FIX] 已删除幽灵分类 "${gc.title}"`);
          }
        }

        // === 修复 board 不该有分类 parent_id ===
        const fix2 = await db.runAsync(
          `UPDATE thoughts SET parent_id = NULL
           WHERE type = 'board'
             AND parent_id IS NOT NULL
             AND parent_id != ''
             AND parent_id IN (SELECT id FROM categories)`
        );
        if (fix2?.changes > 0) console.log('[FIX2] board 归位=', fix2.changes);

        const rootCount = await db.getFirstAsync(
          `SELECT COUNT(*) as cnt FROM thoughts WHERE (parent_id IS NULL OR parent_id = '') AND deleted_at IS NULL`
        );
        console.log('[DIAG-AFTER] root level 想法数=', rootCount?.cnt);

      } catch (e) {
        console.warn('fixOrphanedThoughts:', e);
      }
    }

    const data = await getAllNodes(parentId);
    setThoughts(data);

    // 树视图数据（仅根页面加载完整树）
    if (!parentId) {
      const tree = await getThoughtTree();
      setTreeData(tree);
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

            // 3. Reset UI — 保持选择模式，仅清空选中项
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
    // 判断当前分类上下文：自定义分类 → 传 parentId，系统标签 → 不传
    const isSystemTab = !activeDrawerTab || activeDrawerTab === '__all__';
    const isBuiltinPile = currentPile; // 堆内页面由 pile.id 控制 parent
    const parentId = isSystemTab ? null
      : isBuiltinPile ? currentPile.id
      : activeDrawerTab;

    navigation.navigate("BioDetail", {
      bioItem: null,
      onSave: null,
      onDelete: null,
      defaultParentId: parentId,
    });
  };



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
            // 保持选择模式，仅清空选中项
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

      // 保持选择模式，仅清空选中项
      setSelectedThoughtIds(new Set());
      
      loadThoughts();

      if (hasDiary) {
        Alert.alert("部分操作成功", "日记暂不支持置顶，仅处理了想法。");
      }
    } catch (e) {
      console.error("Pin failed:", e);
      Alert.alert("操作失败", "出了点小问题，再试一次？");
    }
  };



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

  const { handleMentionClick } = usePlanNavigation({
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
        setIsEditing={setIsEditing}
        startEditing={startEditing}
        navigation={navigation}
        pileSourcePosition={pileSourcePosition}
        enterAnimIndex={animIndex}
        onBookOpen={handleBookOpen}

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




  // ── 编辑栏状态（提取 IIFE → useMemo 避免每帧重算） ──
  const editBarPinLabel = useMemo(() => {
    const selectedItems = Array.from(selectedThoughtIds)
      .map((id) => thoughts.find((t) => t.id === id))
      .filter(Boolean);
    return selectedItems.length > 0 && selectedItems.every((t) => t.is_pinned === 1);
  }, [selectedThoughtIds, thoughts]);

  return (
    <SafeAreaView edges={["top"]} style={s.root}>
      {/* 壁纸背景 — 有图片壁纸用图片+毛玻璃，否则渐变背景色 */}
      {thoughtsWallpaperUri ? (
        <>
          <Image
            source={{ uri: thoughtsWallpaperUri }}
            style={[StyleSheet.absoluteFill, s.wallpaperImage]}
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
        <View style={s.contentWrap}>
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!isDraggingCategory}
          scrollEventThrottle={16}
        >
          <View>
            {/* ====== Header ====== */}
            {!currentPile && !isInsideBooklet ? (
              /* 根视图：复用 WarehouseHeader（编辑 ✓ + 搜索） — 编辑模式下也保持显示 */
              <WarehouseHeader
                title="想法"
                page="thought"
                onSearch={() => setSearchVisible(true)}
                isEditing={isEditing}
                onToggleEdit={() => {
                  setIsEditing(prev => {
                    const next = !prev;
                    if (next) {
                      setIsSelectionMode(true);
                    } else {
                      setIsSelectionMode(false);
                      setSelectedThoughtIds(new Set());
                    }
                    return next;
                  });
                }}
              />
            ) : (
              <View style={[s.headerRow, { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 }]}>
                <View style={s.headerTitleWrap}>
                  {(currentPile || isInsideBooklet) && (
                    <Bounceable onPress={() => navigation.goBack()} style={s.backBtn}>
                      <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
                    </Bounceable>
                  )}
                  <Text
                    style={(currentPile || isInsideBooklet) ? s.headerTitlePile : s.headerTitleRoot}
                    numberOfLines={1}
                  >
                    {currentPile
                      ? (currentPile.type === 'book' ? '📖 ' : '') + currentPile.title
                      : isInsideBooklet
                        ? (route.params?.bookletTitle || '想法')
                        : '想法'}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {currentPile ? (
                    <Bounceable
                      onPress={() => navigation.navigate({ name: 'Whiteboard', params: { board: currentPile }, key: `wb_${currentPile.id}` })}
                      scaleTo={0.85}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name="easel-outline" size={24} color={COLORS.primaryText} />
                    </Bounceable>
                  ) : (
                    <View style={s.iconBtnRowSmall} />
                  )}
                </View>
              </View>
            )}



            {/* ====== 胶囊分类导航（复用仓库 DraggablePillRow） ====== */}
            {!isInsidePile && !currentPile && pillsData.length > 0 && (
              <View style={{ paddingBottom: 10, backgroundColor: 'transparent', zIndex: 10, overflow: 'visible' }}>
                <DraggablePillRow
                  pills={pillsData}
                  activeId={activeDrawerTab}
                  onPress={handlePillPress}
                  onReorder={handlePillReorder}
                  isEditing={isEditing}
                  onDelete={handlePillDelete}
                  onAdd={(isEditing && selectionPath.length === 0) ? handlePillAdd : undefined}
                  onRename={handlePillRename}
                  onDragStart={() => setIsDraggingCategory(true)}
                  onDragEnd={() => setIsDraggingCategory(false)}
                  page="thought"
                />
                {/* N 级子栏行（与仓库完全一致） */}
                {subPillRows
                  .filter(({ pills }) => isEditing || pills.length > 0)
                  .map(({ level, pills, selectedId, parentIdForAdd, isAddLevel }) => (
                  <View key={`sub_row_${level}`}>
                    <DraggablePillRow
                      pills={pills}
                      activeId={selectedId}
                      onPress={(id) => handleSubPillPress(level, id)}
                      onReorder={(orderedIds) => handleSubCategoryReorder(orderedIds)}
                      isEditing={isEditing}
                      onDelete={(id) => {
                        const pill = pills.find(p => String(p.id) === String(id));
                        if (pill) {
                          Alert.alert('确认删除', `删除子栏「${pill.label}」及其所有内容？此操作不可恢复。`, [
                            { text: '取消', style: 'cancel' },
                            { text: '删除', style: 'destructive', onPress: () => handleSubCategoryDelete(id) },
                          ]);
                        }
                      }}
                      onAdd={(isEditing && isAddLevel) ? () => {
                        Alert.prompt('新增子栏', '请输入子栏名称：', [
                          { text: '取消', style: 'cancel' },
                          {
                            text: '确定', onPress: (name) => {
                              if (name && name.trim()) {
                                handleSubCategoryAdd(parentIdForAdd, name.trim());
                              }
                            }
                          },
                        ], 'plain-text', '');
                      } : undefined}
                      onRename={handlePillRename}
                      onDragStart={() => setIsDraggingCategory(true)}
                      onDragEnd={() => setIsDraggingCategory(false)}
                      page="thought"
                      style={{ marginTop: 4 }}
                    />
                  </View>
                ))}

              </View>
            )}



            {/* 堆/册关联的项目/目标（独立行） */}
            {currentPile && pileLinkedPlans.length > 0 && (
                <View style={s.pileLinkedPlansRow}>
                {pileLinkedPlans.map(p => {
                  const icon = p.type === 'goal' ? '🎯' : '📋';
                  return (
                    <Bounceable
                      key={p.id}
                      onLongPress={() => {
                        Alert.alert('取消关联', `取消与「${p.title}」的关联？`, [
                          { text: '取消', style: 'cancel' },
                          {
                            text: '确定', style: 'destructive', onPress: async () => {
                              await deleteLink(currentPile.id, String(p.id), p.type);
                              loadPileLinkedPlans();
                            }
                          },
                        ]);
                      }}
                        style={s.planTag}
                    >
                                          <Text style={s.planTagText}>{icon} {p.title}</Text>
                    </Bounceable>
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
                      // 不自动退出选择模式 — 仅主动点 ✓ 才退出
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
                  setIsEditing(true);
                }}
              />
            )}

            {/* ── Masonry two-column layout ── */}
            {viewMode === 'card' && (() => {
              const items = displayItems;
              const leftCol = [];
              const rightCol = [];
              items.forEach((item, i) => {
                if (i % 2 === 0) leftCol.push(item);
                else rightCol.push(item);
              });
              return (
                <View style={[s.masonryRow, { paddingHorizontal: 12 }]}>
                  <View style={s.masonryCol}>
                    {leftCol.map(item => (
                      <View key={item.id}>{renderThoughtOrPile(item)}</View>
                    ))}
                  </View>
                  <View style={s.masonryCol}>
                    {rightCol.map(item => (
                      <View key={item.id}>{renderThoughtOrPile(item)}</View>
                    ))}
                  </View>
                </View>
              );
            })()}
          </View>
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
            await createManualLink(currentPile.id, 'thought', String(p.id), p.type);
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


      {/* ╢╢ 浮动添加按钮 (FAB) — 仅「非编辑模式且叶子分类选中」时可见（铁律） ╢╢ */}
      {!isSelectionMode && !isEditing && isLeafTabSelected && (
        <GlassIconButton
          onPress={handleAddThought}
          icon="add"
          size={52}
          iconSize={28}
          style={s.fabShadow}
        />
      )}

    
      {/* ╢╢ 底部编辑聚合栏 (对齐仓库页) ╢╢ */}
      <GlassEditBar isVisible={isSelectionMode}>
        <Bounceable 
          disabled={selectedThoughtIds.size === 0}
          onPress={() => { if(selectedThoughtIds.size > 0) handleBatchPin(!editBarPinLabel) }} 
          scaleTo={0.9} 
          contentStyle={[EDIT_BAR_BTN, { opacity: selectedThoughtIds.size === 0 ? 0.4 : 1 }]}
        >
          <Ionicons name="pin" size={22} color={COLORS.primaryText} />
          <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>{editBarPinLabel ? '取消' : '置顶'}</Text>
        </Bounceable>

        <View style={EDIT_BAR_DIVIDER} />

        <Bounceable 
          disabled={selectedThoughtIds.size === 0}
          onPress={() => { if(selectedThoughtIds.size > 0) setMoveModalVisible(true) }} 
          scaleTo={0.9} 
          contentStyle={[EDIT_BAR_BTN, { opacity: selectedThoughtIds.size === 0 ? 0.4 : 1 }]}
        >
          <Ionicons name="folder-open-outline" size={21} color={COLORS.primaryText} />
          <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>移动</Text>
        </Bounceable>

        <View style={EDIT_BAR_DIVIDER} />

        <Bounceable 
          disabled={selectedThoughtIds.size < 2}
          onPress={() => { if(selectedThoughtIds.size >= 2) handleCreatePile() }} 
          scaleTo={0.9} 
          contentStyle={[EDIT_BAR_BTN, { opacity: selectedThoughtIds.size < 2 ? 0.4 : 1 }]}
        >
          <Ionicons name="layers-outline" size={22} color={COLORS.primaryText} />
          <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>组合</Text>
        </Bounceable>

        <View style={EDIT_BAR_DIVIDER} />

        <Bounceable 
          disabled={selectedThoughtIds.size === 0}
          onPress={() => { if(selectedThoughtIds.size > 0) handleBatchDelete() }} 
          scaleTo={0.9} 
          contentStyle={[EDIT_BAR_BTN, { opacity: selectedThoughtIds.size === 0 ? 0.4 : 1 }]}
        >
          <Ionicons name="trash-outline" size={22} color={COLORS.primaryText} />
          <Text style={[EDIT_BAR_TEXT, { color: COLORS.primaryText }]}>删除</Text>
        </Bounceable>
      </GlassEditBar>

    </SafeAreaView>
  );
}

