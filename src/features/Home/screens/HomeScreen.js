/**
 * HomeScreen — 仓库主页
 *
 * 【操作流 — 正常模式】
 *   单击未选中 pill     → 选中该分类 (selectAtLevel)，显示子栏行
 *   单击已选中 pill     → 进入该分类的白板 (getOrCreateCategoryBoard → navigate)
 *   单击「未分类」pill  → 回到未分类视图 (selectionPath = [])
 *   长按 pill           → 锁定拖动排序
 *   单击实体卡片        → 进入实体详情 (navigate AddItem)
 *   长按实体卡片        → 启动拖拽分类 (仅未分类视图)
 *
 * 【操作流 — 编辑模式】
 *   单击未选中 pill     → 选中（同正常模式）
 *   单击已选中 pill     → 取消选择 (deselectAtLevel)
 *   点击 + 按钮         → 根据 selectionPath 深度：
 *     selectionPath=[]        → 新增一级分类 (handleAddCategoryPress，默认名)
 *     selectionPath=[id]      → Alert.prompt → 新增二级子栏 (handleSubCategoryAdd)
 *     selectionPath=[id,id2]  → Alert.prompt → 新增三级子栏
 *   点击红色 ✕           → Alert 确认 → 删除分类/子栏及其所有实体
 *
 * 【+ 按钮位置规则】（仅编辑模式）
 *   整个页面只有一个 +，位置跟随「最深选中层的下一行」
 *   selectionPath.length === 0 → 一级行末尾
 *   selectionPath.length === N → 第 N+1 行末尾
 *
 * 【实体显示】→ 见 useHomeData.js 头部注释
 *
 * 【FAB（右下角大+）】
 *   始终显示，点击 → navigate AddItem，categoryId = 最深选中分类 id
 *
 * 【视觉规范】→ 参照 ui-design.md
 *   选中 pill: 紫色背景 (#6C5CE7) + 同色光晕 + 白色文字
 *   子栏 pill: 与一级 pill 相同样式，弹簧缩放触控反馈
 */
import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  Dimensions,
  ScrollView,
  Animated,
  Alert,
} from "react-native";
import { Image } from 'expo-image';
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import SearchOverlay from "@shared/components/ui/SearchOverlay";
import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import styles from "./HomeScreen.styles";
import WarehouseHeader from "../components/WarehouseHeader";
import DraggablePillRow from "../components/DraggablePillRow";
import HomeModals from "../components/HomeModals";
import { renderItemCardFactory } from "../components/ItemCard";
import { moveItem, getOrCreateCategoryBoard, getOrCreateUncategorizedBoard, createStack } from "@shared/database";

import { useDrawer } from "../hooks/useDrawer";
import { useHomeData } from "../hooks/useHomeData";
import { useCategoryOps } from "../hooks/useCategoryOps";
import Bounceable from '@shared/components/ui/Bounceable';

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ── 固定的卡片尺寸 (只保留瀑布流) ──
const CARD_COLUMNS = 3;
const CARD_GAP = 8;
const CARD_PADDING = 20;
const CARD_WIDTH = (SCREEN_WIDTH - CARD_PADDING * 2 - CARD_GAP * 2) / CARD_COLUMNS;

const CARD_DIMENSIONS = {
  cardWidth: CARD_WIDTH,
  imageRadius: 18,
};

