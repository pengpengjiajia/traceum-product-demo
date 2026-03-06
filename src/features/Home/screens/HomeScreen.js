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
import styles, { COLORS, SHADOW } from "./HomeScreen.styles";
import { CategoryBlock } from "../components/CategoryComponents";
import RecentItemsPanel from "../components/RecentItemsPanel";
import WarehouseHeader from "../components/WarehouseHeader";
import HomeModals from "../components/HomeModals";
import { renderItemCardFactory, renderAddCardFactory } from "../components/ItemCard";

import { useDrawer } from "../hooks/useDrawer";
import { useHomeData } from "../hooks/useHomeData";
import { useCategoryOps } from "../hooks/useCategoryOps";
import { useDragReorder } from "../hooks/useDragReorder";

const { width } = Dimensions.get("window");

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const { wallpaper, warehouseWallpaperUri } = useWallpaper();
  const COLORS = theme.colors;

  // --- Hooks ---
  const drawer = useDrawer();
  const homeData = useHomeData(navigation);
  const ops = useCategoryOps({
    categories: homeData.categories,
    loadData: homeData.loadData,
    navigation,
  });

  // --- Drag & Drop ---
  const drag = useDragReorder({
    categories: homeData.categories,
    loadData: homeData.loadData,
  });

  // --- Card Size ---
  const [cardSize, setCardSize] = useState("medium");

  const cardDimensions = useMemo(() => {
    const padding = 20;
    switch (cardSize) {
      case "large":
        return {
          columns: 3, gap: 8,
          cardWidth: (width - padding * 2 - 8 * 2) / 3,
          cardHeight: (width - padding * 2 - 8 * 2) / 3 + 60,
          titleSize: 12, imageRadius: 16, isMasonry: true,
        };
      case "medium":
      default:
        return {
          columns: 3, gap: 10,
          cardWidth: (width - padding * 2 - 10 * 2) / 3,
          cardHeight: (width - padding * 2 - 10 * 2) / 3 + 32,
          titleSize: 12, imageRadius: 10,
        };
    }
  }, [cardSize]);

  // --- Tab Slide Animation ---
  const getTabIndex = (size) => {
    if (size === "large") return 0;
    if (size === "medium") return 1;
    return 2;
  };
  const tabSlideAnim = useRef(new Animated.Value(getTabIndex(cardSize))).current;

  useEffect(() => {
    Animated.spring(tabSlideAnim, {
      toValue: getTabIndex(cardSize),
      useNativeDriver: true, bounciness: 4, speed: 12,
    }).start();
  }, [cardSize]);

  // Category ref registration for drop zones
  const handleSetRef = useCallback((id, ref) => {
    if (ref) drag.measureAndRegister(id, ref);
  }, [drag.measureAndRegister]);

  // --- Search ---
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchFilter, setSearchFilter] = useState(null);

  // --- Collapsible Menu ---
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuAnimation = useRef(new Animated.Value(0)).current;

  const toggleMenu = useCallback(() => {
    const toValue = isMenuOpen ? 0 : 1;
    Animated.timing(menuAnimation, {
      toValue, duration: 300, useNativeDriver: false,
    }).start();
    setIsMenuOpen(!isMenuOpen);
  }, [isMenuOpen, menuAnimation]);

  // --- Render Factories ---
  const renderItemCard = useCallback(
    renderItemCardFactory({
      navigation, handleSaveItem: ops.handleSaveItem,
      handleDeleteItem: ops.handleDeleteItem,
      handleSaveStack: ops.handleSaveStack,
      cardDimensions,
      draggingItem: drag.dragActive ? { item: drag.dragItem } : null,
      startDrag: drag.startDrag,
    }),
    [navigation, ops.handleSaveItem, ops.handleDeleteItem, ops.handleSaveStack,
      cardDimensions, drag.dragActive, drag.dragItem, drag.startDrag],
  );

  const renderAddCard = useCallback(
    renderAddCardFactory({
      navigation, handleSaveItem: ops.handleSaveItem, cardDimensions,
    }),
    [navigation, ops.handleSaveItem, cardDimensions],
  );

  const renderCategoryBlock = useCallback(
    ({ item: category, index }) => (
      <CategoryBlock
        category={category}
        index={index}
        onUpdateTitle={ops.handleUpdateCategoryTitle}
        onInteract={ops.handleCategoryInteraction}
        onEditDetails={ops.navigateToCategoryDetail}
        renderItemCard={renderItemCard}
        renderAddCard={renderAddCard}
        isCollapsed={ops.collapsedCategories.has(category.id)}
        onToggleCollapse={ops.toggleCategoryCollapse}
        onUpdateSubCategoryTitle={ops.handleUpdateSubCategory}
        checkCollapsed={ops.checkCollapsed}
        setRef={handleSetRef}
        colors={COLORS}
        cardDimensions={cardDimensions}
      />
    ),
    [ops.handleUpdateCategoryTitle, ops.handleCategoryInteraction,
    ops.navigateToCategoryDetail, renderItemCard, renderAddCard,
    ops.collapsedCategories, ops.toggleCategoryCollapse,
    ops.handleUpdateSubCategory, ops.checkCollapsed,
      COLORS, cardDimensions],
  );

  // --- JSX ---
  return (
    <SafeAreaView edges={["top"]} style={[styles.container, { backgroundColor: "transparent" }]}>
      {/* 壁纸背景 — 有图片壁纸用图片+毛玻璃，否则渐变背景色 */}
      {warehouseWallpaperUri ? (
        <>
          <Image
            source={{ uri: warehouseWallpaperUri }}
            style={[StyleSheet.absoluteFill, { resizeMode: 'cover' }]}
          />
          <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
        </>
      ) : (
        <>
          <LinearGradient
            colors={wallpaper.colors}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <BlurView intensity={50} tint="light" style={StyleSheet.absoluteFill} />
        </>
      )}
      {/* Main Content */}
      <View style={{ flex: 1 }} {...drawer.drawerPanResponder.panHandlers} {...drag.panResponder.panHandlers}>
        {cardDimensions.isMasonry ? (
          // --- MASONRY FLAT ALL ITEMS VIEW ---
          <View style={{ flex: 1 }}>
            <FlatList
              key="masonry-flat"
              data={homeData.getFlatItems}
              keyExtractor={(item) => item.id}
              numColumns={3}
              columnWrapperStyle={{
                justifyContent: "space-between", paddingHorizontal: 20, marginBottom: 8,
              }}
              contentContainerStyle={{ paddingBottom: 120, paddingTop: 8 }}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <View>
                  <WarehouseHeader
                    cardSize={cardSize} setCardSize={setCardSize}
                    tabSlideAnim={tabSlideAnim}
                    onSearch={() => setSearchVisible(true)}
                    onSettings={() => navigation.navigate("Profile")}
                  />
                  {/* Filters */}
                  <View style={{ paddingBottom: 10, backgroundColor: "transparent", zIndex: 10 }}>
                    <ScrollView
                      horizontal showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, paddingTop: 4 }}
                    >
                      {["All", ...homeData.categories.map((c) => c.title)].map((catName) => (
                        <TouchableOpacity
                          key={catName}
                          onPress={() => homeData.setActiveCategoryFilter(catName)}
                          style={{
                            paddingHorizontal: 20, paddingVertical: 10,
                            backgroundColor: homeData.activeCategoryFilter === catName ? "#2D2D31" : "#FFFFFF",
                            borderRadius: 24, marginRight: 12,
                            ...(homeData.activeCategoryFilter !== catName && {
                              shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
                            }),
                          }}
                        >
                          <Text style={{
                            fontSize: 13, fontWeight: "600",
                            color: homeData.activeCategoryFilter === catName ? "#FFF" : "#73737A",
                          }}>
                            {catName === "All" ? "近期物品" : catName}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    {homeData.dynamicSubFilters.length > 0 && (
                      <ScrollView
                        horizontal showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 4 }}
                      >
                        {homeData.dynamicSubFilters.map((filterName) => (
                          <TouchableOpacity
                            key={filterName}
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
              }
              renderItem={({ item }) => renderItemCard(item, item.parentCategoryId)}
              ListEmptyComponent={
                <View style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingTop: 60 }}>
                  <Text style={{ color: "#999", fontSize: 14 }}>没有符合条件的物品</Text>
                </View>
              }
            />
          </View>
        ) : (
          // --- STANDARD CATEGORIZED VIEW ---
          <View style={{ flex: 1, overflow: "hidden" }}>
            <FlatList
              key="category-list"
              ref={homeData.categoryListRef}
              data={homeData.categories}
              renderItem={renderCategoryBlock}
              keyExtractor={(cat) => cat.id}
              contentContainerStyle={[styles.verticalListContainer, { paddingTop: 50 }]}
              showsVerticalScrollIndicator={false}
              scrollEventThrottle={16}
              onScrollBeginDrag={(e) => {
                homeData.scrollDragStartY = e.nativeEvent.contentOffset.y;
              }}
              onScroll={Animated.event(
                [{ nativeEvent: { contentOffset: { y: homeData.scrollYAnim } } }],
                {
                  useNativeDriver: false,
                  listener: (e) => {
                    const y = e.nativeEvent.contentOffset.y;
                    homeData.scrollYRef.current = y;
                    // 只有从顶部开始拖拽时才允许跟手
                    const dragFromTop = (homeData.scrollDragStartY ?? 999) <= 10;
                    if (!homeData.isRecentOpen.current && y < 0 && dragFromTop) {
                      homeData.recentPanelAnim.setValue(Math.min(Math.abs(y) * 1.0, 200));
                      // 阈值振动
                      if (Math.abs(y) > 100 && !homeData.hasTriggeredHaptic.current) {
                        homeData.hasTriggeredHaptic.current = true;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                      }
                      if (Math.abs(y) <= 100) {
                        homeData.hasTriggeredHaptic.current = false;
                      }
                    }
                    if (y >= 0 && !homeData.isRecentOpen.current) {
                      homeData.recentPanelAnim.setValue(0);
                      homeData.hasTriggeredHaptic.current = false;
                    }
                  },
                },
              )}
              onScrollEndDrag={(e) => {
                const y = e.nativeEvent.contentOffset.y;
                const vy = e.nativeEvent.velocity?.y ?? 0;
                const dragFromTop = (homeData.scrollDragStartY ?? 999) <= 10;
                if (!homeData.isRecentOpen.current && y < 0 && dragFromTop && (Math.abs(y) > 100 || vy > 1.5)) {
                  // 超过阈值 → 打开
                  homeData.openRecentPanel();
                  return;
                }
                if (!homeData.isRecentOpen.current && y < 0 && dragFromTop) {
                  // 未超过 → 弹回
                  Animated.timing(homeData.recentPanelAnim, {
                    toValue: 0, duration: 300, useNativeDriver: false,
                  }).start();
                }
                if (homeData.isRecentOpen.current && y <= 5 && vy < -0.3) {
                  homeData.closeRecentPanel();
                }
              }}
              ListHeaderComponent={() => (
                <>
                  <RecentItemsPanel
                    recentItems={homeData.recentItems}
                    recentPanelAnim={homeData.recentPanelAnim}
                    onClose={homeData.closeRecentPanel}
                    onItemPress={(item) =>
                      navigation.navigate("AddItem", {
                        item: { ...item, isStack: false },
                        categoryTitle: item.category_title || "",
                        onSave: () => homeData.loadData(),
                        onDelete: () => homeData.loadData(),
                      })
                    }
                  />
                </>
              )}
              ListFooterComponent={() => (
                <TouchableOpacity
                  style={styles.addCategoryButton}
                  onPress={ops.handleAddCategoryPress}
                >
                  <Text style={styles.addCategoryText}>+ 增加主栏</Text>
                </TouchableOpacity>
              )}
            />
            {/* 仓库 Header — absolute 定位 */}
            <Animated.View
              style={{
                position: "absolute", top: 0, left: 0, right: 0, zIndex: 10,
                transform: [{
                  translateY: homeData.scrollYAnim.interpolate({
                    inputRange: [0, 50], outputRange: [0, -50], extrapolate: "clamp",
                  }),
                }],
              }}
            >
              <WarehouseHeader
                cardSize={cardSize} setCardSize={setCardSize}
                tabSlideAnim={tabSlideAnim}
                onSearch={() => setSearchVisible(true)}
                onSettings={() => navigation.navigate("Profile")}
              />
            </Animated.View>
          </View>
        )}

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
          isMoveModalVisible={ops.isMoveModalVisible}
          setMoveModalVisible={ops.setMoveModalVisible}
          itemToMove={ops.itemToMove}
          setItemToMove={ops.setItemToMove}
          categories={homeData.categories}
          handleMoveItem={ops.handleMoveItem}
          draggingItem={drag.dragState}
          screenWidth={width}
        />

        {/* Search Overlay */}
        <SearchOverlay
          visible={searchVisible}
          onClose={() => setSearchVisible(false)}
          data={homeData.getFlatItems}
          filterFn={(item, query) => {
            const q = query.toLowerCase();
            const matchesQuery = !q || item.title?.toLowerCase().includes(q);
            const matchesFilter = !searchFilter || item.status === searchFilter;
            return matchesQuery && matchesFilter;
          }}
          renderItem={({ item }) => renderItemCard(item, item.parentCategoryId)}
          placeholder="搜索实体..."
          keyExtractor={(item) => item.id}
          numColumns={3}
          columnWrapperStyle={{ justifyContent: "space-between", paddingHorizontal: 8 }}
          filters={[
            { label: "🟢 正在使用", value: "正在使用" },
            { label: "🟡 冷落期", value: "冷落期" },
            { label: "⚪ 告别", value: "告别" },
            { label: "🟠 待购买", value: "待购买" },
          ]}
          onFilterChange={setSearchFilter}
        />
      </View>
      {/* Drag Overlay — 浮动卡片（常驻，scale=0 时不可见） */}
      <Animated.View
        style={[
          drag.dragOverlayStyle,
          {
            width: cardDimensions.cardWidth,
            height: cardDimensions.cardWidth,
            borderRadius: 16, overflow: "hidden",
            shadowColor: "#000", shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.3, shadowRadius: 16, elevation: 20,
          },
        ]}
        pointerEvents="none"
      >
        {drag.dragItem?.image ? (
          <Image
            source={{ uri: drag.dragItem.image }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={['#F8F0E8', '#EFE8E0']}
            style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
          >
            <Ionicons name="cube-outline" size={32} color="#C8B8A8" />
            <Text style={{ marginTop: 4, fontSize: 11, color: '#A89888' }}>
              {drag.dragItem?.title || ""}
            </Text>
          </LinearGradient>
        )}
      </Animated.View>
    </SafeAreaView>
  );
}
