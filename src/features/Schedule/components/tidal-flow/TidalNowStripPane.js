import React, { useMemo } from "react";
import { View } from "react-native";
import { ActionRow } from "../TidalEnergyRow";
import styles from "../DaseinView.styles";
import { toMins } from "../breathing-timeline/BreathingTimeline.constants";
import {
  getActionEndTime,
  getActionStartTime,
  hasActionTimeAnchor,
} from "../../utils/actionTime";

export default function TidalNowStripPane({
  selectedActions,
  selectedDate,
  todayStr,
  nowStr,
  actionThoughtsMap,
  onOpenPlanDetail,
  onEnergyFill,
  onScrollLock,
  onCancelCheckIn,
}) {
  const sortedActions = useMemo(
    () =>
      [...selectedActions].sort((a, b) => {
        const aHasTime = hasActionTimeAnchor(a);
        const bHasTime = hasActionTimeAnchor(b);
        if (aHasTime !== bHasTime) return aHasTime ? -1 : 1;
        return toMins(getActionStartTime(a) || "23:59") - toMins(getActionStartTime(b) || "23:59");
      }),
    [selectedActions],
  );

  const timedIndexes = useMemo(
    () =>
      sortedActions.reduce((indexes, action, index) => {
        if (hasActionTimeAnchor(action)) indexes.push(index);
        return indexes;
      }, []),
    [sortedActions],
  );
  const firstTimedIndex = timedIndexes[0] ?? -1;
  const lastTimedIndex = timedIndexes[timedIndexes.length - 1] ?? -1;

  const nowMins = selectedDate === todayStr && nowStr ? toMins(nowStr) : null;
  const isActionCurrent = (action) => {
    const startTime = getActionStartTime(action);
    if (nowMins == null || !startTime) return false;
    const start = toMins(startTime);
    const endTime = getActionEndTime(action);
    const end = endTime ? toMins(endTime) : start + 1;
    return nowMins >= start && nowMins < end;
  };

  return (
    <View style={styles.nowStripPane}>
      {sortedActions.length > 0 && (
        <View style={styles.nowActionList}>
          {sortedActions.map((action, index) => (
            <React.Fragment key={action.id}>
              {index > 0 && <View style={styles.actionDivider} />}
              <ActionRow
                action={action}
                onPress={onOpenPlanDetail}
                onEnergyFill={onEnergyFill}
                selectedDate={selectedDate}
                onScrollLock={onScrollLock}
                onCancelCheckIn={onCancelCheckIn}
                showTimeAnchor
                isFirstTimeAnchor={index === firstTimedIndex}
                isLastTimeAnchor={index === lastTimedIndex}
                isCurrent={isActionCurrent(action)}
                linkedThoughts={actionThoughtsMap?.[action.id] || []}
              />
            </React.Fragment>
          ))}
        </View>
      )}
    </View>
  );
}
