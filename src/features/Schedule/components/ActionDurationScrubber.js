import React from "react";
import { Animated, Text, View } from "react-native";
import styles from "./DaseinView.styles";

const withAlpha = (color, alpha, fallback) => {
  if (typeof color === "string" && /^#[0-9A-Fa-f]{6}$/.test(color)) {
    return `${color}${alpha}`;
  }
  return fallback;
};

const resolveFeedbackColor = (color) => {
  const normalized = typeof color === "string" ? color.toUpperCase() : "";
  if (["#8E9AAF", "#8EA0B8", "#8E8E93"].includes(normalized)) {
    return "#7FB7A6";
  }
  return color;
};

export function ActionDurationProgressFill({
  active,
  color,
  feedbackFade,
  feedbackVisible,
  scrubX,
}) {
  if (!active && !feedbackVisible) return null;

  const progressColor = resolveFeedbackColor(color);
  const feedbackScale =
    feedbackFade?.interpolate?.({
      inputRange: [0, 1],
      outputRange: [1.05, 1],
    }) || 1;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.durationCardProgressFill,
        {
          backgroundColor: withAlpha(progressColor, "22", "rgba(127,183,166,0.12)"),
          opacity: active ? 1 : feedbackFade || 0,
          transform: [{ scaleX: active ? 1 : feedbackScale }],
          width: scrubX,
        },
      ]}
    />
  );
}

export default function ActionDurationScrubber({
  active,
  color,
  displayMinutes,
  feedbackFade,
  showMoodPicker,
  style,
}) {
  if (!active && !showMoodPicker) return null;

  const pillBorderColor = withAlpha(color, "66", "rgba(60,60,67,0.18)");

  return (
    <View
      pointerEvents="none"
      style={[styles.durationScrubWrap, styles.durationMinutesOnlyWrap, style]}
    >
      <Animated.View
        style={[
          styles.durationMinutesOnlyPill,
          {
            borderColor: pillBorderColor,
            opacity: active ? 1 : feedbackFade || 0,
            shadowColor: color,
          },
        ]}
      >
        <Text style={[styles.durationScrubValue, { color }]}>
          {displayMinutes}m
        </Text>
      </Animated.View>
    </View>
  );
}
