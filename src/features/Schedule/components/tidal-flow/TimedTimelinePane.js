import React, { useMemo } from "react";
import { View } from "react-native";

import NowPointerOverlay from "../breathing-timeline/NowPointerOverlay";
import { dayTimeToY } from "../breathing-timeline/timeMapping";
import styles from "../DaseinView.styles";
import ProjectedTimelineAction from "../ProjectedTimelineAction";
import {
  CLUSTER_TIME_LABEL_GAP,
  packProjectedActionRows,
} from "./timelineLayout";
import {
  FullDayRail,
  MomentMarker,
  NaturalMarker,
} from "./TimelineRailMarkers";

export default function TimedTimelinePane({
  timedActions,
  selectedDate,
  actionThoughtsMap,
  onOpenPlanDetail,
  onEnergyFill,
  onScrollLock,
  onCancelCheckIn,
  onThoughtPress,
  handlePointerLayout,
  handleContainerLayout,
  effectiveMins,
  exploreTimeMins,
  pointerY,
  pointerDragY,
  displayTime,
  selectedDateLabel,
  capsuleState,
  handleCapsulePress,
  openThoughtsTab,
  pointerPanResponder,
  shouldHint,
  sunTimes,
  timeRange,
  timelineMinHeight,
  todayMoments,
  ac,
}) {
  const sunriseY = dayTimeToY(sunTimes.sunriseMins, timelineMinHeight, timeRange);
  const sunsetY = dayTimeToY(sunTimes.sunsetMins, timelineMinHeight, timeRange);
  const projectedActionRows = useMemo(
    () => packProjectedActionRows(timedActions, timelineMinHeight, timeRange),
    [timelineMinHeight, timedActions, timeRange],
  );
  const canShowSunriseLabel = useMemo(
    () =>
      projectedActionRows.every(
        (row) => Math.abs(row.dotY - sunriseY) >= CLUSTER_TIME_LABEL_GAP,
      ),
    [projectedActionRows, sunriseY],
  );
  const canShowSunsetLabel = useMemo(
    () =>
      projectedActionRows.every(
        (row) => Math.abs(row.dotY - sunsetY) >= CLUSTER_TIME_LABEL_GAP,
      ),
    [projectedActionRows, sunsetY],
  );

  const timedActionElements = useMemo(() => {
    return projectedActionRows.map((row, index) => (
      <ProjectedTimelineAction
        key={row.action.id}
        row={row}
        selectedDate={selectedDate}
        onPress={onOpenPlanDetail}
        onEnergyFill={onEnergyFill}
        onScrollLock={onScrollLock}
        onCancelCheckIn={onCancelCheckIn}
        linkedThoughts={actionThoughtsMap[row.action.id]}
        onThoughtPress={onThoughtPress}
        onPointerLayout={handlePointerLayout}
        ac={ac}
        zIndex={8 + Math.min(index, 6)}
      />
    ));
  }, [
    ac,
    actionThoughtsMap,
    handlePointerLayout,
    onCancelCheckIn,
    onEnergyFill,
    onOpenPlanDetail,
    onScrollLock,
    onThoughtPress,
    projectedActionRows,
    selectedDate,
  ]);

  return (
    <View
      style={[
        styles.actionsContainer,
        { minHeight: timelineMinHeight },
        ac?.isDark && {
          backgroundColor: ac.glassBg,
          borderColor: ac.cardBorder,
          shadowColor: ac.shadow,
          shadowOpacity: ac.shadowOpacity,
        },
      ]}
    >
      <View
        style={{
          position: "relative",
          overflow: "visible",
          minHeight: timelineMinHeight,
        }}
        onLayout={handleContainerLayout}
      >
        <FullDayRail />
        {timedActionElements}

        <NaturalMarker
          label={sunTimes.sunrise}
          y={sunriseY}
          color="#F2A154"
          fadedColor="#E8E0D0"
          isPast={sunTimes.sunriseMins < effectiveMins}
          showLabel={canShowSunriseLabel}
        />
        <NaturalMarker
          label={sunTimes.sunset}
          y={sunsetY}
          color="#B8A4D2"
          fadedColor="#D8D0E4"
          isPast={sunTimes.sunsetMins < effectiveMins}
          showLabel={canShowSunsetLabel}
        />

        {todayMoments.map((moment) => (
          <MomentMarker
            key={moment.id}
            moment={moment}
            height={timelineMinHeight}
            exploreTimeMins={exploreTimeMins}
            timeRange={timeRange}
          />
        ))}

        <NowPointerOverlay
          pointerY={pointerY}
          pointerDragY={pointerDragY}
          displayTime={displayTime}
          selectedDateLabel={selectedDateLabel}
          capsuleLabel={capsuleState.label}
          capsuleHasDot={capsuleState.hasDot}
          onCapsulePress={handleCapsulePress}
          onCapture={openThoughtsTab}
          panHandlers={pointerPanResponder.panHandlers}
          shouldHint={shouldHint}
        />
      </View>
    </View>
  );
}
