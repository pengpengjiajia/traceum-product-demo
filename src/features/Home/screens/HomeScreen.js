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
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Animated,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import SearchOverlay from "@shared/components/ui/SearchOverlay";
import { useTheme } from "@shared/context/ThemeContext";
import { useWallpaper } from "@shared/context/WallpaperContext";
import styles, { COLORS as STATIC_COLORS } from "./HomeScreen.styles";
import WarehouseHeader from "../components/WarehouseHeader";
import DraggablePillRow from "../components/DraggablePillRow";
import HomeModals from "../components/HomeModals";
import { renderItemCardFactory, renderAddCardFactory } from "../components/ItemCard";
import { moveItem } from "@shared/database";

import { useDrawer } from "../hooks/useDrawer";
import { useHomeData } from "../hooks/useHomeData";
import { useCategoryOps } from "../hooks/useCategoryOps";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// ── 固定的卡片尺寸 (只保留瀑布流) ──
const CARD_COLUMNS = 3;
const CARD_GAP = 8;
const CARD_PADDING = 20;
const CARD_WIDTH = (SCREEN_WIDTH - CARD_PADDING * 2 - CARD_GAP * 2) / CARD_COLUMNS;
const CARD_HEIGHT = CARD_WIDTH + 60;
const CARD_DIMENSIONS = {
  columns: CARD_COLUMNS,
  gap: CARD_GAP,
  cardWidth: CARD_WIDTH,
  cardHeight: CARD_HEIGHT,
  titleSize: 12,
  imageRadius: 18,
  isMasonry: true,
};

// ── 固定样式对象（避免内联对象每帧创建新引用） ──
const COLUMN_WRAPPER = { paddingHorizontal: CARD_PADDING, marginBottom: 8, gap: CARD_GAP };
const CONTENT_CONTAINER = { paddingBottom: 120 };
const EMPTY_LIST_STYLE = { flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 60 };
const FILTER_CONTAINER = { paddingBottom: 10, backgroundColor: "transparent", zIndex: 10 };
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
const GHOST_INNER = {
  width: '100%', height: '100%',
  backgroundColor: '#F0EDE8',
  justifyContent: 'center', alignItems: 'center',
};

