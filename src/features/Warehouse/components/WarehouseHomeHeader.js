import React from "react";
import { View } from "react-native";
import WarehouseHeader from "./WarehouseHeader";
import DraggablePillRow from "./DraggablePillRow";
import HOME_LAYOUT from "@shared/theme/homeLayout";

const FILTER_CONTAINER = {
  paddingBottom: HOME_LAYOUT.selector.paddingBottom,
  backgroundColor: "transparent",
  zIndex: 10,
  overflow: "visible",
};

const WarehouseHomeHeader = React.memo(function WarehouseHomeHeader({
  isEditing,
  onToggleEdit,
  onSearch,
  pillsData,
  activePillId,
  isMoveMode,
  spotlightPillId,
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
  onSubPillDelete,
  onSubPillAdd,
}) {
  return (
    <View>
      <WarehouseHeader
        onSearch={onSearch}
        isEditing={isEditing}
        onToggleEdit={onToggleEdit}
      />
      <View style={FILTER_CONTAINER}>
        <DraggablePillRow
          pills={pillsData}
          activeId={activePillId}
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
          page="warehouse"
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
                  if (pill) onSubPillDelete(id, pill.label);
                }}
                onAdd={isEditing && isAddLevel ? () => onSubPillAdd(parentIdForAdd) : undefined}
                onRename={onPillRename}
                onDragStart={onDragStart}
                onDragEnd={onDragEnd}
                page="warehouse"
                style={{ marginTop: HOME_LAYOUT.selector.subRowTopGap }}
              />
            </View>
          ))}
      </View>
    </View>
  );
});

export default WarehouseHomeHeader;
