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
 *     selectionPath=[id]      → platform prompt → 新增二级子栏 (handleSubCategoryAdd)
 *     selectionPath=[id,id2]  → platform prompt → 新增三级子栏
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
 * 【视觉规范】→ 参照 sys-ui-design / eng-shared-components
 *   分类胶囊统一走 DraggablePillRow：普通选中为白色软浮卡，
 *   移动目标才使用 spotlight，高亮/灰下去动效由共享组件负责。
 */
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { View, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import GlassIconButton from "@shared/components/ui/GlassAddButton";

import SearchOverlay from "@shared/components/ui/SearchOverlay";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useTabBarVisibility } from "@shared/context/TabBarVisibilityContext";
import styles from "./HomeScreen.styles";
import WarehouseHomeHeader from "../components/WarehouseHomeHeader";
import HomeModals from "../components/HomeModals";
import WarehouseBackground from "../components/WarehouseBackground";
import { renderItemCardFactory } from "../components/ItemCard";
import WarehouseSelectionEditBar from "../components/WarehouseSelectionEditBar";
import { searchWarehouseHomeItems } from "@shared/database";

import { useHomeData } from "../hooks/useHomeData";
import { useCategoryOps } from "../hooks/useCategoryOps";
import useWarehouseBulkActions from "../hooks/useWarehouseBulkActions";
import useHomeScreenCategoryPills from "../hooks/useHomeScreenCategoryPills";
import {
  CARD_DIMENSIONS,
  CARD_COLUMNS,
  COLUMN_WRAPPER,
  CONTENT_CONTAINER,
  FAB_ICON_SIZE,
  FAB_POSITION,
  FAB_SIZE,
  EmptyList,
  KEY_EXTRACTOR,
  SEARCH_COLUMN_WRAPPER,
  SEARCH_CONTENT_CONTAINER,
} from "./HomeScreen.constants";

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const COLORS = theme.colors;
  const ac = useAdaptiveColors("warehouse");
  const { t } = useLanguage();
  const isDarkBg = ac.isDark; // backward compat for renderItemCardFactory
  const tabBarVis = useTabBarVisibility();

  // --- Core Hooks ---

  const homeData = useHomeData(navigation);
  const ops = useCategoryOps({
    categories: homeData.categories,
    loadData: homeData.loadData,
    navigation,
  });

  // --- Search ---
  const [searchVisible, setSearchVisible] = useState(false);
  const [isDraggingCategory, setIsDraggingCategory] = useState(false);

  const {
    isEditing,
    selectedItemIds,
    isMoveMode,
    moveTargetCatId,
    selectedIds,
    allSelectedPinned,
    nonStackSelectedItems,
    isMoveReady,
    selectedIdsRef,
    onToggleSelectRef,
    setMoveTargetCatId,
    handleToggleEdit,
    handleCardLongPress,
    handleTogglePinnedSelected,
    handleMoveSelected,
    handleCreateStackFromSelection,
    handleDeleteSelected,
  } = useWarehouseBulkActions({
    homeData,
    ops,
    searchVisible,
  });

  const categoryPills = useHomeScreenCategoryPills({
    homeData,
    ops,
    navigation,
    isEditing,
    isMoveMode,
    setMoveTargetCatId,
  });

  // 动画隐藏/显示底部系统导航栏
  useEffect(() => {
    if (isEditing || searchVisible) tabBarVis?.hide();
    else tabBarVis?.show();
  }, [isEditing, searchVisible, tabBarVis]);

  const renderItemCard = useMemo(
    () =>
      renderItemCardFactory({
        navigation,
        handleSaveItem: ops.handleSaveItem,
        handleDeleteItem: ops.handleDeleteItem,
        handleSaveStack: ops.handleSaveStack,
        cardDimensions: CARD_DIMENSIONS,
        isEditing,
        selectedIdsRef,
        onToggleSelectRef,
        isDarkBg,
        onCardLongPress: handleCardLongPress,
        t,
      }),
    [
      navigation,
      ops.handleSaveItem,
      ops.handleDeleteItem,
      ops.handleSaveStack,
      handleCardLongPress,
      isEditing,
      isDarkBg,
      onToggleSelectRef,
      selectedIdsRef,
      t,
    ],
  );

  const masonryRenderItem = useCallback(
    ({ item }) => {
      return renderItemCard(item, item.parentCategoryId);
    },
    [renderItemCard],
  );

  // --- Memoized FlatList header ---
  const listHeader = useMemo(
    () => (
      <WarehouseHomeHeader
        isEditing={isEditing}
        onToggleEdit={handleToggleEdit}
        onSearch={() => setSearchVisible(true)}
        pillsData={categoryPills.pillsData}
        activePillId={categoryPills.activePillId}
        isMoveMode={isMoveMode}
        spotlightPillId={isMoveMode ? moveTargetCatId : null}
        onPillPress={categoryPills.handlePillPress}
        onPillReorder={categoryPills.handlePillReorder}
        onPillDelete={categoryPills.handlePillDelete}
        onPillAdd={categoryPills.handlePillAdd}
        onPillRename={categoryPills.handlePillRename}
        onDragStart={() => setIsDraggingCategory(true)}
        onDragEnd={() => setIsDraggingCategory(false)}
        selectionPath={homeData.selectionPath}
        subPillRows={categoryPills.subPillRows}
        onSubPillPress={categoryPills.handleSubPillPress}
        onSubPillReorder={categoryPills.handleSubPillReorder}
        onSubPillDelete={categoryPills.handleSubPillDelete}
        onSubPillAdd={categoryPills.handleSubPillAdd}
      />
    ),
    [
      categoryPills,
      handleToggleEdit,
      homeData.selectionPath,
      isEditing,
      isMoveMode,
      moveTargetCatId,
    ],
  );

  // --- Removed Responder handlers ---

  const searchHomeItems = useCallback(
    (query) => searchWarehouseHomeItems(query),
    [],
  );

  const searchRenderItem = useCallback(
    ({ item, closeSearch }) =>
      renderItemCard(item, item.parentCategoryId, {
        onNavigateStart: closeSearch,
      }),
    [renderItemCard],
  );

  const warehouseGradientColors = ac.isDark
    ? ["#1C1C1E", "#1C1C1E", "#1C1C1E"]
    : [ac.pageBg, ac.pageBg, ac.pageBg];

  // --- JSX ---
  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        styles.container,
        {
          backgroundColor: ac.isDark ? "#1C1C1E" : warehouseGradientColors[0],
        },
      ]}
    >
      <WarehouseBackground warehouseGradientColors={warehouseGradientColors} />

      {/* Main Content */}
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          <FlatList
            key="masonry"
            data={homeData.getFlatItems}
            extraData={selectedItemIds}
            keyExtractor={KEY_EXTRACTOR}
            numColumns={CARD_COLUMNS}
            scrollEnabled={!isDraggingCategory}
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

          {/* Floating Add Button — 仅叶子分类选中时可见（铁律：FAB 仅叶子分类可见） */}
          {!isEditing &&
            homeData.selectedCategory &&
            !(homeData.selectedCategory.children?.length > 0) && (
              <GlassIconButton
                onPress={categoryPills.handleFabPress}
                icon="add"
                size={FAB_SIZE}
                iconSize={FAB_ICON_SIZE}
                style={FAB_POSITION}
              />
            )}

          <WarehouseSelectionEditBar
            isVisible={isEditing}
            canTogglePin={selectedIds.length > 0 && !isMoveMode}
            canMove={selectedIds.length > 0 && (!isMoveMode || isMoveReady)}
            canCreateStack={nonStackSelectedItems.length >= 2 && !isMoveMode}
            canDelete={selectedIds.length > 0 && !isMoveMode}
            allPinned={allSelectedPinned}
            isMoveMode={isMoveMode}
            onTogglePin={handleTogglePinnedSelected}
            onMove={handleMoveSelected}
            onCreateStack={handleCreateStackFromSelection}
            onDelete={handleDeleteSelected}
          />
        </View>

        {/* All Modals */}
        <HomeModals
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
        />

        {/* Search Overlay */}
        <SearchOverlay
          visible={searchVisible}
          onClose={() => setSearchVisible(false)}
          searchFn={searchHomeItems}
          renderItem={searchRenderItem}
          placeholder=""
          keyExtractor={KEY_EXTRACTOR}
          numColumns={CARD_COLUMNS}
          columnWrapperStyle={SEARCH_COLUMN_WRAPPER}
          contentContainerStyle={SEARCH_CONTENT_CONTAINER}
        />
      </View>
    </SafeAreaView>
  );
}
