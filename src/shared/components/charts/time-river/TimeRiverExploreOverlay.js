import React from "react";
import { View, Text, StyleSheet, Animated } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import { COLOR, FONT, RADIUS, SHADOW } from "@shared/theme";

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
          const LABEL_W = 124;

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
                  opacity: 0.32,
                }}
              />

              {dotY !== null && (
                <View
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    transform: [{ translateX: clampedX - 7 }, { translateY: dotY - 7 }],
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    backgroundColor: "rgba(245, 166, 35, 0.22)",
                    justifyContent: "center",
                    alignItems: "center",
                    shadowColor: "#F5A623",
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.28,
                    shadowRadius: 8,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: "rgba(255, 255, 255, 0.82)",
                  }}
                >
                  <View
                    style={{
                      width: 4.5,
                      height: 4.5,
                      borderRadius: 2.25,
                      backgroundColor: RIVER_COLOR,
                    }}
                  />
                </View>
              )}

              <View
                style={[
                  styles.exploreLabel,
                  {
                    transform: [
                      {
                        translateX: Math.max(
                          8,
                          Math.min(visualX - LABEL_W / 2, containerWidth - LABEL_W - 8),
                        ),
                      },
                    ],
                    width: LABEL_W,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={styles.exploreLabelText}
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
                style={[
                  styles.pearlCard,
                  {
                    transform: [
                      { translateX: cardX },
                      { translateY: Math.max(0, cardY) },
                    ],
                    width: CARD_W,
                  },
                ]}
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
              { translateX: activeDot.x - 12 },
              { translateY: activeDot.y - 12 },
              { scale: dotGlowScale },
            ],
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: "rgba(255, 215, 0, 0.16)",
            opacity: dotGlowOpacity,
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  exploreLabel: {
    position: "absolute",
    left: 0,
    top: 4,
    height: 24,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245, 166, 35, 0.16)",
    ...SHADOW.light,
  },
  exploreLabelText: {
    fontSize: FONT.micro,
    lineHeight: 14,
    fontWeight: FONT.semibold,
    color: "rgba(174, 105, 22, 0.86)",
    textAlign: "center",
    letterSpacing: 0,
  },
  pearlCard: {
    position: "absolute",
    left: 0,
    top: 0,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderRadius: RADIUS.standard,
    paddingHorizontal: 12,
    paddingVertical: 10,
    ...SHADOW.light,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(245, 166, 35, 0.16)",
  },
  cardTitle: {
    fontSize: FONT.caption,
    fontWeight: FONT.semibold,
    color: COLOR.textPrimary,
    lineHeight: 18,
    letterSpacing: 0,
  },
  cardSnippet: {
    fontSize: FONT.micro,
    fontWeight: FONT.medium,
    color: "rgba(60, 60, 67, 0.52)",
    lineHeight: 15,
    marginTop: 4,
    letterSpacing: 0,
  },
  cardMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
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
    fontSize: FONT.mini,
    fontWeight: FONT.medium,
    color: "rgba(60, 60, 67, 0.46)",
    lineHeight: 14,
    letterSpacing: 0,
  },
});
