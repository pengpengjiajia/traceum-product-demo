/**
 * WarehouseHeader — 仓库 & 想法页共用顶部 Header
 *
 * Props:
 *   title?        string   — 显示标题，默认「仓库」
 *   page?         string   — 'warehouse' | 'thought'，预留（当前未用于样式分支）
 *   onSearch      () => void
 *   isEditing     boolean
 *   onToggleEdit  () => void
 */
import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme } from "@shared/context/ThemeContext";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { HOME_TEXT } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";

export default function WarehouseHeader({
  title,
  onSearch,
  isEditing,
  onToggleEdit,
}) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const COLORS = theme.colors;
  const displayTitle = title ?? t("warehouse.title", "仓库");

  return (
    <View style={s.row}>
      {/* 左侧标题 */}
      <Text style={s.title}>{displayTitle}</Text>

      {/* 右侧操作区 */}
      <View style={s.actions}>
        <ToolbarIconButton
          onPress={onToggleEdit}
          icon={isEditing ? "checkmark" : "create-outline"}
          color={isEditing ? "#1C1C1E" : COLORS.primaryText}
          style={s.actionBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />

        <ToolbarIconButton
          onPress={onSearch}
          icon="search-outline"
          color={COLORS.primaryText}
          style={s.actionBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: HOME_LAYOUT.header.paddingHorizontal,
    paddingTop: HOME_LAYOUT.header.paddingTop,
    paddingBottom: HOME_LAYOUT.header.paddingBottom,
  },
  title: {
    fontSize: HOME_TEXT.pageTitle.fontSize,
    lineHeight: HOME_TEXT.pageTitle.lineHeight,
    fontWeight: HOME_TEXT.pageTitle.fontWeight,
    color: HOME_TEXT.pageTitle.color,
    letterSpacing: HOME_TEXT.pageTitle.letterSpacing,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: HOME_LAYOUT.header.actionGap,
  },
  actionBtn: {
    width: HOME_LAYOUT.header.actionSize,
    height: HOME_LAYOUT.header.actionSize,
  },
});
