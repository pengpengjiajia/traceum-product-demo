import React from "react";
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { GLASS_CONTROL, SHADOW } from "@shared/theme";

const GlassIconButtonBase = React.memo(
  ({
    onPress,
    icon = "add",
    size = GLASS_CONTROL.size,
    iconSize = GLASS_CONTROL.iconSize,
    materialVariant = "default",
    iconColor,
    iconStyle,
    style,
    active = false,
    activeColor = "#007AFF",
    hitSlop,
    haptic = false,
    disabled = false,
    supportsDenseBlur = false,
    BlurComponent = null,
  }) => {
    const { isWallpaperDark } = useWallpaper();
    const radius = size / 2;
    const isOverlayMaterial = materialVariant === "overlay";
    const defaultIconColor = isWallpaperDark ? "#E5E5EA" : "#3C3C43";
    const finalIconColor = iconColor || defaultIconColor;
    const shouldUseDenseBlur = !active && supportsDenseBlur && Boolean(BlurComponent);
    const surfaceColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(255,255,255,0.14)"
          : GLASS_CONTROL.surfaceDark
        : isOverlayMaterial
          ? "rgba(255,255,255,0.62)"
          : GLASS_CONTROL.surfaceLight
      : isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(46,46,54,0.82)"
          : GLASS_CONTROL.fallbackSurfaceDark
        : isOverlayMaterial
          ? "rgba(255,255,255,0.88)"
          : GLASS_CONTROL.fallbackSurfaceLight;
    const washColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(255,255,255,0.36)"
          : GLASS_CONTROL.washDark
        : isOverlayMaterial
          ? "rgba(255,255,255,0.04)"
          : GLASS_CONTROL.washLight
      : isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(255,255,255,0.05)"
          : GLASS_CONTROL.fallbackWashDark
        : isOverlayMaterial
          ? "rgba(255,255,255,0.02)"
          : GLASS_CONTROL.fallbackWashLight;
    const blurIntensity = isWallpaperDark
      ? isOverlayMaterial
        ? 54
        : GLASS_CONTROL.blurIntensityDark
      : isOverlayMaterial
        ? 48
        : GLASS_CONTROL.blurIntensityLight;
    const borderColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(255,255,255,0.22)"
          : GLASS_CONTROL.borderColorDark
        : isOverlayMaterial
          ? "rgba(255,255,255,0.46)"
          : GLASS_CONTROL.borderColor
      : isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(255,255,255,0.18)"
          : GLASS_CONTROL.fallbackBorderColorDark
        : isOverlayMaterial
          ? "rgba(255,255,255,0.34)"
          : GLASS_CONTROL.fallbackBorderColor;
    const borderBottomColor = shouldUseDenseBlur
      ? isWallpaperDark
        ? isOverlayMaterial
          ? "rgba(255,255,255,0.14)"
          : GLASS_CONTROL.borderBottomColorDark
        : isOverlayMaterial
          ? "rgba(0,0,0,0.04)"
          : GLASS_CONTROL.borderBottomColor
      : borderColor;

    return (
      <Bounceable
        onPress={onPress}
        scaleTo={0.9}
        style={style}
        hitSlop={hitSlop || 8}
        haptic={haptic}
        disabled={disabled}
      >
        <View
          style={[
            styles.shadowAtmosphere,
            { width: size, height: size, borderRadius: radius },
            isWallpaperDark && !active && styles.shadowAtmosphereDark,
            active && styles.shadowWrapActive,
          ]}
        >
          <View
            style={[
              styles.shadowDiffuse,
              { width: size, height: size, borderRadius: radius },
              isWallpaperDark && !active && styles.shadowDiffuseDark,
              active && styles.shadowWrapActive,
            ]}
          >
            <View
              style={[
                styles.shadowCore,
                { width: size, height: size, borderRadius: radius },
                isWallpaperDark && !active && styles.shadowCoreDark,
                active && styles.shadowWrapActive,
              ]}
            >
              <View
                style={[
                  styles.surface,
                  { width: size, height: size, borderRadius: radius },
                  active
                    ? {
                        backgroundColor: activeColor,
                        borderColor: activeColor,
                        borderBottomColor: activeColor,
                      }
                    : {
                        backgroundColor: surfaceColor,
                        borderColor,
                        borderBottomColor,
                      },
                ]}
              >
                {!active && shouldUseDenseBlur && BlurComponent ? (
                  <>
                    <BlurComponent
                      tint={
                        isWallpaperDark ? GLASS_CONTROL.tintDark : GLASS_CONTROL.tintLight
                      }
                      intensity={blurIntensity}
                      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
                    />
                    <View
                      style={[
                        StyleSheet.absoluteFill,
                        { borderRadius: radius, backgroundColor: washColor },
                      ]}
                      pointerEvents="none"
                    />
                  </>
                ) : null}
                {!active && !shouldUseDenseBlur ? (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      { borderRadius: radius, backgroundColor: washColor },
                    ]}
                    pointerEvents="none"
                  />
                ) : null}
                <Ionicons
                  name={icon}
                  size={iconSize}
                  color={active ? "#FFF" : finalIconColor}
                  style={iconStyle}
                />
              </View>
            </View>
          </View>
        </View>
      </Bounceable>
    );
  },
);

GlassIconButtonBase.displayName = "GlassIconButtonBase";

const styles = StyleSheet.create({
  shadowAtmosphere: {
    shadowColor: "#1C1C1E",
    shadowOffset: SHADOW.medium.shadowOffset,
    shadowOpacity: SHADOW.medium.shadowOpacity * 0.3,
    shadowRadius: SHADOW.medium.shadowRadius * 2.5,
    elevation: 2,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadowAtmosphereDark: {
    shadowOpacity: 0.06,
  },
  shadowDiffuse: {
    shadowColor: "#1C1C1E",
    shadowOffset: SHADOW.medium.shadowOffset,
    shadowOpacity: SHADOW.medium.shadowOpacity * 0.4,
    shadowRadius: SHADOW.medium.shadowRadius * 1.2,
    elevation: 4,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadowDiffuseDark: {
    shadowOpacity: 0.08,
  },
  shadowCore: {
    shadowColor: "#1C1C1E",
    shadowOffset: SHADOW.medium.shadowOffset,
    shadowOpacity: SHADOW.medium.shadowOpacity,
    shadowRadius: SHADOW.medium.shadowRadius,
    elevation: 5,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadowCoreDark: {
    shadowOpacity: 0.2,
  },
  shadowWrapActive: {
    shadowOpacity: 0,
    elevation: 0,
  },
  surface: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
});

export default GlassIconButtonBase;
