import React from "react";
import { Text, View } from "react-native";
import { FONT } from "@shared/theme";
import { RAIL_W } from "../breathing-timeline/BreathingTimeline.constants";
import { dayTimeToY } from "../breathing-timeline/timeMapping";

export function FullDayRail() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        width: RAIL_W,
      }}
    >
      <View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          right: 1,
          width: 6,
          borderRadius: 3,
          backgroundColor: "#9E9A94",
          opacity: 0.08,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          right: 3,
          width: 1.5,
          borderRadius: 1,
          backgroundColor: "#8A8680",
          opacity: 0.35,
        }}
      />
    </View>
  );
}

export function NaturalMarker({ label, y, color, fadedColor, isPast, showLabel = true }) {
  if (y === null) {
    return null;
  }

  const markerColor = isPast ? color : fadedColor;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: y - 4,
        left: 0,
        width: RAIL_W,
        height: 8,
        overflow: "visible",
        zIndex: 10,
        opacity: isPast ? 1 : 0.65,
      }}
    >
      {showLabel && (
        <Text
          style={{
            position: "absolute",
            right: 11,
            fontSize: 8,
            color: markerColor,
            fontVariant: ["tabular-nums"],
            fontWeight: isPast ? FONT.semibold : FONT.regular,
            letterSpacing: 0.2,
            lineHeight: 8,
          }}
        >
          {label}
        </Text>
      )}
      <View
        style={{
          position: "absolute",
          right: 1,
          top: 1,
          width: 6,
          height: 6,
          borderRadius: 3,
          borderWidth: isPast ? 0 : 1.5,
          borderColor: markerColor,
          backgroundColor: isPast ? markerColor : "transparent",
        }}
      />
    </View>
  );
}

export function QuietMomentMarker({ moment, height, exploreTimeMins, timeRange }) {
  const [hours, minutes] = (moment.time_point || "00:00").split(":").map(Number);
  const momentMins = hours * 60 + minutes;
  const dotY = dayTimeToY(momentMins, height, timeRange);
  const isNear =
    exploreTimeMins !== null && Math.abs(exploreTimeMins - momentMins) <= 15;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: dotY - 5,
        left: 0,
        width: RAIL_W,
        alignItems: "flex-end",
        paddingRight: 2,
        zIndex: 15,
        overflow: "visible",
      }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: isNear ? "#D4960A" : "transparent",
          borderWidth: 1.5,
          borderColor: isNear ? "#D4960A" : "rgba(212,150,10,0.45)",
        }}
      />
    </View>
  );
}

export function MomentMarker({ moment, height, exploreTimeMins, timeRange }) {
  const [hours, minutes] = (moment.time_point || "00:00").split(":").map(Number);
  const momentMins = hours * 60 + minutes;
  const dotY = dayTimeToY(momentMins, height, timeRange);

  if (!dotY || dotY <= 0) {
    return null;
  }

  const isNear =
    exploreTimeMins !== null && Math.abs(exploreTimeMins - momentMins) <= 15;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: dotY - 5,
        left: 0,
        width: RAIL_W,
        alignItems: "flex-end",
        paddingRight: 2,
        zIndex: 15,
        overflow: "visible",
      }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: isNear ? "#D4960A" : "transparent",
          borderWidth: 1.5,
          borderColor: isNear ? "#D4960A" : "rgba(212,150,10,0.45)",
        }}
      />
      {isNear && (
        <View
          style={{
            position: "absolute",
            left: RAIL_W + 6,
            top: -8,
            backgroundColor: "rgba(255,249,230,0.97)",
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 5,
            maxWidth: 200,
            borderWidth: 1,
            borderColor: "rgba(212,150,10,0.18)",
            shadowColor: "#D4960A",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              color: "#5C3D0A",
              lineHeight: 16,
            }}
            numberOfLines={2}
          >
            {moment.title || "无题"}
          </Text>
          <Text
            style={{
              fontSize: 10,
              color: "#B8961A",
              marginTop: 2,
            }}
          >
            {moment.time_point}
          </Text>
        </View>
      )}
    </View>
  );
}
