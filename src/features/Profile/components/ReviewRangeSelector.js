import React from "react";
import { StyleSheet, Text, View } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import { getFlatPillChrome } from "@shared/theme";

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
        const chrome = getFlatPillChrome({
          state: isActive ? "selected" : "inactive",
          tintColor: accentColor,
        });
        return (
          <Bounceable
            key={option.id}
            scaleTo={0.96}
            onPress={() => onChange?.(option.id)}
            style={[
              styles.option,
              {
                backgroundColor: chrome.backgroundColor,
                borderColor: chrome.borderColor || lineColor,
                borderTopColor: chrome.borderTopColor || chrome.borderColor || lineColor,
                borderBottomColor: chrome.borderBottomColor || chrome.borderColor || lineColor,
                shadowColor: chrome.shadowStyle?.shadowColor || colors.primaryText,
                shadowOpacity: chrome.shadowStyle?.shadowOpacity || 0,
                shadowRadius: chrome.shadowStyle?.shadowRadius || 0,
                shadowOffset: chrome.shadowStyle?.shadowOffset || { width: 0, height: 0 },
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: isActive ? colors.primaryText : colors.secondaryText,
                  fontWeight: chrome.textWeight,
                },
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
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    elevation: 0,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
});
