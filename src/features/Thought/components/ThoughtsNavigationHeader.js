import React from "react";
import { View, Text } from "react-native";
import DraggablePillRow from "@features/Warehouse/components/DraggablePillRow";
import WarehouseHeader from "@features/Warehouse/components/WarehouseHeader";
import Bounceable from "@shared/components/ui/Bounceable";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import HOME_LAYOUT from "@shared/theme/homeLayout";
import s from "../screens/ThoughtsScreen.styles";

const PILL_CONTAINER = {
  paddingBottom: HOME_LAYOUT.selector.paddingBottom,
  backgroundColor: "transparent",
  zIndex: 10,
  overflow: "visible",
};

const HIDDEN_PILE_CHROME = { opacity: 0 };

const ThoughtsNavigationHeader = React.memo(function ThoughtsNavigationHeader({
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
}) {
  return (
    <View>
      {!currentPile ? (
        <WarehouseHeader
          title="想法"
          page="thoughts"
          onSearch={onSearch}
          isEditing={isEditing || isSelectionMode}
          onToggleEdit={onToggleEdit}
        />
      ) : (
        <View
          style={[
            s.headerRow,
            { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12 },
            deferPileHeader && HIDDEN_PILE_CHROME,
          ]}
        >
          <View style={s.headerTitleWrap}>
            {currentPile && (
              <ToolbarIconButton
                onPress={onGoBack}
                icon="chevron-back"
                color={colors.primaryText}
                iconStyle={{ marginLeft: -2 }}
                style={s.backBtn}
              />
            )}
            <Text
              style={currentPile ? s.headerTitlePile : s.headerTitleRoot}
              numberOfLines={1}
            >
              {currentPile ? currentPile.title : "想法"}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {currentPile ? (
              <ToolbarIconButton
                onPress={onOpenCurrentPileWhiteboard}
                icon="easel-outline"
                color={colors.primaryText}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              />
            ) : (
              <View style={s.iconBtnRowSmall} />
            )}
          </View>
        </View>
      )}

      {!currentPile && pillsData.length > 0 && (
        <View style={PILL_CONTAINER}>
          <DraggablePillRow
            pills={pillsData}
            activeId={activeDrawerTab}
            spotlightId={spotlightPillId}
            moveMode={isMoveMode}
            onPress={onPillPress}
            onReorder={onPillReorder}
            isEditing={isEditing}
            onDelete={onPillDelete}
            onAdd={isEditing && selectionPath.length === 0 ? onPillAdd : undefined}
            onRename={onPillRename}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            page="thought"
          />

          {subPillRows
            .filter(({ pills }) => isEditing || pills.length > 0)
            .map(({ level, pills, selectedId, parentIdForAdd, isAddLevel }) => (
              <View key={`sub_row_${level}`}>
                <DraggablePillRow
                  pills={pills}
                  activeId={selectedId}
                  spotlightId={spotlightPillId}
                  moveMode={isMoveMode}
                  onPress={(id) => onSubPillPress(level, id)}
                  onReorder={onSubPillReorder}
                  isEditing={isEditing}
                  onDelete={(id) => {
                    const pill = pills.find((entry) => String(entry.id) === String(id));
                    if (pill) onSubPillDeletePrompt(id, pill.label);
                  }}
                  onAdd={isEditing && isAddLevel ? () => onSubPillAddPrompt(parentIdForAdd) : undefined}
                  onRename={onPillRename}
                  onDragStart={onDragStart}
                  onDragEnd={onDragEnd}
                  page="thought"
                  style={{ marginTop: HOME_LAYOUT.selector.subRowTopGap }}
                />
              </View>
            ))}
        </View>
      )}

      {currentPile && pileLinkedPlans.length > 0 && (
        <View style={s.pileLinkedPlansRow}>
          {pileLinkedPlans.map((plan) => {
            const icon = plan.type === "goal" ? "🎯" : "📋";
            return (
              <Bounceable
                key={plan.id}
                onLongPress={() => onUnlinkPlan(plan)}
                style={s.planTag}
              >
                <Text style={s.planTagText}>
                  {icon} {plan.title}
                </Text>
              </Bounceable>
            );
          })}
        </View>
      )}
    </View>
  );
});

export default ThoughtsNavigationHeader;
