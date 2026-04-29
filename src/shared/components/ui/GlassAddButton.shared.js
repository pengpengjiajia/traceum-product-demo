import React from "react";
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { GLASS_CONTROL, SHADOW, getFloatingGlassMaterial } from "@shared/theme";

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
