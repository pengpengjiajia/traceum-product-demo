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
import { GLASS_CONTROL, SHADOW } from "@shared/theme";

const BAR_HEIGHT = 64;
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
  const borderColor = isWallpaperDark
    ? GLASS_CONTROL.borderColorDark
    : GLASS_CONTROL.borderColor;
  const borderBottomColor = isWallpaperDark
    ? GLASS_CONTROL.borderBottomColorDark
    : GLASS_CONTROL.borderBottomColor;
  const blurIntensity = isWallpaperDark
    ? GLASS_CONTROL.blurIntensityDark
    : GLASS_CONTROL.blurIntensityLight;
  const blurTint = isWallpaperDark ? GLASS_CONTROL.tintDark : GLASS_CONTROL.tintLight;
  const washColor = isWallpaperDark ? GLASS_CONTROL.washDark : GLASS_CONTROL.washLight;
  const surfaceColor = isWallpaperDark
    ? GLASS_CONTROL.surfaceDark
    : GLASS_CONTROL.surfaceLight;
  const bevelTopColor = isWallpaperDark
    ? "rgba(255, 255, 255, 0.4)"
    : "rgba(255, 255, 255, 0.7)";
  const bevelBottomColor = isWallpaperDark
    ? "rgba(0, 0, 0, 0.3)"
    : "rgba(0, 0, 0, 0.05)";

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
    left: 16,
    right: 16,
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
    justifyContent: "space-around",
    paddingHorizontal: 8,
  },
});

export const EDIT_BAR_BTN = { alignItems: "center", paddingHorizontal: 16 };
export const EDIT_BAR_DIVIDER = {
  width: 1,
  height: 28,
  backgroundColor: "rgba(0,0,0,0.08)",
};
export const EDIT_BAR_TEXT = { fontSize: 13, fontWeight: "600", marginTop: 2 };

export default GlassEditBarBase;
