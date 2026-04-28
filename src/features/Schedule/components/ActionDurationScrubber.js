import React from "react";
import { Text, View } from "react-native";
import styles from "./DaseinView.styles";

export default function ActionDurationScrubber({
  active,
  color,
  displayMinutes,
  showMoodPicker,
  style,
}) {
  if (!active && !showMoodPicker) return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.durationScrubWrap, styles.durationMinutesOnlyWrap, style]}
    >
      <View
        style={[
          styles.durationMinutesOnlyPill,
          {
            borderColor: `${color}66`,
            shadowColor: color,
          },
        ]}
      >
        <Text style={[styles.durationScrubValue, { color }]}>
          {displayMinutes}m
        </Text>
      </View>
    </View>
  );
}
