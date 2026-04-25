import React from "react";
import { View, StyleSheet } from "react-native";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { FLOATING_PILL, SHADOW } from "@shared/theme";

const FloatingGlassPillBase = React.memo(
  ({
    children,
    height = FLOATING_PILL.height,
    minWidth,
    style,
    contentStyle,
    supportsDenseBlur = false,
    BlurComponent = null,
  }) => {
    const { isWallpaperDark } = useWallpaper();
    const radius = height / 2;
    const shouldUseDenseBlur = supportsDenseBlur && Boolean(BlurComponent);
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
    const surfaceColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? FLOATING_PILL.surfaceDark
        : FLOATING_PILL.surfaceLight
      : isWallpaperDark
        ? FLOATING_PILL.fallbackSurfaceDark
        : FLOATING_PILL.fallbackSurfaceLight;
    const washColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? FLOATING_PILL.washDark
        : FLOATING_PILL.washLight
      : isWallpaperDark
        ? FLOATING_PILL.fallbackWashDark
        : FLOATING_PILL.fallbackWashLight;
    const blurIntensity = isWallpaperDark
      ? FLOATING_PILL.blurIntensityDark
      : FLOATING_PILL.blurIntensityLight;

    return (
      <View
        style={[
          styles.shadowWrap,
          { height, minWidth, borderRadius: radius },
          style,
        ]}
      >
        <View
          style={[
            styles.surface,
            {
              minWidth,
              height,
              borderRadius: radius,
              backgroundColor: surfaceColor,
              borderColor,
              borderBottomColor,
            },
          ]}
        >
          {shouldUseDenseBlur && BlurComponent ? (
            <BlurComponent
              tint={isWallpaperDark ? FLOATING_PILL.tintDark : FLOATING_PILL.tintLight}
              intensity={blurIntensity}
              style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
            />
          ) : null}
          <View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: radius, backgroundColor: washColor },
            ]}
            pointerEvents="none"
          />
          <View
            style={[
              styles.content,
              { minHeight: height, paddingHorizontal: FLOATING_PILL.paddingHorizontal },
              contentStyle,
            ]}
          >
            {children}
          </View>
        </View>
      </View>
    );
  },
);

FloatingGlassPillBase.displayName = "FloatingGlassPillBase";

const styles = StyleSheet.create({
  shadowWrap: {
    ...SHADOW.light,
    overflow: "visible",
    borderCurve: "continuous",
  },
  surface: {
    overflow: "hidden",
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default FloatingGlassPillBase;
