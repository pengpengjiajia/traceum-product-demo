import React from "react";
import TidalDaseinGroupsView from "./TidalDaseinGroupsView";
import TidalNowStripPane from "./tidal-flow/TidalNowStripPane";

export default function TidalTimelinePane({
  selectedActions,
  selectedDate,
  todayStr,
  nowStr,
  actionThoughtsMap,
  onOpenPlanDetail,
  onEnergyFill,
  onScrollLock,
  onCancelCheckIn,
  onThoughtPress,
  renderAction,
  ac,
  isDaseinView,
  daseinGroups,
}) {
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

  return (
    <TidalNowStripPane
      selectedActions={selectedActions}
      selectedDate={selectedDate}
      todayStr={todayStr}
      nowStr={nowStr}
      actionThoughtsMap={actionThoughtsMap}
      onOpenPlanDetail={onOpenPlanDetail}
      onEnergyFill={onEnergyFill}
      onScrollLock={onScrollLock}
      onCancelCheckIn={onCancelCheckIn}
      onThoughtPress={onThoughtPress}
    />
  );
}
