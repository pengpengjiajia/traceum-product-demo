import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { COLOR, FONT } from "@shared/theme";

const SectionHeaderRow = React.memo(
  ({
    onPress,
    icon,
    leading,
    title,
    right,
    style,
    leftStyle,
    titleStyle,
    iconColor = COLOR.textSecondary,
    iconSize = 16,
    iconStyle,
    titleNumberOfLines = 1,
  }) => {
    const content = (
      <>
        <View style={[styles.left, leftStyle]}>
          {leading ||
            (icon ? (
              <Ionicons
                name={icon}
                size={iconSize}
                color={iconColor}
                style={[styles.icon, iconStyle]}
              />
            ) : null)}
          {React.isValidElement(title) ? (
            title
          ) : (
            <Text
              style={[styles.title, { color: COLOR.textPrimary }, titleStyle]}
              numberOfLines={titleNumberOfLines}
            >
              {title}
            </Text>
          )}
        </View>
        {right}
      </>
    );

    if (onPress) {
      return (
        <Bounceable onPress={onPress} style={[styles.row, style]}>
          {content}
        </Bounceable>
      );
    }

    return <View style={[styles.row, style]}>{content}</View>;
  },
);

SectionHeaderRow.displayName = "SectionHeaderRow";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  icon: {
    marginRight: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: FONT.semibold,
  },
});

export default SectionHeaderRow;
