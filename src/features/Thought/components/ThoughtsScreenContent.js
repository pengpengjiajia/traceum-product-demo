import React, { useCallback, useMemo } from "react";
import { View } from "react-native";
import { FlashList } from "@shopify/flash-list";

import s from "../screens/ThoughtsScreen.styles";
import ThoughtsNavigationHeader from "./ThoughtsNavigationHeader";

const keyExtractor = (item) => item.id;

const ThoughtsScreenContent = React.memo(function ThoughtsScreenContent({
  currentPile,
  deferPileHeader,
  colors,
  isEditing,
  isSelectionMode,
  isMoveMode,
  spotlightPillId,
  onSearch,
  onToggleEdit,
  onGoBack,
  onOpenCurrentPileWhiteboard,
  onRenameCurrentPile,
  pillsData,
  activeDrawerTab,
  onPillPress,
  onPillReorder,
  onPillDelete,
  onPillAdd,
  onPillRename,
  onDragStart,
  onDragEnd,
  selectionPath,
  subPillRows,
  onSubPillPress,
  onSubPillReorder,
  onSubPillDeletePrompt,
  onSubPillAddPrompt,
  pileLinkedPlans,
  onUnlinkPlan,
  displayItems,
  renderThoughtOrPile,
  isDraggingCategory,
  isPileClosing,
}) {
  const renderItem = useCallback(
    ({ item, index }) => (
      <View style={index % 2 === 0 ? s.masonryCellLeft : s.masonryCellRight}>
        {renderThoughtOrPile(item, { entryIndex: index })}
      </View>
    ),
    [renderThoughtOrPile],
  );

  const header = useMemo(
    () => (
      <ThoughtsNavigationHeader
        currentPile={currentPile}
        deferPileHeader={deferPileHeader}
        colors={colors}
        isEditing={isEditing}
        isSelectionMode={isSelectionMode}
        isMoveMode={isMoveMode}
        spotlightPillId={spotlightPillId}
        onSearch={onSearch}
        onToggleEdit={onToggleEdit}
        onGoBack={onGoBack}
        onOpenCurrentPileWhiteboard={onOpenCurrentPileWhiteboard}
        onRenameCurrentPile={onRenameCurrentPile}
        pillsData={pillsData}
        activeDrawerTab={activeDrawerTab}
        onPillPress={onPillPress}
        onPillReorder={onPillReorder}
        onPillDelete={onPillDelete}
        onPillAdd={onPillAdd}
        onPillRename={onPillRename}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        selectionPath={selectionPath}
        subPillRows={subPillRows}
        onSubPillPress={onSubPillPress}
        onSubPillReorder={onSubPillReorder}
        onSubPillDeletePrompt={onSubPillDeletePrompt}
        onSubPillAddPrompt={onSubPillAddPrompt}
        pileLinkedPlans={pileLinkedPlans}
        onUnlinkPlan={onUnlinkPlan}
      />
    ),
    [
      currentPile,
      deferPileHeader,
      colors,
      isEditing,
      isSelectionMode,
      isMoveMode,
      spotlightPillId,
      onSearch,
      onToggleEdit,
      onGoBack,
      onOpenCurrentPileWhiteboard,
      onRenameCurrentPile,
      pillsData,
      activeDrawerTab,
      onPillPress,
      onPillReorder,
      onPillDelete,
      onPillAdd,
      onPillRename,
      onDragStart,
      onDragEnd,
      selectionPath,
      subPillRows,
      onSubPillPress,
      onSubPillReorder,
      onSubPillDeletePrompt,
      onSubPillAddPrompt,
      pileLinkedPlans,
      onUnlinkPlan,
    ],
  );

  return (
    <View style={s.contentWrap}>
      <FlashList
        style={s.masonryList}
        data={displayItems}
        masonry
        numColumns={2}
        optimizeItemArrangement={false}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        extraData={renderThoughtOrPile}
        ListHeaderComponent={header}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDraggingCategory && !isPileClosing}
        maintainVisibleContentPosition={{ disabled: true }}
      />
    </View>
  );
});

export default ThoughtsScreenContent;
