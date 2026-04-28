import React from "react";
import { Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassEditBar, {
  EDIT_BAR_BTN as GLASS_BTN,
  EDIT_BAR_TEXT as GLASS_TEXT,
} from "@shared/components/ui/GlassEditBar";

const EDIT_BAR_BTN = GLASS_BTN;
const EDIT_BAR_TEXT = GLASS_TEXT;
const ACTIVE_COLOR = "#1C1C1E";
const DISABLED_COLOR = "#8E8E93";

const WarehouseSelectionEditBar = React.memo(function WarehouseSelectionEditBar({
  isVisible,
  canTogglePin,
  canMove,
  canCreateStack,
  canDelete,
  allPinned,
  isMoveMode,
  isMoveReady,
  onTogglePin,
  onMove,
  onCreateStack,
  onDelete,
}) {
  const pinColor = canTogglePin ? ACTIVE_COLOR : DISABLED_COLOR;
  const moveColor = canMove ? ACTIVE_COLOR : DISABLED_COLOR;
  const stackColor = canCreateStack ? ACTIVE_COLOR : DISABLED_COLOR;
  const deleteColor = canDelete ? ACTIVE_COLOR : DISABLED_COLOR;

  return (
    <GlassEditBar isVisible={isVisible}>
      <Bounceable
        disabled={!canTogglePin}
        onPress={onTogglePin}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons
          name={allPinned ? "pin" : "pin-outline"}
          size={22}
          color={pinColor}
        />
        <Text style={[EDIT_BAR_TEXT, { color: pinColor }]}>
          {allPinned ? "取消" : "置顶"}
        </Text>
      </Bounceable>

      <Bounceable
        disabled={!canMove}
        onPress={onMove}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons
          name={isMoveReady ? "checkmark" : "folder-open-outline"}
          size={22}
          color={moveColor}
        />
        <Text style={[EDIT_BAR_TEXT, { color: moveColor }]}>
          {isMoveReady ? "确定" : "移动"}
        </Text>
      </Bounceable>

      <Bounceable
        disabled={!canCreateStack}
        onPress={onCreateStack}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="layers-outline" size={22} color={stackColor} />
        <Text style={[EDIT_BAR_TEXT, { color: stackColor }]}>组合</Text>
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

export default WarehouseSelectionEditBar;
