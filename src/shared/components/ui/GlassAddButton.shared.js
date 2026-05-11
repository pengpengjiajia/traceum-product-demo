import React from "react";
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { isAndroid } from "@shared/platform/platformCapabilities";
import { GLASS_CONTROL, S, getFloatingGlassMaterial } from "@shared/theme";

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
    const defaultIconColor = isWallpaperDark ? "#E5E5EA" : "#3C3C43";
    const finalIconColor = iconColor || defaultIconColor;
    const canUseDenseBlur = !active && supportsDenseBlur && Boolean(BlurComponent);
    const glassMaterial = getFloatingGlassMaterial({
      isDark: isWallpaperDark,
      materialVariant,
      supportsDenseBlur: canUseDenseBlur,
    });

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
                        backgroundColor: "transparent",
                        borderColor: glassMaterial.borderColor,
                        borderBottomColor: glassMaterial.borderBottomColor,
                      },
                ]}
              >
                {!active && glassMaterial.shouldUseDenseBlur && BlurComponent ? (
                  <>
                    <BlurComponent
                      tint={glassMaterial.blurTint}
                      intensity={glassMaterial.blurIntensity}
                      style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
                    />
                  </>
                ) : null}
                {!active ? (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        borderRadius: radius,
                        backgroundColor: glassMaterial.surfaceColor,
                      },
                    ]}
                    pointerEvents="none"
                  />
                ) : null}
                {!active ? (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      { borderRadius: radius, backgroundColor: glassMaterial.washColor },
                    ]}
                    pointerEvents="none"
                  />
                ) : null}
                {!active ? (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        borderRadius: radius,
                        borderTopWidth: StyleSheet.hairlineWidth * 2,
                        borderTopColor: glassMaterial.bevelTopColor,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: glassMaterial.bevelBottomColor,
                        borderLeftColor: "transparent",
                        borderRightColor: "transparent",
                      },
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
  // Android: 外两层清零（boxShadow 硬叠加会过重），iOS 保留三层
  shadowAtmosphere: {
    ...(isAndroid ? {} : S("#1C1C1E", 0, 1, 3, 0.012)),
    elevation: 0,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadowAtmosphereDark: {
    ...(isAndroid ? {} : S("#1C1C1E", 0, 1, 3, 0.04)),
  },
  shadowDiffuse: {
    ...(isAndroid ? {} : S("#1C1C1E", 0, 0.5, 2, 0.018)),
    elevation: 0,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadowDiffuseDark: {
    ...(isAndroid ? {} : S("#1C1C1E", 0, 0.5, 2, 0.06)),
  },
  shadowCore: {
    ...S("#1C1C1E", 0, 0.5, 1, 0.02),
    elevation: 0,
    overflow: "visible",
    borderCurve: "continuous",
  },
  shadowCoreDark: {
    ...S("#1C1C1E", 0, 0.5, 1, 0.08),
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