// ── 固定样式对象（避免内联对象每帧创建新引用） ──
const COLUMN_WRAPPER = { paddingHorizontal: CARD_PADDING, marginBottom: 8, gap: CARD_GAP };
const CONTENT_CONTAINER = { paddingBottom: 120 };
const EMPTY_LIST_STYLE = { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 60 };
const FILTER_CONTAINER = { paddingBottom: 10, backgroundColor: "transparent", zIndex: 10, overflow: 'visible' };
const SUB_FILTER_CONTENT = { paddingHorizontal: 20, paddingBottom: 4 };
const FAB_STYLE = {
  position: 'absolute', bottom: 90, right: 20,
  width: 52, height: 52, borderRadius: 26,
  backgroundColor: 'rgba(255,255,255,0.9)',
  justifyContent: 'center', alignItems: 'center',
  shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12, shadowRadius: 12, elevation: 6,
  borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.6)',
};
const DRAG_GHOST_BASE = {
  position: 'absolute',
  width: 100, height: 100,
  borderRadius: 20, overflow: 'hidden',
  shadowColor: '#000', shadowOffset: { width: 0, height: 12 },
  shadowOpacity: 0.35, shadowRadius: 20, elevation: 25,
};
const EDIT_BAR_STYLE = {
  position: 'absolute', bottom: 80, left: 16, right: 16,
  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
  backgroundColor: '#FFF', paddingVertical: 14,
  borderRadius: 20,
  shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
  shadowOpacity: 0.08, shadowRadius: 16, elevation: 8,
};
const EDIT_BAR_BTN = { alignItems: 'center', paddingHorizontal: 20 };
const EDIT_BAR_DIVIDER = { width: 1, height: 28, backgroundColor: '#E5E5EA' };
const EDIT_BAR_TEXT = { fontSize: 12, fontWeight: '600', marginTop: 2 };
const GHOST_INNER = {
  width: '100%', height: '100%',
  backgroundColor: '#F0EDE8',
  justifyContent: 'center', alignItems: 'center',
};

// ── 次栏胶囊样式（编辑/正常模式复用） ──
const SUB_FILTER_WRAP = {
  flexDirection: 'row', flexWrap: 'wrap', gap: 10,
  paddingHorizontal: 20, paddingBottom: 8,
};
const SUB_PILL_WRAPPER = { position: 'relative' };
const SUB_NORMAL_PILL_WRAPPER = { flexDirection: 'row', alignItems: 'center', marginRight: 20, overflow: 'visible' };
const SUB_PILL_BASE = {
  paddingHorizontal: 14, paddingVertical: 6,
  borderRadius: 16,
  backgroundColor: 'rgba(255, 255, 255, 0.55)',
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: 'rgba(0, 0, 0, 0.08)',
  shadowColor: '#002B5B',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.06,
  shadowRadius: 4,
  elevation: 1,
};
const SUB_PILL_ACTIVE = {
  backgroundColor: '#6C5CE7', borderColor: 'rgba(108, 92, 231, 0.3)',
  shadowColor: '#6C5CE7', shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0.45, shadowRadius: 16, elevation: 6,
};
const SUB_PILL_TEXT_BASE = { fontSize: 13, fontWeight: '600', color: '#7B8A92' };
const SUB_PILL_TEXT_ACTIVE = { color: '#FFFFFF', fontWeight: '700' };
const SUB_DELETE_BADGE = {
  position: 'absolute', top: -5, right: -4, zIndex: 10,
  backgroundColor: '#4F46E5', borderRadius: 8,
  width: 18, height: 18, alignItems: 'center', justifyContent: 'center',
  shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.15, shadowRadius: 3, elevation: 2,
};
const SUB_ADD_BTN = {
  height: 32, paddingHorizontal: 12,
  justifyContent: 'center', alignItems: 'center', borderRadius: 16,
};

