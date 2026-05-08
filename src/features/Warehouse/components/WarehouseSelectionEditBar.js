import React from "react";
import { Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import GlassEditBar, {
  EDIT_BAR_BTN as GLASS_BTN,
  EDIT_BAR_TEXT as GLASS_TEXT,
} from "@shared/components/ui/GlassEditBar";
import { useLanguage } from "@shared/i18n/LanguageContext";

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
  onTogglePin,
  onMove,
  onCreateStack,
  onDelete,
}) {
  const { t } = useLanguage();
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
          {allPinned ? t("common.unpin", "取消") : t("common.pin", "置顶")}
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
          {isMoveMode ? t("common.confirm", "确定") : t("common.move", "移动")}
        </Text>
      </Bounceable>

      <Bounceable
        disabled={!canCreateStack}
        onPress={onCreateStack}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="layers-outline" size={22} color={stackColor} />
        <Text style={[EDIT_BAR_TEXT, { color: stackColor }]}>{t("common.stack", "组合")}</Text>
      </Bounceable>

      <Bounceable
        disabled={!canDelete}
        onPress={onDelete}
        scaleTo={0.9}
        contentStyle={EDIT_BAR_BTN}
      >
        <Ionicons name="trash-outline" size={22} color={deleteColor} />
        <Text style={[EDIT_BAR_TEXT, { color: deleteColor }]}>{t("common.delete", "删除")}</Text>
      </Bounceable>
    </GlassEditBar>
  );
});

export default WarehouseSelectionEditBar;
