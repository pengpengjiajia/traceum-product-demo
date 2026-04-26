import React, { useCallback, useMemo } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Bounceable from "@shared/components/ui/Bounceable";
import useEnergySwipe from "../hooks/useEnergySwipe";
import {
  ACTION_DOT_CENTER,
  RAIL_W,
} from "./breathing-timeline/BreathingTimeline.constants";
import styles from "./DaseinView.styles";
import { PROJECTED_ACTION_LABEL_H } from "./tidal-flow/timelineLayout";

const MOOD_OPTIONS = [
  { value: 1, emoji: "😣" },
  { value: 2, emoji: "😐" },
  { value: 3, emoji: "😊" },
  { value: 4, emoji: "🔥" },
];

export default function ProjectedTimelineAction({
  row,
  selectedDate,
  onPress,
  onEnergyFill,
  onScrollLock,
  onCancelCheckIn,
  linkedThoughts,
  onThoughtPress,
  onPointerLayout,
  ac,
  zIndex,
}) {
  const { action, dotY, labelTop, showTimeLabel } = row;
  const checked = !!action._isChecked;
  const color = action._soul?.color || "#8EA0B8";
  const actionTitle = action.title?.trim() || "行动";
  const tagLabel = action._contextText || "";
  const firstThought = linkedThoughts?.[0] || null;
  const labelCenterY = labelTop + ACTION_DOT_CENTER;
  const connectorTop = Math.min(dotY, labelCenterY);
  const connectorH = Math.abs(labelCenterY - dotY);

  const {
    fillWidth,
    fillOpacity,
    isDragging,
    displayMinutes,
    isInCancelZone,
    showMoodPicker,
    moodFade,
    handleMoodSelect,
    panHandlers,
    onRowLayout,
  } = useEnergySwipe({
    action,
    checked,
    selectedDate,
    onEnergyFill,
    onPress,
    onScrollLock,
    onCancelCheckIn,
  });

  const nativeGesture = useMemo(() => Gesture.Native(), []);

  const handleActionLayout = useCallback(
    (event) => {
      onRowLayout?.(event);
      onPointerLayout?.(action.id, {
        y: dotY - 1,
        height: 2,
      });
    },
    [action.id, dotY, onPointerLayout, onRowLayout],
  );

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        zIndex,
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: dotY - 10,
          left: 0,
          width: RAIL_W,
          height: 20,
          overflow: "visible",
          zIndex: 2,
        }}
      >
        {showTimeLabel && (
          <Text
            style={{
              position: "absolute",
              right: 13,
              top: 3,
              fontSize: 10,
              lineHeight: 12,
              fontWeight: "600",
              color: ac?.text3 || "#8E8E93",
              fontVariant: ["tabular-nums"],
              letterSpacing: -0.1,
            }}
          >
            {action.start_time}
          </Text>
        )}
        <View
          style={{
            position: "absolute",
            right: 0,
            top: 6,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: color,
            opacity: checked ? 0.42 : 0.86,
          }}
        />
      </View>

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: RAIL_W + 4,
          top: dotY,
          width: 18,
          height: StyleSheet.hairlineWidth,
          backgroundColor: color,
          opacity: 0.22,
        }}
      />

      {connectorH > 4 && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: RAIL_W + 20,
            top: connectorTop,
            width: StyleSheet.hairlineWidth,
            height: connectorH,
            backgroundColor: color,
            opacity: 0.16,
          }}
        />
      )}

      <GestureDetector gesture={nativeGesture}>
        <View
          onLayout={handleActionLayout}
          style={{
            position: "absolute",
            left: RAIL_W + 26,
            right: 0,
            top: labelTop,
            minHeight: PROJECTED_ACTION_LABEL_H,
            justifyContent: "center",
            overflow: "visible",
          }}
          {...panHandlers}
        >
          <View
            style={{
              alignSelf: "flex-start",
              maxWidth: "100%",
              minHeight: 40,
              justifyContent: "center",
              borderRadius: 20,
              paddingHorizontal: 8,
              paddingVertical: 4,
              overflow: "hidden",
            }}
          >
            <Animated.View
              style={[
                styles.energyFillBase,
                {
                  width: fillWidth,
                  opacity: fillOpacity,
                  backgroundColor: `${color}18`,
                  shadowColor: color,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.25,
                  shadowRadius: 10,
                  elevation: 4,
                },
              ]}
            />
            <View style={{ zIndex: 2, minWidth: 0 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "baseline",
                  minWidth: 0,
                }}
              >
                {!showTimeLabel && (
                  <Text
                    style={{
                      fontSize: 10,
                      lineHeight: 14,
                      fontWeight: "600",
                      color,
                      fontVariant: ["tabular-nums"],
                      opacity: 0.7,
                      marginRight: 6,
                    }}
                  >
                    {action.start_time}
                  </Text>
                )}
                <Text
                  style={{
                    flexShrink: 1,
                    fontSize: 17,
                    lineHeight: 22,
                    fontWeight: "600",
                    color: checked
                      ? ac?.text3 || "#8E8E93"
                      : ac?.text1 || "#1C1C1E",
                    letterSpacing: -0.2,
                    opacity: checked ? 0.62 : 1,
                  }}
                  numberOfLines={1}
                >
                  {actionTitle}
                </Text>
              </View>

              {(tagLabel || firstThought) && (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    marginTop: 2,
                    minWidth: 0,
                  }}
                >
                  {tagLabel && (
                    <Text
                      style={{
                        flexShrink: 1,
                        fontSize: 10,
                        lineHeight: 13,
                        fontWeight: "500",
                        color: ac?.text3 || "#8E8E93",
                        opacity: 0.8,
                      }}
                      numberOfLines={1}
                    >
                      {tagLabel}
                    </Text>
                  )}
                  {firstThought && (
                    <Bounceable
                      onPress={() => onThoughtPress?.(firstThought, "view")}
                      scaleTo={0.96}
                      style={{
                        maxWidth: 92,
                        borderRadius: 999,
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        backgroundColor: ac?.isDark
                          ? "rgba(255,255,255,0.05)"
                          : "rgba(0,0,0,0.035)",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 10,
                          lineHeight: 13,
                          fontWeight: "500",
                          color: ac?.text3 || "#8E8E93",
                        }}
                        numberOfLines={1}
                      >
                        {firstThought.title || "想法"}
                      </Text>
                    </Bounceable>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </GestureDetector>

      {isDragging && (
        <View
          pointerEvents="none"
          style={[
            styles.minutesOverlay,
            {
              top: labelTop,
              bottom: "auto",
              height: PROJECTED_ACTION_LABEL_H,
            },
          ]}
        >
          <Text style={[styles.minutesText, { color: isInCancelZone ? "#FF3B30" : color }]}>
            {isInCancelZone ? "取消" : displayMinutes > 0 ? `${displayMinutes}m` : ""}
          </Text>
        </View>
      )}

      {showMoodPicker && (
        <Animated.View
          style={[
            styles.moodPickerRow,
            {
              position: "absolute",
              left: RAIL_W + 28,
              top: labelTop + PROJECTED_ACTION_LABEL_H,
              opacity: moodFade,
              zIndex: zIndex + 1,
            },
          ]}
        >
          {MOOD_OPTIONS.map((mood) => (
            <Bounceable
              key={mood.value}
              onPress={() => handleMoodSelect(mood.value)}
              scaleTo={0.85}
              style={styles.moodBtn}
            >
              <Text style={styles.moodEmoji}>{mood.emoji}</Text>
            </Bounceable>
          ))}
        </Animated.View>
      )}
    </View>
  );
}
