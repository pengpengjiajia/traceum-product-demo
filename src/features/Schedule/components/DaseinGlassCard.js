import React from "react";
import { View, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { supportsDenseGlassBlur } from "@shared/platform/platformCapabilities";
import { GLASS, SHADOW } from "@shared/theme";

const BASE_OPACITY = SHADOW.medium.shadowOpacity;
const BASE_RADIUS = SHADOW.medium.shadowRadius;

const DaseinGlassCard = React.memo(function DaseinGlassCard({ children, ac, style }) {
  const { isWallpaperDark } = useWallpaper();
  const isDark = ac?.isDark ?? isWallpaperDark;
  const radius = GLASS.radius;
  const blurIntensity = isDark ? GLASS.blurIntensityDark : GLASS.blurIntensityLight;
  const blurTint = isDark ? GLASS.tintDark : GLASS.tintLight;
  const surfaceColor = isDark ? GLASS.surfaceDark : GLASS.surfaceLight;
  const washColor = isDark ? GLASS.washDark : GLASS.washLight;
  const borderColor = isDark ? GLASS.borderColorDark : GLASS.borderColor;
  const borderBottomColor = isDark ? GLASS.borderBottomColorDark : GLASS.borderBottomColor;
  const bevelTopColor = isDark ? GLASS.bevelTopColorDark : GLASS.bevelTopColorLight;
  const bevelBottomColor = isDark
    ? GLASS.bevelBottomColorDark
    : GLASS.bevelBottomColorLight;
  const shouldUseDenseBlur = supportsDenseGlassBlur;

  return (
    <View style={[styles.shadow3, { borderRadius: radius }, style]}>
      <View style={[styles.shadow2, { borderRadius: radius }]}>
        <View style={[styles.shadow1, { borderRadius: radius }]}>
          <View
            style={[
              styles.card,
              {
                borderRadius: radius,
                backgroundColor: surfaceColor,
                borderColor,
                borderBottomColor,
              },
            ]}
          >
            {shouldUseDenseBlur ? (
              <BlurView
                intensity={blurIntensity}
                tint={blurTint}
                style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
              />
            ) : null}
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  borderRadius: radius,
                  backgroundColor: washColor,
                },
              ]}
              pointerEvents="none"
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.bevel,
                {
                  borderRadius: radius,
                  borderTopColor: bevelTopColor,
                  borderBottomColor: bevelBottomColor,
                },
              ]}
              pointerEvents="none"
            />
            {children}
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  shadow3: {
    borderCurve: "continuous",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.3,
    shadowRadius: BASE_RADIUS * 2.5,
    elevation: 1,
  },
  shadow2: {
    borderCurve: "continuous",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.4,
    shadowRadius: BASE_RADIUS * 1.2,
  },
  shadow1: {
    borderCurve: "continuous",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY,
    shadowRadius: BASE_RADIUS,
    elevation: 3,
  },
  card: {
    overflow: "hidden",
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
  },
  bevel: {
    borderCurve: "continuous",
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});

export default DaseinGlassCard;
