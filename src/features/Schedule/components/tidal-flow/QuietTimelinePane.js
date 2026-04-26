import React from "react";
import { Text, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { GLASS } from "@shared/theme";
import NowPointerOverlay from "../breathing-timeline/NowPointerOverlay";
import { RAIL_W } from "../breathing-timeline/BreathingTimeline.constants";
import { dayTimeToY } from "../breathing-timeline/timeMapping";
import styles from "../DaseinView.styles";
import {
  FullDayRail,
  NaturalMarker,
  QuietMomentMarker,
} from "./TimelineRailMarkers";

export default function QuietTimelinePane({
  height,
  isSelectedToday,
  effectiveMins,
  displayTime,
  capsuleState,
  handleCapsulePress,
  openThoughtsTab,
  onAdd,
  todayMoments,
  exploreTimeMins,
  pointerY,
  pointerDragY,
  pointerPanResponder,
  sunTimes,
  timeRange,
  ac,
  hasAnyAction = false,
}) {
  const resolvedPointerY = pointerY ?? dayTimeToY(effectiveMins, height, timeRange);
  const hintTop = Math.max(112, Math.min(height - 140, resolvedPointerY + 58));
  const shouldShowQuietHint = hasAnyAction;
  const isDark = !!ac?.isDark;
  const ctaSurface = isDark ? GLASS.surfaceDark : GLASS.surfaceLight;
  const ctaBorder = isDark ? GLASS.borderColorDark : GLASS.borderColor;
  const quietTitle = "还没有排进时间轴";
  const quietSubtitle = "未定时行动会留在下面，时间河床先空着。";

  return (
    <View
      style={[
        styles.actionsContainer,
        { minHeight: height },
        ac?.isDark && {
          backgroundColor: ac.glassBg,
          borderColor: ac.cardBorder,
          shadowColor: ac.shadow,
          shadowOpacity: ac.shadowOpacity,
        },
      ]}
    >
      <View style={{ position: "relative", overflow: "visible", minHeight: height }}>
        <FullDayRail />

        <NaturalMarker
          label={sunTimes.sunrise}
          y={dayTimeToY(sunTimes.sunriseMins, height, timeRange)}
          color="#F2A154"
          fadedColor="#E8E0D0"
          isPast={sunTimes.sunriseMins < effectiveMins}
        />
        <NaturalMarker
          label={sunTimes.sunset}
          y={dayTimeToY(sunTimes.sunsetMins, height, timeRange)}
          color="#B8A4D2"
          fadedColor="#D8D0E4"
          isPast={sunTimes.sunsetMins < effectiveMins}
        />

        {todayMoments.map((moment) => (
          <QuietMomentMarker
            key={moment.id}
            moment={moment}
            height={height}
            exploreTimeMins={exploreTimeMins}
            timeRange={timeRange}
          />
        ))}

        <NowPointerOverlay
          pointerY={resolvedPointerY}
          pointerDragY={pointerDragY}
          displayTime={displayTime}
          capsuleLabel={capsuleState.label}
          capsuleHasDot={capsuleState.hasDot}
          onCapsulePress={handleCapsulePress}
          onCapture={openThoughtsTab}
          panHandlers={pointerPanResponder?.panHandlers ?? {}}
          shouldHint={false}
        />

        {shouldShowQuietHint && (
          <View
            pointerEvents="box-none"
            style={{
              position: "absolute",
              left: RAIL_W + 24,
              right: 0,
              top: hintTop,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                lineHeight: 24,
                fontWeight: "500",
                color: ac?.text2 || "#8E8E93",
                letterSpacing: 0,
              }}
            >
              {quietTitle}
            </Text>
            <Text
              style={{
                fontSize: 13,
                lineHeight: 18,
                fontWeight: "500",
                color: ac?.text3 || "#C7C7CC",
                letterSpacing: 0.1,
                marginTop: 4,
                maxWidth: 220,
              }}
            >
              {quietSubtitle}
            </Text>

            {isSelectedToday && (
              <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
                <Bounceable
                  onPress={openThoughtsTab}
                  scaleTo={0.96}
                  style={{
                    borderRadius: 20,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    backgroundColor: ctaSurface,
                    borderWidth: 0.5,
                    borderColor: ctaBorder,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 18,
                      fontWeight: "500",
                      color: ac?.text2 || "#3C3C43",
                      letterSpacing: 0.1,
                    }}
                  >
                    记录想法
                  </Text>
                </Bounceable>
                <Bounceable
                  onPress={() => onAdd?.({ startTime: displayTime })}
                  scaleTo={0.96}
                  style={{
                    borderRadius: 20,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    backgroundColor: ctaSurface,
                    borderWidth: 0.5,
                    borderColor: ctaBorder,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 18,
                      fontWeight: "500",
                      color: ac?.text2 || "#3C3C43",
                      letterSpacing: 0.1,
                    }}
                  >
                    + 安排行动
                  </Text>
                </Bounceable>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}
