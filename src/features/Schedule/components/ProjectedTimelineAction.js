import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Bounceable from "@shared/components/ui/Bounceable";
import useActionDurationScrub from "../hooks/useActionDurationScrub";
import ActionDurationScrubber, { ActionDurationProgressFill } from "./ActionDurationScrubber";
import {
  ACTION_DOT_CENTER,
  RAIL_W,
} from "./breathing-timeline/BreathingTimeline.constants";
import { PROJECTED_ACTION_LABEL_H } from "./tidal-flow/timelineLayout";

export default function ProjectedTimelineAction({
  row,
  selectedDate,
  onPress,
  onEnergyFill,
  onScrollLock,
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
    scrubX,
    isScrubbing,
    displayMinutes,
    showMoodPicker,
    moodFade,
    panHandlers,
    onGestureLayout,
  } = useActionDurationScrub({
    action,
    checked,
    selectedDate,
    onEnergyFill,
    onScrollLock,
  });

  const nativeGesture = useMemo(() => Gesture.Native(), []);

  const handleActionLayout = useCallback(
    (event) => {
      onGestureLayout?.(event);
      onPointerLayout?.(action.id, {
        y: dotY - 1,
        height: 2,
      });
    },
    [action.id, dotY, onGestureLayout, onPointerLayout],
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
          <Bounceable
            onPress={() => onPress?.(action, "habit")}
            scaleTo={0.97}
            style={{
              alignSelf: "flex-start",
              maxWidth: "100%",
            }}
          >
            <View
              style={{
                minHeight: 40,
                justifyContent: "center",
                borderRadius: 20,
                paddingHorizontal: 8,
                paddingVertical: 4,
                position: "relative",
              }}
            >
              <ActionDurationProgressFill
                active={isScrubbing}
                color={color}
                feedbackFade={moodFade}
                feedbackVisible={showMoodPicker}
                scrubX={scrubX}
              />
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "baseline",
                  minWidth: 0,
                  zIndex: 1,
                  paddingRight: isScrubbing || showMoodPicker ? 74 : 0,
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
                    textDecorationLine: checked ? "line-through" : "none",
                    textDecorationStyle: "solid",
                    textDecorationColor: ac?.text3 || "#8E8E93",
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
              <ActionDurationScrubber
                active={isScrubbing}
                color={color}
                displayMinutes={displayMinutes}
                feedbackFade={moodFade}
                showMoodPicker={showMoodPicker}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  marginTop: -16,
                  zIndex: 4,
                }}
              />
            </View>
          </Bounceable>
        </View>
      </GestureDetector>
    </View>
  );
}
