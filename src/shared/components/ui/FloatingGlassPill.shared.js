import React from "react";
import { View, StyleSheet } from "react-native";
import { useWallpaper } from "@shared/context/WallpaperContext";
import { FLOATING_PILL, SHADOW, getFloatingGlassMaterial } from "@shared/theme";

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
    const glassMaterial = getFloatingGlassMaterial({
      isDark: isWallpaperDark,
      materialVariant,
      supportsDenseBlur: supportsDenseBlur && Boolean(BlurComponent),
    });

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
              backgroundColor: "transparent",
              borderColor: glassMaterial.borderColor,
              borderBottomColor: glassMaterial.borderBottomColor,
            },
          ]}
        >
          {glassMaterial.shouldUseDenseBlur && BlurComponent ? (
            <BlurComponent
              tint={glassMaterial.blurTint}
              intensity={glassMaterial.blurIntensity}
              style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
            />
          ) : null}
          <View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: radius, backgroundColor: glassMaterial.surfaceColor },
            ]}
            pointerEvents="none"
          />
          <View
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: radius, backgroundColor: glassMaterial.washColor },
            ]}
            pointerEvents="none"
          />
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
