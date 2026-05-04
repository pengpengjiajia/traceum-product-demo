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
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 2,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
  },
  option: {
    minHeight: 30,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 11,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
});
