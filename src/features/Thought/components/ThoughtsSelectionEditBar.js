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
  colors,
  onTogglePin,
  onMove,
  onCreatePile,
  onDelete,
}) {
  const hasSelection = selectedCount > 0;
  const canCreatePile = selectedCount >= 2;
  const activeColor = colors.primaryText;
  const selectionColor = hasSelection ? activeColor : DISABLED_COLOR;
  const pileColor = canCreatePile ? activeColor : DISABLED_COLOR;

  return (
    <GlassEditBar isVisible={isVisible}>
      <Bounceable
        disabled={!hasSelection}
        onPress={onTogglePin}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons
          name={isPinnedSelection ? "pin" : "pin-outline"}
          size={22}
          color={selectionColor}
        />
        <Text style={[EDIT_BAR_TEXT, { color: selectionColor }]}>
          {isPinnedSelection ? "取消" : "置顶"}
        </Text>
      </Bounceable>

      <Bounceable
        disabled={!hasSelection}
        onPress={onMove}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="folder-open-outline" size={22} color={selectionColor} />
        <Text style={[EDIT_BAR_TEXT, { color: selectionColor }]}>移动</Text>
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
        disabled={!hasSelection}
        onPress={onDelete}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="trash-outline" size={22} color={selectionColor} />
        <Text style={[EDIT_BAR_TEXT, { color: selectionColor }]}>删除</Text>
      </Bounceable>
    </GlassEditBar>
  );
});

export default ThoughtsSelectionEditBar;
