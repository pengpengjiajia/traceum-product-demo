import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassEditBar, {
  EDIT_BAR_BTN,
  EDIT_BAR_DIVIDER,
  EDIT_BAR_TEXT,
} from "@shared/components/ui/GlassEditBar";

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

  return (
    <GlassEditBar isVisible={isVisible}>
      <Bounceable
        disabled={!hasSelection}
        onPress={onTogglePin}
        scaleTo={0.9}
        contentStyle={[EDIT_BAR_BTN, { opacity: hasSelection ? 1 : 0.4 }]}
      >
        <Ionicons name="pin" size={22} color={colors.primaryText} />
        <Text style={[EDIT_BAR_TEXT, { color: colors.primaryText }]}>
          {isPinnedSelection ? "取消" : "置顶"}
        </Text>
      </Bounceable>

      <View style={EDIT_BAR_DIVIDER} />

      <Bounceable
        disabled={!hasSelection}
        onPress={onMove}
        scaleTo={0.9}
        contentStyle={[EDIT_BAR_BTN, { opacity: hasSelection ? 1 : 0.4 }]}
      >
        <Ionicons name="folder-open-outline" size={21} color={colors.primaryText} />
        <Text style={[EDIT_BAR_TEXT, { color: colors.primaryText }]}>移动</Text>
      </Bounceable>

      <View style={EDIT_BAR_DIVIDER} />

      <Bounceable
        disabled={!canCreatePile}
        onPress={onCreatePile}
        scaleTo={0.9}
        contentStyle={[EDIT_BAR_BTN, { opacity: canCreatePile ? 1 : 0.4 }]}
      >
        <Ionicons name="layers-outline" size={22} color={colors.primaryText} />
        <Text style={[EDIT_BAR_TEXT, { color: colors.primaryText }]}>组合</Text>
      </Bounceable>

      <View style={EDIT_BAR_DIVIDER} />

      <Bounceable
        disabled={!hasSelection}
        onPress={onDelete}
        scaleTo={0.9}
        contentStyle={[EDIT_BAR_BTN, { opacity: hasSelection ? 1 : 0.4 }]}
      >
        <Ionicons name="trash-outline" size={22} color={colors.primaryText} />
        <Text style={[EDIT_BAR_TEXT, { color: colors.primaryText }]}>删除</Text>
      </Bounceable>
    </GlassEditBar>
  );
});

export default ThoughtsSelectionEditBar;
