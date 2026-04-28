import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { COLOR, FONT } from "@shared/theme";

const DisclosureRow = React.memo(
  ({
    onPress,
    icon,
    leading,
    title,
    subtitle,
    right,
    style,
    titleStyle,
    subtitleStyle,
    iconColor = COLOR.textSecondary,
    iconSize = 16,
    iconStyle,
    chevron = true,
    chevronColor = COLOR.textSecondary,
    chevronSize = 16,
    chevronStyle,
    expanded,
    titleNumberOfLines = 1,
    subtitleNumberOfLines = 1,
    pressScaleTo = 0.96,
  }) => {
    const chevronName =
      expanded === undefined ? "chevron-forward" : expanded ? "chevron-up" : "chevron-down";

    const content = (
      <>
        <View style={styles.left}>
          {leading ||
            (icon ? (
              <Ionicons
                name={icon}
                size={iconSize}
                color={iconColor}
                style={[styles.leadingIcon, iconStyle]}
              />
            ) : null)}
          <View style={styles.textWrap}>
            <Text
              style={[styles.title, { color: COLOR.textPrimary }, titleStyle]}
              numberOfLines={titleNumberOfLines}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={[styles.subtitle, subtitleStyle]}
                numberOfLines={subtitleNumberOfLines}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {right}
        {chevron ? (
          <Ionicons
            name={chevronName}
            size={chevronSize}
            color={chevronColor}
            style={[styles.chevron, chevronStyle]}
          />
        ) : null}
      </>
    );

    if (onPress) {
      return (
        <Bounceable onPress={onPress} scaleTo={pressScaleTo} style={[styles.row, style]}>
          {content}
        </Bounceable>
      );
    }

    return <View style={[styles.row, style]}>{content}</View>;
  },
);

DisclosureRow.displayName = "DisclosureRow";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  leadingIcon: {
    marginRight: 6,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 15,
    fontWeight: FONT.medium,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
    color: COLOR.textSecondary,
  },
  chevron: {
    marginLeft: 6,
  },
});

export default DisclosureRow;
