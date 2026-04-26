import React from "react";
import { View } from "react-native";

import TidalEnergyRow from "../TidalEnergyRow";
import styles from "../DaseinView.styles";

export default function UntimedActionsPanel({
  actions,
  selectedDate,
  actionThoughtsMap,
  onOpenPlanDetail,
  onEnergyFill,
  calcDuration,
  onScrollLock,
  onCancelCheckIn,
  onThoughtPress,
  ac,
}) {
  if (!actions.length) {
    return null;
  }

  return (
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
      {actions.map((action, index) => (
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
  );
}
