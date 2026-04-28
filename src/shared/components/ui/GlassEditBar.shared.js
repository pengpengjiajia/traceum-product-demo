/**
 * GlassEditBar — 毛玻璃悬浮编辑栏
 *
 * 严格遵循 sys-ui-design 六层嵌套模型：
 *   ① 变换容器
 *   ② 第3层阴影（氛围光）
 *   ③ 第2层阴影（弥散光）
 *   ④ 第1层阴影（本影）
 *   ⑤ 内容层（overflow:hidden → BlurView + 颜色叠加 + Rim Light）
 *   ⑥ children（按钮组）
 */

import React, { useRef, useEffect } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { FLOATING_PILL, SHADOW } from "@shared/theme";

const BAR_HEIGHT = 60;
const BAR_RADIUS = BAR_HEIGHT / 2;
const BASE_OPACITY = SHADOW.medium.shadowOpacity;
const BASE_RADIUS = SHADOW.medium.shadowRadius;

const GlassEditBarBase = ({
  children,
  bottom,
  style,
  isVisible = false,
  BlurComponent = null,
  includeSurfaceFill = false,
}) => {
  const insets = useSafeAreaInsets();
  const { isWallpaperDark } = useWallpaper();
  const defaultBottom = insets.bottom > 0 ? insets.bottom - 16 : 6;
  const finalBottom = bottom !== undefined ? bottom : defaultBottom;
  const shouldUseDenseBlur = Boolean(BlurComponent);
  const borderColor = shouldUseDenseBlur
    ? isWallpaperDark
      ? FLOATING_PILL.borderColorDark
      : FLOATING_PILL.borderColor
    : isWallpaperDark
      ? FLOATING_PILL.fallbackBorderColorDark
      : FLOATING_PILL.fallbackBorderColor;
  const borderBottomColor = shouldUseDenseBlur
    ? isWallpaperDark
      ? FLOATING_PILL.borderBottomColorDark
      : FLOATING_PILL.borderBottomColor
    : borderColor;
  const blurIntensity = isWallpaperDark
    ? FLOATING_PILL.blurIntensityDark
    : FLOATING_PILL.blurIntensityLight;
  const blurTint = isWallpaperDark ? FLOATING_PILL.tintDark : FLOATING_PILL.tintLight;
  const washColor = shouldUseDenseBlur
    ? isWallpaperDark
      ? FLOATING_PILL.washDark
      : FLOATING_PILL.washLight
    : isWallpaperDark
      ? FLOATING_PILL.fallbackWashDark
      : FLOATING_PILL.fallbackWashLight;
  const surfaceColor = shouldUseDenseBlur
    ? isWallpaperDark
      ? FLOATING_PILL.surfaceDark
      : FLOATING_PILL.surfaceLight
    : isWallpaperDark
      ? FLOATING_PILL.fallbackSurfaceDark
      : FLOATING_PILL.fallbackSurfaceLight;
  const bevelTopColor = isWallpaperDark
    ? FLOATING_PILL.bevelTopColorDark
    : FLOATING_PILL.bevelTopColorLight;
  const bevelBottomColor = isWallpaperDark
    ? FLOATING_PILL.bevelBottomColorDark
    : FLOATING_PILL.bevelBottomColorLight;

  const translateY = useRef(new Animated.Value(200)).current;
  const activeAnim = useRef(null);

  useEffect(() => {
    if (activeAnim.current) {
      activeAnim.current.stop();
    }

    if (isVisible) {
      activeAnim.current = Animated.spring(translateY, {
        toValue: 0,
        damping: 28,
        stiffness: 280,
        mass: 1,
        useNativeDriver: true,
      });
    } else {
      activeAnim.current = Animated.timing(translateY, {
        toValue: 200,
        duration: 280,
        useNativeDriver: true,
      });
    }
    activeAnim.current.start();
  }, [isVisible, translateY]);

  return (
    <Animated.View
      pointerEvents={isVisible ? "auto" : "none"}
      style={[
        styles.positionWrap,
        { bottom: finalBottom, transform: [{ translateY }] },
        styles.shadow3,
        style,
      ]}
    >
      <View style={styles.shadow2}>
        <View style={styles.shadow1}>
          <View
            style={[
              styles.contentClip,
              {
                borderColor,
                borderBottomColor,
              },
              includeSurfaceFill ? { backgroundColor: surfaceColor } : null,
            ]}
          >
            {BlurComponent ? (
              <BlurComponent
                intensity={blurIntensity}
                tint={blurTint}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <View
              style={[
                StyleSheet.absoluteFill,
                { backgroundColor: surfaceColor },
              ]}
              pointerEvents="none"
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.glassWash,
                { backgroundColor: washColor },
              ]}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.innerBevel,
                {
                  borderTopColor: bevelTopColor,
                  borderBottomColor: bevelBottomColor,
                },
              ]}
              pointerEvents="none"
            />
            <View style={styles.buttonRow}>{children}</View>
          </View>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  positionWrap: {
    position: "absolute",
    left: 24,
    right: 24,
    height: BAR_HEIGHT,
    borderCurve: "continuous",
  },
  shadow3: {
    borderRadius: BAR_RADIUS,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.3,
    shadowRadius: BASE_RADIUS * 2.5,
    elevation: 6,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadow2: {
    flex: 1,
    borderRadius: BAR_RADIUS,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.4,
    shadowRadius: BASE_RADIUS * 1.2,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadow1: {
    flex: 1,
    borderRadius: BAR_RADIUS,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY,
    shadowRadius: BASE_RADIUS,
    overflow: "visible",
    borderCurve: "continuous",
  },
  contentClip: {
    flex: 1,
    borderRadius: BAR_RADIUS,
    overflow: "hidden",
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
  glassWash: {},
  innerBevel: {
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderRadius: BAR_RADIUS,
  },
  buttonRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    paddingHorizontal: 10,
  },
});

export const EDIT_BAR_BTN = {
  alignItems: "center",
  justifyContent: "center",
  minWidth: 58,
  height: 52,
  paddingHorizontal: 8,
};
export const EDIT_BAR_DIVIDER = {
  display: "none",
};
export const EDIT_BAR_TEXT = {
  fontSize: 12,
  fontWeight: "500",
  lineHeight: 16,
  marginTop: 2,
  letterSpacing: 0,
};

export default GlassEditBarBase;
