/**
 * StatusSection — 实体状态选择区
 *
 * 材质说明：
 * - 保留当前状态按钮的选中动画语义
 * - 玻璃参数统一读取共享 GLASS token
 * - 不再在 feature 层复制独立的 blur / wash / rim / bevel 常量
 */

import React, { useRef, useEffect } from "react";
import { View, Text, Animated, Pressable, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import styles, {
  ENTITY_DETAIL_SPACING,
  STATUS_OPTIONS_STANDARD,
} from "../screens/AddItemScreen.styles";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import { isAndroid } from "@shared/platform/platformCapabilities";
import { COLOR, GLASS, PILL, SHADOW } from "@shared/theme";
import {
  getWarehouseStatusHint,
  getWarehouseStatusLabel,
} from "../utils/displayLabels";

const BTN_R = isAndroid ? 16 : 20;
// 白底可见方案（GlassCard 内部白底环境）：
//   未选中 = iOS 系统灰 10%（可见的灰调）
//   选中   = 近不透明白 + 深黑阴影（浮起来的白卡）
const SEL_SHD = COLOR.textPrimary;

// ─── 单个状态按钮（含完整毛玻璃材质）────────────────────────
const GlassStatusButton = React.memo(({ option, isActive, onPress, isDark, disabled }) => {
  const glowAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(glowAnim, {
      toValue: isActive ? 1 : 0,
      duration: isActive ? 200 : 150,
      useNativeDriver: false,
    }).start();
  }, [isActive, glowAnim]);

  const shadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.06, 0.18],
  });
  const shadowRadius = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 10],
  });
  const shadowColor = SEL_SHD;
  const bgColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      isDark ? PILL.inactiveFillDark : PILL.inactiveFillLight,
      isDark ? PILL.selectedFillDark : PILL.selectedFillLight,
    ],
  });
  const rimColor = isActive
    ? isDark
      ? PILL.selectedBorderDark
      : PILL.selectedBorderLight
    : isDark
      ? PILL.inactiveBorderDark
      : PILL.inactiveBorderLight;
  const rimBottomColor = isActive
    ? isDark
      ? PILL.selectedBorderBottomDark
      : PILL.selectedBorderBottomLight
    : isDark
      ? PILL.inactiveBorderBottomDark
      : PILL.inactiveBorderBottomLight;
  const bevelTopColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      isDark ? GLASS.bevelTopColorDark : GLASS.bevelTopColorLight,
      "rgba(255,255,255,0.25)",
    ],
  });
  const bevelBottomColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      isDark ? GLASS.bevelBottomColorDark : GLASS.bevelBottomColorLight,
      "rgba(0,0,0,0.15)",
    ],
  });
  const textColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [isDark ? "#1C1C1E" : "#8E8E93", "#1C1C1E"],
  });
  const blurIntensity = isDark ? GLASS.blurIntensityDark : GLASS.blurIntensityLight;
  const blurTint = isDark ? GLASS.tintDark : GLASS.tintLight;

  // Android: 单层 boxShadow + opacity 动画模拟选中阴影
  // iOS: 原三层 legacy shadow 动画（原生高质量高斯）
  const androidShadowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const ShadowWrapper = isAndroid
    ? ({ children: c }) => (
        <View
          style={{
            flex: 1,
            borderRadius: BTN_R,
            borderCurve: "continuous",
            boxShadow: isActive
              ? "0px 0px 10px 0px rgba(0,0,0,0.15)"
              : "0px 0px 3px 0px rgba(0,0,0,0.06)",
          }}
        >
          {c}
        </View>
      )
    : ({ children: c }) => (
        <Animated.View
          style={{
            flex: 1,
            borderRadius: BTN_R,
            borderCurve: "continuous",
            shadowColor,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: Animated.multiply(shadowOpacity, 0.3),
            shadowRadius: Animated.multiply(shadowRadius, 2.5),
          }}
        >
          <Animated.View
            style={{
              flex: 1,
              borderRadius: BTN_R,
              borderCurve: "continuous",
              shadowColor,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: Animated.multiply(shadowOpacity, 0.4),
              shadowRadius: Animated.multiply(shadowRadius, 1.2),
            }}
          >
            <Animated.View
              style={{
                flex: 1,
                borderRadius: BTN_R,
                borderCurve: "continuous",
                shadowColor,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity,
                shadowRadius,
              }}
            >
              {c}
            </Animated.View>
          </Animated.View>
        </Animated.View>
      );

  return (
    <ShadowWrapper>
          <Animated.View
            style={{
              flex: 1,
              borderRadius: BTN_R,
              borderCurve: "continuous",
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: rimColor,
              borderBottomColor: rimBottomColor,
              overflow: "hidden",
            }}
          >
            {!isAndroid && (
              <BlurView
                intensity={isActive ? 0 : blurIntensity}
                tint={blurTint}
                style={StyleSheet.absoluteFill}
              />
            )}
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor }]} />
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: BTN_R,
                  borderCurve: "continuous",
                  borderWidth: StyleSheet.hairlineWidth,
                  borderTopWidth: StyleSheet.hairlineWidth * 2,
                  borderTopColor: bevelTopColor,
                  borderBottomColor: bevelBottomColor,
                  borderLeftColor: "transparent",
                  borderRightColor: "transparent",
                },
              ]}
            />
            <Pressable
              onPress={onPress}
              disabled={disabled}
              accessibilityState={{ disabled, selected: isActive }}
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingVertical: isAndroid ? 8 : 12,
              }}
            >
              <Text style={{ fontSize: isAndroid ? 14 : 17, marginBottom: isAndroid ? 2 : 4 }}>{option.icon}</Text>
              <Animated.Text
                style={{
                  fontSize: isAndroid ? 10 : 11,
                  fontWeight: isActive ? "600" : "500",
                  color: textColor,
                }}
              >
                {option.label}
              </Animated.Text>
            </Pressable>
          </Animated.View>
    </ShadowWrapper>
  );
});
GlassStatusButton.displayName = "GlassStatusButton";

