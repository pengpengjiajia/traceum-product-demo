/**
 * PageSheetHeader — 详情 Modal 顶栏
 *
 * 历史命名保留，但语义已升级为跨平台详情 Modal 头部。
 * 统一所有详情 Modal 的头部样式：
 *   左侧关闭 | 中间标题/自定义内容 | 右侧操作（可选）
 *
 * Props:
 *   onClose       — 关闭回调
 *   title         — 中间标题文字（与 center 二选一）
 *   center        — 中间自定义内容 ReactNode（与 title 二选一）
 *   closeIcon     — 关闭按钮图标名（默认 'chevron-down'）
 *   closeLabel    — 关闭按钮文字（如 '取消'，与 closeIcon 二选一）
 *   showClose     — 是否显示左侧关闭按钮（默认 true；false 时保留占位）
 *   right         — 右侧自定义 ReactNode
 *   rightLabel    — 右侧按钮文字（简写）
 *   rightOnPress  — 右侧按钮回调（简写）
 *   rightDisabled — 右侧按钮禁用
 *   rightStyle    — 右侧按钮额外样式
 *   backgroundColor — 头部背景色
 *   borderColor   — 底部分割线颜色（传 'none' 禁用）
 */

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { TOOLBAR_ICON } from "@shared/theme";
import Bounceable from "./Bounceable";
import ToolbarIconButton from "./ToolbarIconButton";

export default function PageSheetHeader({
  onClose,
  title,
  center,
  closeIcon = "chevron-down",
  closeLabel,
  showClose = true,
  right,
  rightLabel,
  rightOnPress,
  rightDisabled = false,
  rightStyle,
  backgroundColor,
  borderColor,
}) {
  const ac = useAdaptiveColors("schedule");
  const insets = useSafeAreaInsets();
  const bg = backgroundColor || ac.modalBg || ac.pageBg;
  const border =
    borderColor === "none"
      ? "transparent"
      : borderColor || (ac.isDark ? "rgba(255,255,255,0.06)" : "#E5E5EA");
  const centerNode =
    center ||
    (title ? (
      <Text style={[st.title, { color: ac.text1 }]} numberOfLines={1}>
        {title}
      </Text>
    ) : null);

  return (
    <View
      style={[
        st.header,
        {
          backgroundColor: bg,
          borderBottomColor: border,
          paddingTop: Math.max(insets.top, 0) + 4,
        },
      ]}
    >
      {/* 左：关闭 */}
      {!showClose ? (
        <View style={st.iconBtn} pointerEvents="none" />
      ) : closeLabel ? (
        <Bounceable
          onPress={onClose}
          contentStyle={st.labelBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={[st.closeLabel, { color: ac.text3 }]}>{closeLabel}</Text>
        </Bounceable>
      ) : (
        <ToolbarIconButton
          onPress={onClose}
          icon={closeIcon}
          color={ac.text3}
          iconSize={TOOLBAR_ICON.plain}
          style={st.iconBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        />
      )}

      {/* 中: 标题或自定义 */}
      {centerNode ? (
        <View pointerEvents="box-none" style={st.centerLayer}>
          {centerNode}
        </View>
      ) : null}

      {/* 右: 自定义或按钮 */}
      {right ||
        (rightLabel ? (
          <Bounceable
            onPress={rightOnPress}
            disabled={rightDisabled}
            contentStyle={[
              st.rightBtn,
              { backgroundColor: ac.isDark ? "#FFF" : "#1C1C1E" },
              rightStyle,
            ]}
          >
            <Text
              style={[
                st.rightLabel,
                { color: ac.isDark ? "#000" : "#FFF", opacity: rightDisabled ? 0.4 : 1 },
              ]}
            >
              {rightLabel}
            </Text>
          </Bounceable>
        ) : (
          <View style={st.iconBtn} />
        ))}
    </View>
  );
}

const st = StyleSheet.create({
  header: {
    position: "relative",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 6,
    minHeight: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconBtn: {
    width: 36,
    height: 36,
  },
  labelBtn: {
    minWidth: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  closeLabel: {
    fontSize: 17,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },
  centerLayer: {
    position: "absolute",
    left: 72,
    right: 72,
    bottom: 6,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  rightBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  rightLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
});
