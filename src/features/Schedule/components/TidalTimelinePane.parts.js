import React from "react";
import { Text, View } from "react-native";
import Bounceable from "@shared/components/ui/Bounceable";
import { FONT, GLASS } from "@shared/theme";
import NowPointerOverlay from "./breathing-timeline/NowPointerOverlay";
import {
  ACTION_DOT_CENTER,
  RAIL_W,
  toMins,
} from "./breathing-timeline/BreathingTimeline.constants";
import { dayTimeToY } from "./breathing-timeline/timeMapping";
import styles from "./DaseinView.styles";

export const PROJECTED_ACTION_LABEL_H = 44;
export const PROJECTED_ACTION_MIN_GAP = 58;
export const TIDAL_TIMELINE_MIN_HEIGHT = 360;
const PROJECTED_ACTION_TOP_LIMIT = 42;
const PROJECTED_ACTION_BOTTOM_PAD = 62;
const PROJECTED_ACTION_HEIGHT_STEP = 72;
export const CLUSTER_TIME_LABEL_GAP = 24;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function resolveTimelineHeight(actions, minHeight = TIDAL_TIMELINE_MIN_HEIGHT) {
  const actionCount = Array.isArray(actions) ? actions.length : 0;

  const readableHeight =
    PROJECTED_ACTION_TOP_LIMIT +
    PROJECTED_ACTION_BOTTOM_PAD +
    Math.max(0, actionCount - 1) * PROJECTED_ACTION_MIN_GAP;
  const countDrivenHeight =
    TIDAL_TIMELINE_MIN_HEIGHT +
    Math.max(0, actionCount - 1) * PROJECTED_ACTION_HEIGHT_STEP;

  return Math.max(
    TIDAL_TIMELINE_MIN_HEIGHT,
    minHeight,
    readableHeight,
    countDrivenHeight,
  );
}

// 真实点不动，文字层只负责避让行动簇；NowPointer 不得反向推动行动排版。
export function packProjectedActionRows(actions, height, timeRange) {
  const bottomLimit = Math.max(
    PROJECTED_ACTION_TOP_LIMIT,
    height - PROJECTED_ACTION_BOTTOM_PAD,
  );

  const rows = actions
    .map((action, originalIndex) => {
      const startMins = toMins(action.start_time);
      const dotY = dayTimeToY(startMins, height, timeRange);
      const idealTop = dotY - ACTION_DOT_CENTER;

      return {
        action,
        dotY,
        startMins,
        originalIndex,
        labelTop: clamp(idealTop, PROJECTED_ACTION_TOP_LIMIT, bottomLimit),
      };
    })
    .sort((a, b) => a.startMins - b.startMins || a.originalIndex - b.originalIndex);

  const readableGap =
    rows.length > 1
      ? Math.min(
          PROJECTED_ACTION_MIN_GAP,
          Math.max(
            PROJECTED_ACTION_LABEL_H,
            (bottomLimit - PROJECTED_ACTION_TOP_LIMIT) / (rows.length - 1),
          ),
        )
      : PROJECTED_ACTION_MIN_GAP;

  for (let i = 1; i < rows.length; i += 1) {
    rows[i].labelTop = Math.max(
      rows[i].labelTop,
      rows[i - 1].labelTop + readableGap,
    );
  }

  if (rows.length > 0 && rows[rows.length - 1].labelTop > bottomLimit) {
    rows[rows.length - 1].labelTop = bottomLimit;
    for (let i = rows.length - 2; i >= 0; i -= 1) {
      rows[i].labelTop = Math.min(
        rows[i].labelTop,
        rows[i + 1].labelTop - readableGap,
      );
    }
  }

  if (rows.length > 0 && rows[0].labelTop < PROJECTED_ACTION_TOP_LIMIT) {
    const delta = PROJECTED_ACTION_TOP_LIMIT - rows[0].labelTop;
    rows.forEach((row) => {
      row.labelTop = Math.min(row.labelTop + delta, bottomLimit);
    });
  }

  let previousDotY = -Infinity;
  return rows.map((row) => {
    const showTimeLabel = row.dotY - previousDotY >= CLUSTER_TIME_LABEL_GAP;
    previousDotY = row.dotY;
    return { ...row, showTimeLabel };
  });
}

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

function QuietMomentMarker({ moment, height, exploreTimeMins, timeRange }) {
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

export function QuietTimelinePane({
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
  const isDark = !!ac?.isDark;
  const ctaSurface = isDark ? GLASS.surfaceDark : GLASS.surfaceLight;
  const ctaBorder = isDark ? GLASS.borderColorDark : GLASS.borderColor;
  const quietTitle = hasAnyAction
    ? "还没有排进时间轴"
    : isSelectedToday
      ? "今天还没有行动"
      : "这一天没有行动";
  const quietSubtitle = hasAnyAction
    ? "未定时行动会留在下面，时间河床先空着。"
    : isSelectedToday
      ? "可以只留白，也可以记录此刻。"
      : "空白也会留在时间里。";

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
      </View>
    </View>
  );
}
