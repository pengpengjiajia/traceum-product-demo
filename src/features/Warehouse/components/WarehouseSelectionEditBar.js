import React from "react";
import { Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassEditBar, {
  EDIT_BAR_BTN as GLASS_BTN,
  EDIT_BAR_DIVIDER as GLASS_DIV,
  EDIT_BAR_TEXT as GLASS_TEXT,
} from "@shared/components/ui/GlassEditBar";

const EDIT_BAR_BTN = GLASS_BTN;
const EDIT_BAR_DIVIDER = GLASS_DIV;
const EDIT_BAR_TEXT = GLASS_TEXT;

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
  return (
    <GlassEditBar isVisible={isVisible}>
      <Bounceable
        disabled={!canTogglePin}
        onPress={onTogglePin}
        style={[EDIT_BAR_BTN, { opacity: canTogglePin ? 1 : 0.4 }]}
      >
        <Ionicons
          name={allPinned ? "pin" : "pin-outline"}
          size={22}
          color="#1C1C1E"
        />
        <Text style={[EDIT_BAR_TEXT, { color: "#1C1C1E" }]}>
          {allPinned ? "取消" : "置顶"}
        </Text>
      </Bounceable>

      <Text style={EDIT_BAR_DIVIDER} />

      <Bounceable
        disabled={!canMove}
        onPress={onMove}
        style={[EDIT_BAR_BTN, { opacity: canMove ? 1 : 0.4 }]}
      >
        <Ionicons
          name={isMoveReady ? "checkmark" : "folder-open-outline"}
          size={22}
          color="#1C1C1E"
        />
        <Text style={[EDIT_BAR_TEXT, { color: "#1C1C1E" }]}>
          {isMoveReady ? "确定" : "移动"}
        </Text>
      </Bounceable>

      <Text style={EDIT_BAR_DIVIDER} />

      <Bounceable
        disabled={!canCreateStack}
        onPress={onCreateStack}
        style={[EDIT_BAR_BTN, { opacity: canCreateStack ? 1 : 0.4 }]}
      >
        <Ionicons name="layers-outline" size={22} color="#1C1C1E" />
        <Text style={[EDIT_BAR_TEXT, { color: "#1C1C1E" }]}>组合</Text>
      </Bounceable>

      <Text style={EDIT_BAR_DIVIDER} />

      <Bounceable
        disabled={!canDelete}
        onPress={onDelete}
        style={[EDIT_BAR_BTN, { opacity: canDelete ? 1 : 0.4 }]}
      >
        <Ionicons name="trash-outline" size={22} color="#1C1C1E" />
        <Text style={[EDIT_BAR_TEXT, { color: "#1C1C1E" }]}>删除</Text>
      </Bounceable>
    </GlassEditBar>
  );
});

export default WarehouseSelectionEditBar;
