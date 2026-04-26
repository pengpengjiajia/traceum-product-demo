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
    materialVariant = "default",
    supportsDenseBlur = false,
    BlurComponent = null,
  }) => {
    const { isWallpaperDark } = useWallpaper();
    const radius = height / 2;
    const isOverlayMaterial = materialVariant === "overlay";
    const shouldUseDenseBlur = supportsDenseBlur && Boolean(BlurComponent);
    const borderColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlayBorderColorDark
          : FLOATING_PILL.borderColorDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlayBorderColor
          : FLOATING_PILL.borderColor
      : isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlayFallbackBorderColorDark
          : FLOATING_PILL.fallbackBorderColorDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlayFallbackBorderColor
          : FLOATING_PILL.fallbackBorderColor;
    const borderBottomColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlayBorderBottomColorDark
          : FLOATING_PILL.borderBottomColorDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlayBorderBottomColor
          : FLOATING_PILL.borderBottomColor
      : borderColor;
    const surfaceColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlaySurfaceDark
          : FLOATING_PILL.surfaceDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlaySurfaceLight
          : FLOATING_PILL.surfaceLight
      : isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlayFallbackSurfaceDark
          : FLOATING_PILL.fallbackSurfaceDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlayFallbackSurfaceLight
          : FLOATING_PILL.fallbackSurfaceLight;
    const washColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlayWashDark
          : FLOATING_PILL.washDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlayWashLight
          : FLOATING_PILL.washLight
      : isWallpaperDark
        ? isOverlayMaterial
          ? FLOATING_PILL.overlayFallbackWashDark
          : FLOATING_PILL.fallbackWashDark
        : isOverlayMaterial
          ? FLOATING_PILL.overlayFallbackWashLight
          : FLOATING_PILL.fallbackWashLight;
    const blurIntensity = isWallpaperDark
      ? isOverlayMaterial
        ? FLOATING_PILL.overlayBlurIntensityDark
        : FLOATING_PILL.blurIntensityDark
      : isOverlayMaterial
        ? FLOATING_PILL.overlayBlurIntensityLight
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