// ── 静态组件 ──
const EmptyList = React.memo(() => (
  <View style={EMPTY_LIST_STYLE}>
    <Text style={{ color: "#999", fontSize: 14 }}>没有符合条件的物品</Text>
  </View>
));
EmptyList.displayName = 'EmptyList';

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const { wallpaper, warehouseWallpaperUri, glassIntensity } = useWallpaper();
  const COLORS = theme.colors;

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

  // --- Drag-to-Categorize (ref-sync for gesture callbacks) ---
  const dragItemRef = useRef(null);
  const isDraggingRef = useRef(false);
  const dragPan = useRef(new Animated.ValueXY()).current;
  const dragScale = useRef(new Animated.Value(0)).current;
  const [isDragging, setIsDragging] = useState(false);
  const [dragGhost, setDragGhost] = useState(null);
  const [hoveredTab, setHoveredTab] = useState(null);
  const tabLayouts = useRef({});

  // Ref-Sync pattern (铁律) — keep refs in sync with state
  useEffect(() => { isDraggingRef.current = isDragging; }, [isDragging]);

  const onTabLayout = useCallback((catName, e) => {
    e.target.measureInWindow((x, y, w, h) => {
      tabLayouts.current[catName] = { x, y, w, h };
    });
  }, []);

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
    setHoveredTab(tab);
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
      setHoveredTab(null);
      dragItemRef.current = null;
    });
  }, [findTabAtPosition, dragScale]);

  // --- Render Factories (stable cardDimensions) ---
  const renderItemCard = useCallback(
    renderItemCardFactory({
      navigation, handleSaveItem: ops.handleSaveItem,
      handleDeleteItem: ops.handleDeleteItem,
      handleSaveStack: ops.handleSaveStack,
      cardDimensions: CARD_DIMENSIONS,
      draggingItem: null,
      startDrag: null,
    }),
    [navigation, ops.handleSaveItem, ops.handleDeleteItem, ops.handleSaveStack],
  );

  const renderAddCard = useCallback(
    renderAddCardFactory({
      navigation, handleSaveItem: ops.handleSaveItem, cardDimensions: CARD_DIMENSIONS,
    }),
    [navigation, ops.handleSaveItem],
  );

  const masonryRenderItem = useCallback(
    ({ item }) => {
      const card = renderItemCard(item, item.parentCategoryId);
      if (homeData.activeCategoryFilter !== 'All') return card;
      return (
        <TouchableOpacity
          activeOpacity={0.8}
          onLongPress={(e) => {
            const { pageX, pageY } = e.nativeEvent;
            startDrag(item, pageX, pageY);
          }}
          delayLongPress={300}
        >
          {card}
        </TouchableOpacity>
      );
    },
    [renderItemCard, homeData.activeCategoryFilter, startDrag],
  );

  // --- Memoized pills data (avoid re-creating array each render) ---
  const pillsData = useMemo(() => [
    { id: '__all__', label: '未分类' },
    ...homeData.categories
      .filter(c => c.title !== '未分类')
      .map(c => ({ id: c.id, label: c.title })),
  ], [homeData.categories]);

  const activePillId = useMemo(() => {
    if (homeData.activeCategoryFilter === 'All') return '__all__';
    return homeData.categories.find(c => c.title === homeData.activeCategoryFilter)?.id;
  }, [homeData.activeCategoryFilter, homeData.categories]);

  const handlePillPress = useCallback((id) => {
    homeData.setActiveSubFilter('全部'); // 切换大类时，重置子分类为“全部”
    if (id === '__all__') {
      homeData.setActiveCategoryFilter('All');
    } else {
      const cat = homeData.categories.find(c => c.id === id);
      if (cat) homeData.setActiveCategoryFilter(cat.title);
    }
  }, [homeData.categories, homeData.setActiveCategoryFilter, homeData.setActiveSubFilter]);

  const handlePillReorder = useCallback(async (orderedIds) => {
    const realIds = orderedIds.filter(id => id !== '__all__');
    await ops.handleSubCategoryReorder(realIds);
  }, [ops.handleSubCategoryReorder]);

  // --- Memoized FlatList header (huge perf win — prevents header re-mount) ---
  const listHeader = useMemo(() => (
    <View>
      <WarehouseHeader
        onSearch={() => setSearchVisible(true)}
        onSettings={() => navigation.navigate("Profile")}
      />
      <View style={FILTER_CONTAINER}>
        <DraggablePillRow
          pills={pillsData}
          activeId={activePillId}
          onPress={handlePillPress}
          onReorder={handlePillReorder}
        />
        {homeData.dynamicSubFilters.length > 0 && (
          <ScrollView
            horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={SUB_FILTER_CONTENT}
          >
            {homeData.dynamicSubFilters.map((filterName, idx) => (
              <TouchableOpacity
                key={`${filterName}_${idx}`}
                onPress={() => homeData.setActiveSubFilter(filterName)}
                style={{
                  marginRight: 24, paddingBottom: 4, borderBottomWidth: 2,
                  borderBottomColor: homeData.activeSubFilter === filterName ? "#1C1C1E" : "transparent",
                }}
              >
                <Text style={{
                  fontSize: 14,
                  fontWeight: homeData.activeSubFilter === filterName ? "700" : "500",
                  color: homeData.activeSubFilter === filterName ? "#1C1C1E" : "#999",
                }}>
                  {filterName}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  ), [pillsData, activePillId, handlePillPress, handlePillReorder,
      homeData.dynamicSubFilters, homeData.activeSubFilter, homeData.setActiveSubFilter,
      navigation]);

  // --- FAB handler (stable callback) ---
  const handleFabPress = useCallback(() => {
    let targetCatId = null;
    let targetCatTitle = '';

    if (homeData.activeCategoryFilter !== 'All') {
      const parentCat = homeData.categories.find(c => c.title === homeData.activeCategoryFilter);
      if (parentCat) {
        if (homeData.activeSubFilter !== '全部' && parentCat.children) {
          const subCat = parentCat.children.find(c => c.title === homeData.activeSubFilter);
          if (subCat) {
            targetCatId = subCat.id;
            targetCatTitle = subCat.title;
          }
        }
        
        // Fallback to parent category if no sub category is selected
        if (!targetCatId) {
          targetCatId = parentCat.id;
          targetCatTitle = parentCat.title;
        }
      }
    } else if (homeData.categories.length > 0) {
      targetCatId = homeData.categories[0].id; // Fallback to first category if 'All' is selected
      targetCatTitle = homeData.categories[0].title;
    }

    navigation.navigate('AddItem', {
      categoryId: targetCatId,
      categoryTitle: targetCatTitle,
      onSave: () => homeData.loadData(),
    });
  }, [homeData.activeCategoryFilter, homeData.activeSubFilter, homeData.categories, homeData.loadData, navigation]);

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
    <SafeAreaView edges={["top"]} style={[styles.container, { backgroundColor: "transparent" }]}>
      {/* 壁纸背景 */}
      {warehouseWallpaperUri ? (
        <>
          <Image
            source={{ uri: warehouseWallpaperUri }}
            style={[StyleSheet.absoluteFill, { resizeMode: 'cover' }]}
          />
          <BlurView intensity={glassIntensity} tint="light" style={StyleSheet.absoluteFill} />
        </>
      ) : (
        <>
          <LinearGradient
            colors={wallpaper.colors}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView intensity={glassIntensity} tint="light" style={StyleSheet.absoluteFill} />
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
            ListEmptyComponent={EmptyList}
          />

          {/* Floating Add Button */}
          <TouchableOpacity
            onPress={handleFabPress}
            activeOpacity={0.8}
            style={FAB_STYLE}
          >
            <Ionicons name="add" size={28} color="#1C1C1E" />
          </TouchableOpacity>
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
          managerCategory={ops.managerCategory}
          setManagerCategory={ops.setManagerCategory}
          handleSubCategoryAdd={ops.handleSubCategoryAdd}
          handleSubCategoryDelete={ops.handleSubCategoryDelete}
          handleSubCategoryReorder={ops.handleSubCategoryReorder}
          handleSubCategoryRename={ops.handleSubCategoryRename}
          handleDeleteCategory={ops.handleDeleteCategory}
          openStackModal={ops.openStackModal}
          navigateToCategoryDetail={ops.navigateToCategoryDetail}
          isMoveModalVisible={ops.isMoveModalVisible}
          setMoveModalVisible={ops.setMoveModalVisible}
          itemToMove={ops.itemToMove}
          setItemToMove={ops.setItemToMove}
          categories={homeData.categories}
          handleMoveItem={ops.handleMoveItem}
          draggingItem={null}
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
              source={{ uri: dragGhost.image }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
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
