import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  ScrollView,
  Alert,


  Animated,
} from "react-native";
import s from './ThoughtsScreen.styles';
import { useSafeAreaInsets } from "react-native-safe-area-context";

import * as Haptics from 'expo-haptics';

import { Ionicons } from "@expo/vector-icons";

import useThoughtInput from '@shared/hooks/useThoughtInput';
import BookOpenOverlay from '../components/BookOpenOverlay';


import { usePlanNavigation } from '@shared/hooks/usePlanNavigation';
import { usePlanActions } from '@shared/hooks/usePlanActions';
import useThoughtBooklets from '../hooks/useThoughtBooklets';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
const GlassIconButton = GlassAddButton; // same component, alias for clarity
import usePlanFormState from '@shared/hooks/usePlanFormState';
import {
  getDiaries,
  deleteDiary,
  updateThought,
  deleteThought,
  createLink,
  deleteLink,
  getAllNodes,
  insertPlan,
  addProject,
  getHabitLinkedItems,
  createThoughtPile,
  createThoughtBook,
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
import BatchOpsMenu from "../components/BatchOpsMenu";
import CreateBookModal from "../components/CreateBookModal";
import usePileMenuAction from "@shared/hooks/usePileMenuAction";
import PilePlanPickerModal from "../components/PilePlanPickerModal";



import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useScheduleData } from "@features/Schedule/hooks/useScheduleData";


