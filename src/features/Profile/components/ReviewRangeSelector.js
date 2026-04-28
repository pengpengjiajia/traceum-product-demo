import React from "react";
import { StyleSheet, Text, View } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";

export default function ReviewRangeSelector({
  options,
  activeId,
  onChange,
  colors,
  accentColor,
  lineColor,
}) {
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.backgroundSecondary || colors.card,
          borderColor: lineColor,
        },
      ]}
    >
      {options.map((option) => {
        const isActive = option.id === activeId;
        return (
          <Bounceable
            key={option.id}
            scaleTo={0.96}
            onPress={() => onChange?.(option.id)}
            style={[
              styles.option,
              {
                backgroundColor: isActive
                  ? colors.card
                  : "transparent",
                borderColor: isActive ? lineColor : "transparent",
                shadowColor: colors.primaryText,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: isActive ? accentColor : colors.secondaryText },
              ]}
            >
              {option.label}
            </Text>
          </Bounceable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 4,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
  },
  option: {
    flex: 1,
    minHeight: 34,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
});
