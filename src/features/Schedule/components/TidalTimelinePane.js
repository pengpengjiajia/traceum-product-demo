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
  focusMinutesByPlan,
}) {
  if (isDaseinView) {
    return (
      <TidalDaseinGroupsView
        daseinGroups={daseinGroups}
        selectedActions={selectedActions}
        renderAction={renderAction}
        ac={ac}
        focusMinutesByPlan={focusMinutesByPlan}
        onOpenPlanDetail={onOpenPlanDetail}
      />
    );
  }

  return (
    <TidalNowStripPane
      selectedActions={selectedActions}
      selectedDate={selectedDate}
      todayStr={todayStr}
      nowStr={nowStr}
      renderAction={renderAction}
    />
  );
}
