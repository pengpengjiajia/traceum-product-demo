import React from "react";
import { Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { FONT } from "@shared/theme";

const InlineCreateAction = React.memo(
  ({
    onPress,
    label,
    icon = "add-circle-outline",
    color = "#8E8E93",
    style,
    textStyle,
    iconSize = 18,
    variant = "bare",
    numberOfLines,
    ellipsizeMode = "tail",
  }) => {
    return (
      <Bounceable
        onPress={onPress}
        style={[
          styles.base,
          variant === "dashed" && styles.dashed,
          style,
        ]}
      >
        <Ionicons name={icon} size={iconSize} color={color} style={styles.icon} />
        <Text
          numberOfLines={numberOfLines}
          ellipsizeMode={ellipsizeMode}
          style={[styles.label, { color }, textStyle]}
        >
          {label}
        </Text>
      </Bounceable>
    );
  },
);

InlineCreateAction.displayName = "InlineCreateAction";

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  dashed: {
    paddingVertical: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: "dashed",
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: 15,
    fontWeight: FONT.medium,
    flexShrink: 1,
  },
});

export default InlineCreateAction;
