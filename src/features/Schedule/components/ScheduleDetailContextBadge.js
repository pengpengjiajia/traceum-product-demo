import React from "react";
import { StyleSheet } from "react-native";
import MetaBadge from "@shared/components/ui/MetaBadge";
import { FONT, getSoulAttribute } from "@shared/theme";

const ScheduleDetailContextBadge = ({ colorType = "pure", typeLabel, onPress }) => {
  const soul = getSoulAttribute(colorType);

  return (
    <MetaBadge
      onPress={onPress}
      text={`${soul.label} · ${typeLabel}`}
      trailingIcon="chevron-down"
      color={soul.color}
      backgroundColor={soul.color + "15"}
      borderColor={soul.color + "30"}
      style={styles.badge}
      textStyle={styles.text}
      trailingIconSize={11}
    />
  );
};

const styles = StyleSheet.create({
  badge: {
    height: 28,
    paddingHorizontal: 10,
    paddingVertical: 0,
    borderRadius: 14,
  },
  text: {
    fontSize: FONT.caption,
    lineHeight: 18,
    fontWeight: FONT.medium,
    letterSpacing: 0,
  },
});

export default React.memo(ScheduleDetailContextBadge);