// ─── 主组件 ─────────────────────────────────────────────────
export default function StatusSection({
  status,
  isBasicInfoEditing,
  handleStatusChange,
  setStatus,
}) {
  const ac = useAdaptiveColors("warehouse");
  const { t } = useLanguage();
  const isFarewellLocked = status === "告别";
  const statusOptions = STATUS_OPTIONS_STANDARD.map((option) => ({
    ...option,
    label: getWarehouseStatusLabel(option.key, t),
  }));

  return (
    <View
      style={{
        marginBottom: ENTITY_DETAIL_SPACING.sectionGap,
        paddingHorizontal: ENTITY_DETAIL_SPACING.sectionX,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: ENTITY_DETAIL_SPACING.sectionHeaderGap,
        }}
      >
        <Text style={[styles.sectionHeading, { marginBottom: 0 }]}>
          {t("warehouse.detail.entityStatus", "实体状态")}
        </Text>
        {isBasicInfoEditing && !isFarewellLocked && (
          <InlineIconButton
            onPress={() => setStatus(null)}
            icon="close-circle-outline"
            size={20}
            iconSize={20}
            color="#8E8E93"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          />
        )}
      </View>

      <View style={btnRow}>
        {statusOptions.map((option) => (
          <GlassStatusButton
            key={option.key}
            option={option}
            isActive={status === option.key}
            onPress={() => handleStatusChange(option.key)}
            isDark={ac.isDark}
            disabled={isFarewellLocked}
          />
        ))}
      </View>

      {["正在使用", "冷落期", "告别"].includes(status) && (
        <Text style={styles.statusHintText}>
          {getWarehouseStatusHint(status, t)}
        </Text>
      )}
    </View>
  );
}

// 按钮行样式（inline 避免和 StyleSheet 中的旧 statusButtonsRow 冲突）
const btnRow = {
  flexDirection: "row",
  gap: isAndroid ? 6 : 8,
  marginBottom: 4,
  paddingVertical: isAndroid ? 4 : 8,
  overflow: "visible",
};
