import React from "react";
import { Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassEditBar, {
  EDIT_BAR_BTN,
  EDIT_BAR_TEXT,
} from "@shared/components/ui/GlassEditBar";

const DISABLED_COLOR = "#8E8E93";

const ThoughtsSelectionEditBar = React.memo(function ThoughtsSelectionEditBar({
  isVisible,
  selectedCount,
  isPinnedSelection,
  isMoveMode,
  isMoveReady,
  canCreatePile: canCreatePileProp,
  colors,
  onTogglePin,
  onMove,
  onCreatePile,
  onDelete,
}) {
  const hasSelection = selectedCount > 0;
  const canTogglePin = hasSelection && !isMoveMode;
  const canMove = hasSelection && (!isMoveMode || isMoveReady);
  const canCreatePile =
    (canCreatePileProp ?? selectedCount >= 2) && !isMoveMode;
  const canDelete = hasSelection && !isMoveMode;
  const activeColor = colors.primaryText;
  const pinColor = canTogglePin ? activeColor : DISABLED_COLOR;
  const moveColor = canMove ? activeColor : DISABLED_COLOR;
  const pileColor = canCreatePile ? activeColor : DISABLED_COLOR;
  const deleteColor = canDelete ? activeColor : DISABLED_COLOR;

  return (
    <GlassEditBar isVisible={isVisible}>
      <Bounceable
        disabled={!canTogglePin}
        onPress={onTogglePin}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons
          name={isPinnedSelection ? "pin" : "pin-outline"}
          size={22}
          color={pinColor}
        />
        <Text style={[EDIT_BAR_TEXT, { color: pinColor }]}>
          {isPinnedSelection ? "取消" : "置顶"}
        </Text>
      </Bounceable>

      <Bounceable
        disabled={!canMove}
        onPress={onMove}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons
          name={isMoveMode ? "checkmark" : "folder-open-outline"}
          size={22}
          color={moveColor}
        />
        <Text style={[EDIT_BAR_TEXT, { color: moveColor }]}>
          {isMoveMode ? "确定" : "移动"}
        </Text>
      </Bounceable>

      <Bounceable
        disabled={!canCreatePile}
        onPress={onCreatePile}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="layers-outline" size={22} color={pileColor} />
        <Text style={[EDIT_BAR_TEXT, { color: pileColor }]}>组合</Text>
      </Bounceable>

      <Bounceable
        disabled={!canDelete}
        onPress={onDelete}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="trash-outline" size={22} color={deleteColor} />
        <Text style={[EDIT_BAR_TEXT, { color: deleteColor }]}>删除</Text>
      </Bounceable>
    </GlassEditBar>
  );
});

export default ThoughtsSelectionEditBar;