export default function ThoughtsScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { wallpaper, thoughtsWallpaperUri, glassIntensity } = useWallpaper();
  const COLORS = theme.colors;

  const [diaries, setDiaries] = useState([]);
  const [thoughts, setThoughts] = useState([]); // Stores 'nodes'
  const [isMoveModalVisible, setMoveModalVisible] = useState(false);
  const [isBatchMenuVisible, setBatchMenuVisible] = useState(false);
  const [showCreateBookModal, setShowCreateBookModal] = useState(false);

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

  // ─── 3 本常驻册子（提取至 useThoughtBooklets hook） ───
  // 必须在 handleBookTransitionEnd 之前调用（handleBookTransitionEnd 使用 setActiveDrawerTab / loadTabContent）
  const {
    activeDrawerTab, setActiveDrawerTab,
    swipeX, swipeBackPan,
    allContainers,
    displayItems,
    loadTabContent,
    handleBookletPress,
  } = useThoughtBooklets({
    thoughts, plans, categoryBoards, isInsidePile, handleBookOpen,
  });

  const handleBookTransitionEnd = useCallback(() => {
    const data = bookDataRef.current;
    
    // Check if it's a top-drawer booklet vs a ThoughtPile
    if (data?.book && data.book.isBooklet) {
      setBookOverlay({ visible: false, book: null, layout: null, mode: 'expand' });
      // Set active tab to switch the view
      setActiveDrawerTab(prev => {
        const newTab = prev === data.book.id ? '__default__' : data.book.id;
        loadTabContent(newTab);
        return newTab;
      });
    } else {
      setBookOverlay({ visible: false, book: null, layout: null, mode: 'expand' });
      if (data?.book) {
        navigation.push('ThoughtPile', { pile: data.book, bookPosition: data.layout });
      }
    }
    bookDataRef.current = null;
  }, [navigation, loadTabContent]);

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

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", () => {
      loadDiaries();
      loadThoughts();
      loadPlans();
      loadHabitLogs();
      loadCategoryBoards();
    });
    return unsubscribe;
  }, [
    navigation,
    loadDiaries,
    loadThoughts,
    loadPlans,
    loadHabitLogs,
    loadCategoryBoards,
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
      onSave: null,
      onDelete: null,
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



  // --- Local Component For Booklet ---
  const BookletItem = ({ container, onPress }) => {
    const cardRef = useRef(null);
    const handlePress = () => {
      if (cardRef.current) {
        cardRef.current.measureInWindow((x, y, w, h) => {
          onPress(container, { x, y, width: w, height: h });
        });
      }
    };
    return (
      <TouchableOpacity
        ref={cardRef}
        onPress={handlePress}
        activeOpacity={0.8}
        style={s.bookletCard}
      >
        <View style={[s.bookletContent, { backgroundColor: container.bgColor }]}>
          {/* 左侧彩色书脊 */}
          <View style={[s.bookletSpine, { backgroundColor: container.color }]} />
          <View style={s.bookletInnerGloss} />
          <View style={s.bookletInner}>
            {/* 右上角图标 */}
            <View style={s.bookletIconWrap}>
              <Ionicons name={container.icon} size={22} color={container.textColor} style={{ opacity: 0.4 }} />
            </View>
            {/* 底部标题与副标题 */}
            <View style={s.bookletTextWrap}>
              <Text style={[s.bookletTitle, { color: container.textColor }]}>{container.title}</Text>
              <Text style={[s.bookletSub, { color: container.subColor }]}>{container.subtitle}</Text>
            </View>
            {/* 计数角标 */}
            {container.count > 0 && (
              <View style={[s.bookletBadge, { backgroundColor: container.color + '20' }]}>
                <Text style={[s.bookletBadgeText, { color: container.textColor }]}>{container.count}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };


  return (
    <View style={[s.root, { paddingTop: insets.top }]} {...swipeBackPan.panHandlers}>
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
        <Animated.View style={[s.contentWrap, { transform: [{ translateX: swipeX }] }]}>
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          scrollEventThrottle={16}
        >
          <>
            {/* ====== Header（随内容滚动） ====== */}
              <View style={s.headerRow}>
              {/* Header Title */}
                <View style={s.headerTitleWrap}>
                {currentPile ? (
                  <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    style={s.backBtn}
                  >
                    <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
                  </TouchableOpacity>
                ) : (!isInsidePile && activeDrawerTab !== '__default__') ? (
                  <TouchableOpacity
                    onPress={() => { setActiveDrawerTab('__default__'); setTabContentItems([]); }}
                    style={s.backBtn}
                  >
                    <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
                  </TouchableOpacity>
                ) : null}
                  <Text
                    style={(currentPile || (!isInsidePile && activeDrawerTab !== '__default__')) ? s.headerTitlePile : s.headerTitleRoot}
                    numberOfLines={1}
                  >
                    {currentPile
                      ? (currentPile.type === 'book' ? '📖 ' : '') + currentPile.title
                      : (!isInsidePile && activeDrawerTab !== '__default__')
                        ? (allContainers.find(c => c.id === activeDrawerTab)?.title || '想法')
                        : '想法'}
                  </Text>
                </View>

              {/* Right Buttons */}
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {isSelectionMode && (
                  <TouchableOpacity
                    onPress={() => { setIsSelectionMode(false); setSelectedThoughtIds(new Set()); setBatchMenuVisible(false); }}
                      style={s.cancelSelectBtn}
                  >
                    <Text style={[s.cancelSelectText, { color: COLORS.primaryText }]}>取消</Text>
                  </TouchableOpacity>
                )}
                {isSelectionMode ? (
                    <View style={s.batchMenuWrap}>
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
                      onCreateBook={() => setShowCreateBookModal(true)}
                      onMoveToModal={() => setMoveModalVisible(true)}
                      onBatchPin={handleBatchPin}
                      onBatchDelete={handleBatchDelete}
                    />
                  </View>
                ) : !isInsidePile && activeDrawerTab === '__default__' ? (
                  /* 书架页面：新建册 + 搜索 */
                  <View style={s.headerActions}>
                    <View style={s.iconBtnRow}>
                      <GlassIconButton
                        onPress={() => setShowCreateBookModal(true)}
                        icon="book-outline"
                        size={36}
                        iconSize={20}
                      />
                      <GlassIconButton
                        onPress={() => setSearchVisible(true)}
                        icon="search"
                        size={36}
                        iconSize={20}
                      />
                    </View>
                  </View>
                ) : (
                  <View style={s.headerActions}>
                    {!isSelectionMode && currentPile ? (
                        <View style={s.iconBtnRowSmall}>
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
                        <View style={s.iconBtnRow}>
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



            {/* ====== 册子书架 · 常驻标题下方 ====== */}
            {!isInsidePile && activeDrawerTab === '__default__' && allContainers.length > 0 && (
              <View style={s.bookshelfGrid}>
                {allContainers.map(c => (
                  <BookletItem key={c.id} container={c} onPress={handleBookletPress} />
                ))}
              </View>
            )}



            {/* 堆/册关联的项目/目标（独立行） */}
            {currentPile && pileLinkedPlans.length > 0 && (
                <View style={s.pileLinkedPlansRow}>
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
                        style={s.planTag}
                    >
                                          <Text style={s.planTagText}>{icon} {p.title}</Text>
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
            const items = displayItems;
            const leftCol = [];
            const rightCol = [];
            items.forEach((item, i) => {
              if (i % 2 === 0) leftCol.push(item);
              else rightCol.push(item);
            });
            return (
              <View style={s.masonryRow}>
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
        </ScrollView>

      </Animated.View>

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


      {/* ╢╢ 浮动添加按钮 (FAB) — 仓库页面同款 ╢╢ */}
      {activeDrawerTab !== '__default__' && (
        <TouchableOpacity
          onPress={handleAddThought}
          activeOpacity={0.8}
          style={s.fab}
        >
          <Ionicons name="add" size={28} color="#1C1C1E" />
        </TouchableOpacity>
      )}

      {/* ── 创建册 Modal ── */}
      <CreateBookModal
        visible={showCreateBookModal}
        onClose={() => setShowCreateBookModal(false)}
        onCreate={async (bookTitle, coverUri) => {
          const bookId = await createThoughtBook(bookTitle, coverUri);
          const idsToMove = Array.from(selectedThoughtIds);
          if (idsToMove.length > 0) {
            await updateThoughtsParent(idsToMove, bookId);
          }
          setIsSelectionMode(false);
          setSelectedThoughtIds(new Set());
          loadThoughts();
          Alert.alert('已创建', `册「${bookTitle}」创建成功${idsToMove.length > 0 ? `，已收录 ${idsToMove.length} 个想法` : ''}`);
        }}
      />

    </View>
  );
}