// ── 静态组件 ──
const EmptyList = React.memo(() => (
  <View style={EMPTY_LIST_STYLE}>
    <Text style={{ color: '#999', fontSize: 14 }}>没有符合条件的实体</Text>
  </View>
));
EmptyList.displayName = 'EmptyList';

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const { wallpaper, warehouseWallpaperUri, glassIntensity } = useWallpaper();
  const COLORS = theme.colors;
  const ac = useAdaptiveColors('warehouse');
  const isDarkBg = ac.isDark; // backward compat for renderItemCardFactory

  // --- Core Hooks ---
  const drawer = useDrawer();
  const homeData = useHomeData(navigation);
  const ops = useCategoryOps({
    categories: homeData.categories,
    loadData: homeData.loadData,
    navigation,
  });

  // --- Search ---
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchFilter, setSearchFilter] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState(new Set());

  // 退出编辑模式时清空选中
  const handleToggleEdit = useCallback(() => {
    setIsEditing(e => {
      if (e) setSelectedItemIds(new Set()); // 退出时清空
      return !e;
    });
  }, []);

  const handleToggleSelectItem = useCallback((itemId) => {
    setSelectedItemIds(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      // 同步更新 ref，避免 ItemCard 渲染时读到旧值（useEffect 晚于渲染）
      selectedIdsRef.current = next;
      return next;
    });
  }, []);

  // --- Drag-to-Categorize (ref-sync for gesture callbacks) ---
  const dragItemRef = useRef(null);
  const isDraggingRef = useRef(false);
  const dragPan = useRef(new Animated.ValueXY()).current;
  const dragScale = useRef(new Animated.Value(0)).current;
  const [isDragging, setIsDragging] = useState(false);
  const [dragGhost, setDragGhost] = useState(null);
  const tabLayouts = useRef({});

  // Ref-Sync pattern (铁律) — keep refs in sync with state
  useEffect(() => { isDraggingRef.current = isDragging; }, [isDragging]);


  const findTabAtPosition = useCallback((px, py) => {
    for (const [name, layout] of Object.entries(tabLayouts.current)) {
      if (name === 'All') continue;
      if (px >= layout.x && px <= layout.x + layout.w &&
        py >= layout.y && py <= layout.y + layout.h) {
        return name;
      }
    }
    return null;
  }, []);

  const startDrag = useCallback((item, pageX, pageY) => {
    dragItemRef.current = item;
    dragPan.setValue({ x: pageX - 50, y: pageY - 50 });
    dragScale.setValue(0);
    setDragGhost(item);
    setIsDragging(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Animated.spring(dragScale, {
      toValue: 1, useNativeDriver: true,
      speed: 20, bounciness: 4,
    }).start();
  }, [dragPan, dragScale]);

  const moveDrag = useCallback((pageX, pageY) => {
    dragPan.setValue({ x: pageX - 50, y: pageY - 50 });
    const tab = findTabAtPosition(pageX, pageY);
  }, [findTabAtPosition, dragPan]);

  // Ref-Sync for endDrag (categories/loadData captured via ref)
  const categoriesRef = useRef(homeData.categories);
  const loadDataRef = useRef(homeData.loadData);
  useEffect(() => { categoriesRef.current = homeData.categories; }, [homeData.categories]);
  useEffect(() => { loadDataRef.current = homeData.loadData; }, [homeData.loadData]);

  const endDrag = useCallback(async (pageX, pageY) => {
    const tab = findTabAtPosition(pageX, pageY);
    if (tab && dragItemRef.current) {
      const targetCat = categoriesRef.current.find(c => c.title === tab);
      if (targetCat) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await moveItem(dragItemRef.current.id, targetCat.id);
        loadDataRef.current();
      }
    }
    Animated.timing(dragScale, {
      toValue: 0, duration: 200, useNativeDriver: true,
    }).start(() => {
      setIsDragging(false);
      setDragGhost(null);
      dragItemRef.current = null;
    });
  }, [findTabAtPosition, dragScale]);

  // --- Ref-Sync for selection (perf: avoids re-creating renderItemCard on every tap) ---
  const selectedIdsRef = useRef(selectedItemIds);
  const onToggleSelectRef = useRef(handleToggleSelectItem);
  useEffect(() => { selectedIdsRef.current = selectedItemIds; }, [selectedItemIds]);
  useEffect(() => { onToggleSelectRef.current = handleToggleSelectItem; }, [handleToggleSelectItem]);

  // --- Render Factories (stable cardDimensions) ---
  const renderItemCard = useCallback(
    renderItemCardFactory({
      navigation, handleSaveItem: ops.handleSaveItem,
      handleDeleteItem: ops.handleDeleteItem,
      handleSaveStack: ops.handleSaveStack,
      cardDimensions: CARD_DIMENSIONS,
      isEditing, selectedIdsRef, onToggleSelectRef, isDarkBg,
    }),
    [navigation, ops.handleSaveItem, ops.handleDeleteItem, ops.handleSaveStack, isEditing, isDarkBg],
  );

  const masonryRenderItem = useCallback(
    ({ item }) => {
      const card = renderItemCard(item, item.parentCategoryId);
      // 编辑模式 or 已选中子栏时不需要长按拖拽
      if (isEditing || homeData.selectionPath.length > 0) return card;
      return (
        <Bounceable
         
          onLongPress={(e) => {
            const { pageX, pageY } = e.nativeEvent;
            startDrag(item, pageX, pageY);
          }}
          delayLongPress={300}
        >
          {card}
        </Bounceable>
      );
    },
    [renderItemCard, homeData.selectionPath, startDrag, isEditing],
  );

  // --- Memoized pills data for first row ---
  const pillsData = useMemo(() => [
    { id: '__all__', label: '未分类' },
    ...homeData.categories
      .filter(c => c.title !== '未分类')
      .map(c => ({ id: c.id, label: c.title, color_type: c.color_type })),
  ], [homeData.categories]);

  const activePillId = useMemo(() => {
    if (homeData.selectionPath.length === 0) return '__all__';
    return homeData.selectionPath[0];
  }, [homeData.selectionPath]);

  const handlePillPress = useCallback(async (id) => {
    // 再次点击已选中 pill
    if (id === activePillId) {
      if (isEditing) {
        if (id !== '__all__') homeData.deselectAtLevel(0);
      } else {
        // 双击打开白板
        if (id === '__all__') {
          const board = await getOrCreateUncategorizedBoard();
          if (board) navigation.navigate({ name: 'Whiteboard', params: { board, categoryId: '__uncategorized__' }, key: `wb_uncategorized` });
        } else {
          const cat = homeData.categories.find(c => String(c.id) === String(id));
          if (cat) {
            const board = await getOrCreateCategoryBoard(cat.id, cat.title);
            if (board) navigation.navigate({ name: 'Whiteboard', params: { board, categoryId: cat.id }, key: `wb_${cat.id}` });
          }
        }
      }
      return;
    }
    if (id === '__all__') {
      homeData.setSelectionPath([]);
    } else {
      homeData.selectAtLevel(0, id);
    }
  }, [homeData.categories, homeData.selectAtLevel, homeData.deselectAtLevel, homeData.setSelectionPath, activePillId, isEditing, navigation]);

  const handlePillReorder = useCallback(async (orderedIds) => {
    const realIds = orderedIds.filter(id => id !== '__all__');
    await ops.handleSubCategoryReorder(realIds);
  }, [ops.handleSubCategoryReorder]);

  // --- Stable edit callbacks using Ref-Sync ---
  const categoriesEditRef = useRef(homeData.categories);
  const opsRef = useRef(ops);
  useEffect(() => { categoriesEditRef.current = homeData.categories; }, [homeData.categories]);
  useEffect(() => { opsRef.current = ops; }, [ops]);

  const handlePillDelete = useCallback((id) => {
    if (id === '__all__') return;
    const cat = categoriesEditRef.current.find(c => c.id === id);
    if (cat) opsRef.current.handleDeleteCategory(cat.id);
  }, []);

  const handlePillAdd = useCallback(() => {
    opsRef.current.handleAddCategoryPress();
  }, []);

  const handlePillRename = useCallback((id, newTitle) => {
    if (id === '__all__') return;
    opsRef.current.handleUpdateCategoryTitle(id, newTitle);
  }, []);

  // --- N 级子栏操作 ---
  // 使用 setSelectionPath(prev => ...) 代替 selectionPathRef，
  // prev 由 React 保证为最新值，消除快速双击时的 stale ref 竞态
  const handleSubPillPress = useCallback((level, pillId) => {
    homeData.setSelectionPath(prev => {
      if (prev.length > level && String(prev[level]) === String(pillId)) {
        // 再次点击已选中子栏 → 取消选中
        return prev.slice(0, level);
      } else {
        // 选中子栏（截断到当前层级，再追加新选中 id）
        const newPath = prev.slice(0, level);
        newPath.push(String(pillId));
        return newPath;
      }
    });
  }, [homeData.setSelectionPath]);

  const handleSubPillDelete = useCallback((pillId, pillTitle) => {
    Alert.alert('确认删除', `删除子栏「${pillTitle}」及其所有内容？此操作不可恢复。`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => opsRef.current.handleSubCategoryDelete(pillId) },
    ]);
  }, []);

  const handleSubPillAdd = useCallback((parentId) => {
    Alert.prompt('新增子栏', '请输入子栏名称：', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定', onPress: (name) => {
          if (name && name.trim()) {
            opsRef.current.handleSubCategoryAdd(parentId, name.trim());
          }
        }
      },
    ], 'plain-text', '');
  }, []);

  // --- Sub-pill tactile bounce ---
  const subPressScales = useRef({});
  const getSubPressScale = useCallback((key) => {
    if (!subPressScales.current[key]) {
      subPressScales.current[key] = new Animated.Value(1);
    }
    return subPressScales.current[key];
  }, []);
  const subPressIn = useCallback((key) => {
    try { Haptics.selectionAsync(); } catch (e) { }
    Animated.spring(getSubPressScale(key), {
      toValue: 0.92, useNativeDriver: true, speed: 40, bounciness: 0,
    }).start();
  }, [getSubPressScale]);
  const subPressOut = useCallback((key) => {
    Animated.spring(getSubPressScale(key), {
      toValue: 1, useNativeDriver: true, speed: 24, bounciness: 4,
    }).start();
  }, [getSubPressScale]);

  // --- N 级子行数据 ---
  const subPillRows = useMemo(() => {
    const rows = [];
    for (let level = 1; level < homeData.pillRows.length; level++) {
      const pillsAtLevel = homeData.pillRows[level];
      const selectedIdAtLevel = homeData.selectionPath[level];
      const parentIdForAdd = homeData.selectionPath[level - 1];
      const isAddLevel = level === homeData.selectionPath.length;
      rows.push({
        level,
        pills: pillsAtLevel.map(c => ({ id: c.id, label: c.title, color_type: c.color_type })),
        selectedId: selectedIdAtLevel,
        parentIdForAdd,
        isAddLevel
      });
    }

    // 最深选中节点没有 children → 显示空行 + 按钮（仅编辑模式有意义）
    if (homeData.selectionPath.length > 0) {
      const deepestLevel = homeData.pillRows.length;
      if (deepestLevel === homeData.selectionPath.length) {
        const parentId = homeData.selectionPath[homeData.selectionPath.length - 1];
        rows.push({ level: deepestLevel, pills: [], selectedId: undefined, parentIdForAdd: parentId, isAddLevel: true });
      }
    }

    return rows;
  }, [homeData.pillRows, homeData.selectionPath]);

  // --- Memoized FlatList header ---
  const listHeader = useMemo(() => (
    <View>
      <WarehouseHeader
        onSearch={() => setSearchVisible(true)}
        isEditing={isEditing}
        onToggleEdit={handleToggleEdit}
      />
      <View style={FILTER_CONTAINER}>
        <DraggablePillRow
          pills={pillsData}
          activeId={activePillId}
          onPress={handlePillPress}
          onReorder={handlePillReorder}
          isEditing={isEditing}
          onDelete={handlePillDelete}
          onAdd={homeData.selectionPath.length === 0 ? handlePillAdd : undefined}
          onRename={handlePillRename}
          page="warehouse"
        />
        {/* N 级子栏行 */}
        {subPillRows.map(({ level, pills, selectedId, parentIdForAdd, isAddLevel }) => (
          <View key={`sub_row_${level}`}>
            <DraggablePillRow
              pills={pills}
              activeId={selectedId}
              onPress={(id) => handleSubPillPress(level, id)}
              onReorder={(orderedIds) => opsRef.current.handleSubCategoryReorder(orderedIds)}
              isEditing={isEditing}
              onDelete={(id) => {
                const pill = pills.find(p => String(p.id) === String(id));
                if (pill) handleSubPillDelete(id, pill.label);
              }}
              onAdd={isAddLevel ? () => handleSubPillAdd(parentIdForAdd) : undefined}
              onRename={handlePillRename}
              page="warehouse"
              style={{ marginTop: 4 }}
            />
          </View>
        ))}
      </View>
    </View>
  ), [pillsData, activePillId, handlePillPress, handlePillReorder,
    subPillRows, homeData.selectionPath, isEditing,
    handlePillDelete, handlePillAdd, handlePillRename,
    handleSubPillPress, handleSubPillDelete, handleSubPillAdd,
    getSubPressScale, subPressIn, subPressOut]);

  // --- FAB handler ---
  const handleFabPress = useCallback(() => {
    const selected = homeData.selectedCategory;
    // 未分类 → targetCatId = null
    const targetCatId = selected?.id || null;
    const targetCatTitle = selected?.title || '未分类';

    // 非叶子分类（有子栏）不允许直接添加实体
    if (selected && selected.children && selected.children.length > 0) {
      Alert.alert('提示', '请先选择一个子栏再添加实体');
      return;
    }

    navigation.navigate('AddItem', {
      categoryId: targetCatId,
      categoryTitle: targetCatTitle,
      onSave: (newItem) => ops.handleSaveItem(targetCatId, newItem),
    });
  }, [homeData.selectedCategory, ops.handleSaveItem, navigation]);

  // --- Responder handlers (Ref-Sync) ---
  const handleResponderMove = useCallback((e) => {
    if (isDraggingRef.current) moveDrag(e.nativeEvent.pageX, e.nativeEvent.pageY);
  }, [moveDrag]);

  const handleResponderRelease = useCallback((e) => {
    if (isDraggingRef.current) endDrag(e.nativeEvent.pageX, e.nativeEvent.pageY);
  }, [endDrag]);

  const shouldSetResponder = useCallback(() => isDraggingRef.current, []);

  // --- Search filter fn (stable) ---
  const searchFilterFn = useCallback((item, query) => {
    const q = query.toLowerCase();
    const matchesQuery = !q || item.title?.toLowerCase().includes(q);
    const matchesFilter = !searchFilter || item.status === searchFilter;
    return matchesQuery && matchesFilter;
  }, [searchFilter]);

  const searchRenderItem = useCallback(
    ({ item }) => renderItemCard(item, item.parentCategoryId),
    [renderItemCard],
  );

  // --- JSX ---
  return (
    <SafeAreaView edges={["top"]} style={[styles.container, { backgroundColor: ac.isDark ? '#1C1C1E' : 'transparent' }]}>
      {/* 壁纸背景 */}
      {warehouseWallpaperUri ? (
        <>
          <Image
            source={warehouseWallpaperUri}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
          <BlurView intensity={glassIntensity} tint={ac.tint} style={StyleSheet.absoluteFill} />
        </>
      ) : (
        <>
          <LinearGradient
            colors={ac.isDark ? ['#1C1C1E', '#2C2C2E', '#1C1C1E'] : wallpaper.colors}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView intensity={glassIntensity} tint={ac.tint} style={StyleSheet.absoluteFill} />
        </>
      )}

      {/* Main Content */}
      <View style={{ flex: 1 }} {...drawer.drawerPanResponder.panHandlers}>
        <View
          style={{ flex: 1 }}
          onMoveShouldSetResponder={shouldSetResponder}
          onResponderMove={handleResponderMove}
          onResponderRelease={handleResponderRelease}
        >
          <FlatList
            key="masonry"
            data={homeData.getFlatItems}
            extraData={selectedItemIds}
            keyExtractor={keyExtractor}
            numColumns={3}
            columnWrapperStyle={COLUMN_WRAPPER}
            contentContainerStyle={CONTENT_CONTAINER}
            showsVerticalScrollIndicator={false}
            initialNumToRender={12}
            maxToRenderPerBatch={6}
            windowSize={5}
            removeClippedSubviews={true}
            ListHeaderComponent={listHeader}
            renderItem={masonryRenderItem}
            ListEmptyComponent={
              // 仅在叶子节点（无子栏）时显示空状态
              // 如果有子栏未选中，显示空白即可
              !homeData.selectedCategory || !homeData.selectedCategory.children?.length
                ? EmptyList
                : null
            }
          />

          {/* Floating Add Button (hidden in edit mode) */}
          {!isEditing && (
            <Bounceable
              onPress={handleFabPress}
             
              style={FAB_STYLE}
            >
              <Ionicons name="add" size={28} color="#1C1C1E" />
            </Bounceable>
          )}

          {/* 编辑模式底部操作栏 */}
          {isEditing && selectedItemIds.size > 0 && (
            <View style={EDIT_BAR_STYLE}>
              <Bounceable
                onPress={() => {
                  const allCats = homeData.categories;
                  const leaves = allCats.filter(c => !allCats.some(ch => ch.parent_id === c.id));
                  const currentCatId = homeData.selectionPath.length > 0 ? homeData.selectionPath[homeData.selectionPath.length - 1] : null;
                  const filteredLeaves = leaves.filter(c => String(c.id) !== String(currentCatId));
                  const currentIds = selectedItemIds;
                  Alert.alert(
                    '移动到…',
                    `已选 ${currentIds.size} 个实体`,
                    [
                      ...filteredLeaves.map(cat => ({
                        text: cat.title,
                        onPress: async () => {
                          const ids = [...currentIds];
                          for (const id of ids) {
                            await moveItem(id, cat.id);
                          }
                          setSelectedItemIds(new Set());
                          homeData.loadData();
                        },
                      })),
                      { text: '取消', style: 'cancel' },
                    ],
                  );
                }}
                style={EDIT_BAR_BTN}
              >
                <Ionicons name="folder-open-outline" size={22} color="#4F46E5" />
                <Text style={[EDIT_BAR_TEXT, { color: '#4F46E5' }]}>移动到…</Text>
              </Bounceable>

              <View style={EDIT_BAR_DIVIDER} />

              {/* 组合按钮：需要 ≥2 个选中项 */}
              <Bounceable
                onPress={() => {
                  const currentIds = selectedItemIds;
                  if (currentIds.size < 2) {
                    Alert.alert('提示', '请至少选择 2 个实体进行组合');
                    return;
                  }
                  // 过滤掉已经是堆叠的实体（堆叠不能嵌套堆叠）
                  const allIds = [...currentIds];
                  const flatItems = homeData.getFlatItems;
                  const nonStackIds = allIds.filter(id => {
                    const item = flatItems.find(i => String(i.id) === String(id));
                    return item && !item.isStack;
                  });
                  if (nonStackIds.length < 2) {
                    Alert.alert('提示', '需要至少 2 个非堆叠实体才能组合');
                    return;
                  }
                  Alert.prompt(
                    '组合为堆叠',
                    `将 ${nonStackIds.length} 个实体组合为一个堆叠` +
                    (nonStackIds.length < allIds.length ? `（已排除 ${allIds.length - nonStackIds.length} 个堆叠）` : ''),
                    [
                      { text: '取消', style: 'cancel' },
                      {
                        text: '组合',
                        onPress: async (title) => {
                          const stackTitle = (title && title.trim()) || '新堆叠';
                          const catId = homeData.selectionPath.length > 0
                            ? homeData.selectionPath[homeData.selectionPath.length - 1]
                            : null;
                          const stackItem = {
                            id: `stack_${Date.now()}`,
                            title: stackTitle,
                            isStack: true,
                            biography: [],
                          };
                          await createStack(catId, stackItem, nonStackIds);
                          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                          setSelectedItemIds(new Set());
                          homeData.loadData();
                        },
                      },
                    ],
                    'plain-text',
                    '新堆叠'
                  );
                }}
                style={EDIT_BAR_BTN}
              >
                <Ionicons name="layers-outline" size={22} color="#4F46E5" />
                <Text style={[EDIT_BAR_TEXT, { color: '#4F46E5' }]}>组合</Text>
              </Bounceable>

              <View style={EDIT_BAR_DIVIDER} />

              <Bounceable
                onPress={() => {
                  const currentIds = selectedItemIds;
                  Alert.alert(
                    '删除确认',
                    `确定删除选中的 ${currentIds.size} 个实体？此操作不可恢复。`,
                    [
                      { text: '取消', style: 'cancel' },
                      {
                        text: '删除', style: 'destructive',
                        onPress: async () => {
                          const ids = [...currentIds];
                          for (const id of ids) {
                            await ops.handleDeleteItem(null, id);
                          }
                          setSelectedItemIds(new Set());
                        },
                      },
                    ],
                  );
                }}
                style={EDIT_BAR_BTN}
              >
                <Ionicons name="trash-outline" size={22} color="#FF3B30" />
                <Text style={[EDIT_BAR_TEXT, { color: '#FF3B30' }]}>删除</Text>
              </Bounceable>
            </View>
          )}
        </View>

        {/* All Modals */}
        <HomeModals
          isDrawerOpen={drawer.isDrawerOpen}
          closeDrawer={drawer.closeDrawer}
          drawerAnim={drawer.drawerAnim}
          overlayOpacity={drawer.overlayOpacity}
          DRAWER_WIDTH={drawer.DRAWER_WIDTH}
          COLORS={COLORS}
          isStackModalVisible={ops.isStackModalVisible}
          setStackModalVisible={ops.setStackModalVisible}
          getAllItems={ops.getAllItems}
          selectedItemsForStack={ops.selectedItemsForStack}
          toggleItemSelection={ops.toggleItemSelection}
          handleCreateStack={ops.handleCreateStack}
          menuState={ops.menuState}
          setMenuState={ops.setMenuState}
          handleMenuAction={ops.handleMenuAction}
          isMoveModalVisible={ops.isMoveModalVisible}
          setMoveModalVisible={ops.setMoveModalVisible}
          itemToMove={ops.itemToMove}
          setItemToMove={ops.setItemToMove}
          categories={homeData.categories}
          handleMoveItem={ops.handleMoveItem}
          screenWidth={SCREEN_WIDTH}
        />

        {/* Search Overlay */}
        <SearchOverlay
          visible={searchVisible}
          onClose={() => setSearchVisible(false)}
          data={homeData.getFlatItems}
          filterFn={searchFilterFn}
          renderItem={searchRenderItem}
          placeholder="搜索实体..."
          keyExtractor={keyExtractor}
          numColumns={3}
          columnWrapperStyle={{ justifyContent: "space-between", paddingHorizontal: 8 }}
          filters={SEARCH_FILTERS}
          onFilterChange={setSearchFilter}
        />
      </View>

      {/* Drag Ghost — floating card following finger */}
      {dragGhost && (
        <Animated.View
          pointerEvents="none"
          style={[
            DRAG_GHOST_BASE,
            {
              left: dragPan.x,
              top: dragPan.y,
              opacity: dragScale.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }),
              transform: [{ scale: dragScale.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.05] }) }],
            },
          ]}
        >
          {dragGhost.image ? (
            <Image
              source={dragGhost.image}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
          ) : (
            <View style={GHOST_INNER}>
              <Ionicons name="cube-outline" size={32} color="#C8B8A8" />
              <Text style={{ marginTop: 4, fontSize: 10, color: '#A89888' }}>{dragGhost.title}</Text>
            </View>
          )}
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// ── Module-level constants (no re-creation per render) ──
const keyExtractor = (item) => item.id;

const SEARCH_FILTERS = [
  { label: "🟢 正在使用", value: "正在使用" },
  { label: "🟡 冷落期", value: "冷落期" },
  { label: "⚪ 告别", value: "告别" },
  { label: "🟠 待购买", value: "待购买" },
];
