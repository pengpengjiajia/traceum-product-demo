import React from "react";
import TidalDaseinGroupsView from "./TidalDaseinGroupsView";
import QuietTimelinePane from "./tidal-flow/QuietTimelinePane";
import TimedTimelinePane from "./tidal-flow/TimedTimelinePane";
import UntimedActionsPanel from "./tidal-flow/UntimedActionsPanel";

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
  const untimedActionsPanel = (
    <UntimedActionsPanel
      actions={untimedActions}
      selectedDate={selectedDate}
      actionThoughtsMap={actionThoughtsMap}
      onOpenPlanDetail={onOpenPlanDetail}
      onEnergyFill={onEnergyFill}
      calcDuration={calcDuration}
      onScrollLock={onScrollLock}
      onCancelCheckIn={onCancelCheckIn}
      onThoughtPress={onThoughtPress}
      ac={ac}
    />
  );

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
      <TimedTimelinePane
        timedActions={timedActions}
        selectedDate={selectedDate}
        actionThoughtsMap={actionThoughtsMap}
        onOpenPlanDetail={onOpenPlanDetail}
        onEnergyFill={onEnergyFill}
        onScrollLock={onScrollLock}
        onCancelCheckIn={onCancelCheckIn}
        onThoughtPress={onThoughtPress}
        handlePointerLayout={handlePointerLayout}
        handleContainerLayout={handleContainerLayout}
        effectiveMins={effectiveMins}
        exploreTimeMins={exploreTimeMins}
        pointerY={pointerY}
        pointerDragY={pointerDragY}
        displayTime={displayTime}
        selectedDateLabel={selectedDateLabel}
        capsuleState={capsuleState}
        handleCapsulePress={handleCapsulePress}
        openThoughtsTab={openThoughtsTab}
        pointerPanResponder={pointerPanResponder}
        shouldHint={shouldHint}
        sunTimes={sunTimes}
        timeRange={timeRange}
        timelineMinHeight={timelineMinHeight}
        todayMoments={todayMoments}
        ac={ac}
      />

      {untimedActionsPanel}
    </>
  );
}
