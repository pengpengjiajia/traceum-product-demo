import React from "react";
import { View, Text, StyleSheet, Animated } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import { SHADOW } from "@shared/theme";

import { interpolateYOnCurve } from "../useTimeRiverData";
import { RIVER_COLOR } from "./timeRiverPaths";

export default function TimeRiverExploreOverlay({
  exploreOpacityAnim,
  exploreX,
  PAD_X,
  PAD_TOP,
  BOTTOM_Y,
  realPtsRef,
  containerWidth,
  formatExploreDate,
  xToDateInfo,
  exploreDate,
  explorePearl,
  handlePearlCardPress,
  activeDot,
  hasData,
  isExploring,
  dotGlowScale,
  dotGlowOpacity,
}) {
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: exploreOpacityAnim }]}
      >
        {(() => {
          const visualX = exploreX + PAD_X;
          const pts = realPtsRef.current;
          let clampedX = visualX;
          let dotY = null;

          if (pts && pts.length >= 2) {
            clampedX = Math.max(pts[0].x, Math.min(visualX, pts[pts.length - 1].x));
            dotY = interpolateYOnCurve(pts, clampedX);
          }

          return (
            <>
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  top: PAD_TOP,
                  transform: [{ translateX: clampedX - 0.5 }],
                  width: 1,
                  height: Math.max(0, BOTTOM_Y - PAD_TOP),
                  backgroundColor: RIVER_COLOR,
                  opacity: 0.6,
                }}
              />

              {dotY !== null && (
                <View
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    transform: [{ translateX: clampedX - 6 }, { translateY: dotY - 6 }],
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: RIVER_COLOR,
                    opacity: 0.85,
                    justifyContent: "center",
                    alignItems: "center",
                    shadowColor: "#F5A623",
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.8,
                    shadowRadius: 6,
                  }}
                >
                  <View
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: 2.5,
                      backgroundColor: "#FFFFFF",
                    }}
                  />
                </View>
              )}

              <View
                style={{
                  position: "absolute",
                  left: 0,
                  top: -18,
                  transform: [
                    {
                      translateX: Math.max(
                        0,
                        Math.min(visualX - 40, containerWidth - 80),
                      ),
                    },
                  ],
                  backgroundColor: "rgba(245,166,35,0.12)",
                  borderRadius: 8,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: RIVER_COLOR,
                    letterSpacing: -0.2,
                  }}
                >
                  {(() => {
                    let timeStr = "";
                    if (xToDateInfo) {
                      const info = xToDateInfo(exploreX);
                      const mins = Math.max(
                        0,
                        Math.min(1439, Math.round(info.dayProgress * 1440)),
                      );
                      const h = Math.floor(mins / 60);
                      const m = Math.floor(mins % 60);
                      timeStr = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}  `;
                    }
                    return `${timeStr}${formatExploreDate(exploreDate)}`;
                  })()}
                </Text>
              </View>
            </>
          );
        })()}
      </Animated.View>

      {isExploring &&
        explorePearl &&
        (() => {
          const pts = realPtsRef.current;
          const visualX = exploreX + PAD_X;
          let clampedX2 = visualX;
          let dotY2 = null;
          if (pts && pts.length >= 2) {
            clampedX2 = Math.max(pts[0].x, Math.min(visualX, pts[pts.length - 1].x));
            dotY2 = interpolateYOnCurve(pts, clampedX2);
          }
          if (dotY2 === null) return null;

          const pearlTime = new Date(explorePearl.created_at);
          const pearlH = String(pearlTime.getHours()).padStart(2, "0");
          const pearlM = String(pearlTime.getMinutes()).padStart(2, "0");
          const CARD_W = 180;
          const cardX = Math.max(
            4,
            Math.min(clampedX2 - CARD_W / 2, containerWidth - CARD_W - 4),
          );
          const cardY = dotY2 - (explorePearl.snippet ? 84 : 58);

          return (
            <Animated.View
              pointerEvents="box-none"
              style={[StyleSheet.absoluteFill, { opacity: exploreOpacityAnim }]}
            >
              <Bounceable
                onPress={handlePearlCardPress}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  transform: [
                    { translateX: cardX },
                    { translateY: Math.max(0, cardY) },
                  ],
                  width: CARD_W,
                  backgroundColor: "rgba(255,255,255,0.92)",
                  borderRadius: 20,
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  ...SHADOW.light,
                  shadowColor: "#F5A623",
                  borderWidth: 0.5,
                  borderColor: "rgba(245,166,35,0.2)",
                }}
              >
                <Text
                  numberOfLines={1}
                  style={styles.cardTitle}
                >
                  {explorePearl.title}
                </Text>
                {explorePearl.snippet ? (
                  <Text numberOfLines={2} style={styles.cardSnippet}>
                    {explorePearl.snippet}
                  </Text>
                ) : null}
                <View style={styles.cardMetaRow}>
                  <View style={styles.cardMetaDot} />
                  <Text style={styles.cardMetaText}>
                    {`${pearlH}:${pearlM}`}
                    {`  ${explorePearl.source === "diary" ? "日记" : "想法"}`}
                  </Text>
                </View>
              </Bounceable>
            </Animated.View>
          );
        })()}

      {activeDot && hasData && !isExploring && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transform: [
              { translateX: activeDot.x - 10 },
              { translateY: activeDot.y - 10 },
              { scale: dotGlowScale },
            ],
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: "rgba(255,215,0,0.3)",
            opacity: dotGlowOpacity,
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  cardTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1A1A1A",
    lineHeight: 16,
    letterSpacing: -0.2,
  },
  cardSnippet: {
    fontSize: 11,
    fontWeight: "400",
    color: "rgba(0,0,0,0.45)",
    lineHeight: 15,
    marginTop: 3,
  },
  cardMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 4,
  },
  cardMetaDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: RIVER_COLOR,
    opacity: 0.6,
  },
  cardMetaText: {
    fontSize: 10,
    fontWeight: "500",
    color: "rgba(0,0,0,0.35)",
    letterSpacing: -0.1,
  },
});
