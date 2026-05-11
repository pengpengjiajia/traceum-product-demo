import React from "react";
import { View, StyleSheet } from "react-native";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { GLASS, SHADOW, S } from "@shared/theme";

// 硬编码 base 值（SHADOW.medium 在 Android 上通过 S() 只返回 boxShadow，无 .shadowOpacity/.shadowRadius）
const BASE_OPACITY = 0.06;
const BASE_RADIUS = 3;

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
    ...S("#000", 0, 0, BASE_RADIUS * 2.5, BASE_OPACITY * 0.3),
    elevation: 0,
  },
  shadow2: {
    ...S("#000", 0, 0, BASE_RADIUS * 1.2, BASE_OPACITY * 0.4),
  },
  shadow1: {
    ...S("#000", 0, 0, BASE_RADIUS, BASE_OPACITY),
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
