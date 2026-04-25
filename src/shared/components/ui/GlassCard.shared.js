import React from "react";
import { View, StyleSheet } from "react-native";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { GLASS, SHADOW } from "@shared/theme";

const BASE_OPACITY = SHADOW.medium.shadowOpacity;
const BASE_RADIUS = SHADOW.medium.shadowRadius;

const GlassCardBase = React.memo(
  ({ children, style, allowOverflow = false, BlurComponent = null }) => {
    const { isWallpaperDark } = useWallpaper();
    const overflowStyle = allowOverflow ? styles.overflowVisible : null;
    const radius = GLASS.radius;
    const blurIntensity = isWallpaperDark
      ? GLASS.blurIntensityDark
      : GLASS.blurIntensityLight;
    const blurTint = isWallpaperDark ? GLASS.tintDark : GLASS.tintLight;
    const surfaceColor = isWallpaperDark ? GLASS.surfaceDark : GLASS.surfaceLight;
    const washColor = isWallpaperDark ? GLASS.washDark : GLASS.washLight;
    const borderColor = isWallpaperDark ? GLASS.borderColorDark : GLASS.borderColor;
    const borderBottomColor = isWallpaperDark
      ? GLASS.borderBottomColorDark
      : GLASS.borderBottomColor;

    return (
      <View style={[styles.shadow3, overflowStyle, style]}>
        <View style={[styles.shadow2, overflowStyle]}>
          <View style={[styles.shadow1, overflowStyle]}>
            <View
              style={[
                styles.card,
                overflowStyle,
                {
                  borderRadius: radius,
                  backgroundColor: surfaceColor,
                  borderColor,
                  borderBottomColor,
                },
              ]}
            >
              {BlurComponent ? (
                <BlurComponent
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
              <View style={[styles.cardInner, overflowStyle]}>{children}</View>
            </View>
          </View>
        </View>
      </View>
    );
  },
);

GlassCardBase.displayName = "GlassCardBase";

const styles = StyleSheet.create({
  overflowVisible: {
    overflow: "visible",
  },
  shadow3: {
    marginBottom: GLASS.marginBottom,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.3,
    shadowRadius: BASE_RADIUS * 2.5,
    elevation: 6,
  },
  shadow2: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY * 0.4,
    shadowRadius: BASE_RADIUS * 1.2,
  },
  shadow1: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: BASE_OPACITY,
    shadowRadius: BASE_RADIUS,
  },
  card: {
    flex: 1,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardInner: {
    flex: 1,
    paddingHorizontal: GLASS.paddingHorizontal,
    paddingVertical: GLASS.paddingVertical,
  },
});

export default GlassCardBase;
