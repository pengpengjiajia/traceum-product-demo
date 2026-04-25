import React, { useMemo } from "react";
import { View } from "react-native";
import TidalEnergyRow from "./TidalEnergyRow";
import TidalDaseinGroupsView from "./TidalDaseinGroupsView";
import NowPointerOverlay from "./breathing-timeline/NowPointerOverlay";
import { dayTimeToY } from "./breathing-timeline/timeMapping";
import styles from "./DaseinView.styles";
import ProjectedTimelineAction from "./ProjectedTimelineAction";
import {
  CLUSTER_TIME_LABEL_GAP,
  FullDayRail,
  MomentMarker,
  NaturalMarker,
  QuietTimelinePane,
  packProjectedActionRows,
} from "./TidalTimelinePane.parts";

export default function TidalTimelinePane({
  selectedActions,
  timedActions,
  untimedActions,
  selectedDate,
  isSelectedToday,
  actionThoughtsMap,
  onOpenPlanDetail,
  onEnergyFill,
  calcDuration,
  onScrollLock,
  onCancelCheckIn,
  onThoughtPress,
  onAdd,
  renderAction,
  todayMoments,
  ac,
  isDaseinView,
  daseinGroups,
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
  minTimelineHeight = 360,
}) {
  const timelineMinHeight = Math.max(360, minTimelineHeight);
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

  const untimedActionsPanel =
    untimedActions.length > 0 ? (
      <View
        style={[
          styles.actionsContainer,
          { marginTop: 24 },
          ac?.isDark && {
            backgroundColor: ac.glassBg,
            borderColor: ac.cardBorder,
            shadowColor: ac.shadow,
            shadowOpacity: ac.shadowOpacity,
          },
        ]}
      >
        {untimedActions.map((action, index) => (
          <React.Fragment key={action.id}>
            {index > 0 && <View style={styles.actionDivider} />}
            <TidalEnergyRow
              action={action}
              isPast={false}
              isCurrent={false}
              showTimelineTop={false}
              showTimelineBottom={false}
              onPress={onOpenPlanDetail}
              onEnergyFill={onEnergyFill}
              calcDuration={calcDuration}
              selectedDate={selectedDate}
              onScrollLock={onScrollLock}
              onCancelCheckIn={onCancelCheckIn}
              linkedThoughts={actionThoughtsMap[action.id]}
              onThoughtPress={onThoughtPress}
            />
          </React.Fragment>
        ))}
      </View>
    ) : null;

  if (selectedActions.length === 0) {
    return (
      <QuietTimelinePane
        height={timelineMinHeight}
        isSelectedToday={isSelectedToday}
        effectiveMins={effectiveMins}
        displayTime={displayTime}
        capsuleState={capsuleState}
        handleCapsulePress={handleCapsulePress}
        openThoughtsTab={openThoughtsTab}
        onAdd={onAdd}
        todayMoments={todayMoments}
        exploreTimeMins={exploreTimeMins}
        pointerY={pointerY}
        pointerDragY={pointerDragY}
        pointerPanResponder={pointerPanResponder}
        sunTimes={sunTimes}
        timeRange={timeRange}
        ac={ac}
        hasAnyAction={false}
      />
    );
  }

  if (isDaseinView) {
    return (
      <TidalDaseinGroupsView
        daseinGroups={daseinGroups}
        selectedActions={selectedActions}
        renderAction={renderAction}
        ac={ac}
      />
    );
  }

  if (timedActions.length === 0) {
    return (
      <>
        <QuietTimelinePane
          height={timelineMinHeight}
          isSelectedToday={isSelectedToday}
          effectiveMins={effectiveMins}
          displayTime={displayTime}
          capsuleState={capsuleState}
          handleCapsulePress={handleCapsulePress}
          openThoughtsTab={openThoughtsTab}
          onAdd={onAdd}
          todayMoments={todayMoments}
          exploreTimeMins={exploreTimeMins}
          pointerY={pointerY}
          pointerDragY={pointerDragY}
          pointerPanResponder={pointerPanResponder}
          sunTimes={sunTimes}
          timeRange={timeRange}
          ac={ac}
          hasAnyAction
        />
        {untimedActionsPanel}
      </>
    );
  }

  return (
    <>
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

      {untimedActionsPanel}
    </>
  );
}
