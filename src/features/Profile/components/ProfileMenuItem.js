import React from "react";
import { View, Text, TouchableOpacity, Switch, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function ProfileMenuItem({
  colors,
  icon,
  title,
  value,
  onPress,
  hasArrow = true,
  hasSwitch = false,
  onSwitch,
  isLast = false,
}) {
  return (
    <View
      style={[
        styles.wrapper,
        {
          borderBottomWidth: isLast ? 0 : StyleSheet.hairlineWidth,
          borderBottomColor: colors.line,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.row}
        onPress={onPress}
        activeOpacity={0.7}
        disabled={!onPress}
      >
        <View style={styles.left}>
          <Ionicons
            name={icon}
            size={22}
            color={colors.primaryText}
            style={styles.icon}
          />
          <Text style={[styles.title, { color: colors.primaryText }]}>{title}</Text>
        </View>
        <View style={styles.right}>
          {value !== undefined && !hasSwitch && (
            <Text style={[styles.value, { color: colors.secondaryText }]}>{value}</Text>
          )}
          {hasSwitch && (
            <Switch
              value={value}
              onValueChange={onSwitch}
              trackColor={{
                false: colors.backgroundSecondary || colors.line,
                true: colors.accent,
              }}
            />
          )}
          {hasArrow && !hasSwitch && (
            <Ionicons name="chevron-forward" size={20} color={colors.secondaryText} />
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    marginRight: 12,
    width: 22,
    textAlign: "center",
  },
  title: {
    fontSize: 17,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
  },
  value: {
    fontSize: 17,
    marginRight: 10,
  },
});
