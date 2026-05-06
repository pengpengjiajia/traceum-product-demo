import React from "react";
import { View, ScrollView } from "react-native";

import s from "../screens/ThoughtsScreen.styles";
import ThoughtsNavigationHeader from "./ThoughtsNavigationHeader";
import ThoughtsMasonry from "./ThoughtsMasonry";

export default function ThoughtsScreenContent({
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
}) {
  return (
    <View style={s.contentWrap}>
      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDraggingCategory}
        scrollEventThrottle={16}
      >
        <View>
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

          <ThoughtsMasonry
            displayItems={displayItems}
            renderThoughtOrPile={renderThoughtOrPile}
          />
        </View>
      </ScrollView>
    </View>
  );
}
