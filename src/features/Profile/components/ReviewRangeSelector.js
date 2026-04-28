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
    <View style={[styles.container, { backgroundColor: colors.card }]}>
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
                  ? colors.backgroundSecondary || colors.background
                  : "transparent",
                borderColor: isActive ? lineColor : "transparent",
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
    gap: 6,
  },
  option: {
    flex: 1,
    minHeight: 36,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
});
