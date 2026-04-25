import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { COLOR, FONT } from "@shared/theme";

const MetaBadge = React.memo(
  ({
    text,
    icon,
    leading,
    trailing,
    trailingIcon,
    onPress,
    color = COLOR.textSecondary,
    backgroundColor = "rgba(60,60,67,0.08)",
    borderColor = "rgba(60,60,67,0.12)",
    style,
    textStyle,
    iconSize = 10,
    trailingIconSize = 12,
  }) => {
    const content = (
      <>
        {leading ||
          (icon ? (
            <Ionicons name={icon} size={iconSize} color={color} style={styles.leadingIcon} />
          ) : null)}
        <Text style={[styles.text, { color }, textStyle]} numberOfLines={1}>
          {text}
        </Text>
        {trailing ||
          (trailingIcon ? (
            <Ionicons
              name={trailingIcon}
              size={trailingIconSize}
              color={color}
              style={styles.trailingIcon}
            />
          ) : null)}
      </>
    );

    const badgeStyle = [
      styles.badge,
      {
        backgroundColor,
        borderColor,
      },
      style,
    ];

    if (onPress) {
      return (
        <Bounceable onPress={onPress} style={badgeStyle}>
          {content}
        </Bounceable>
      );
    }

    return <View style={badgeStyle}>{content}</View>;
  },
);

MetaBadge.displayName = "MetaBadge";

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: FONT.semibold,
    letterSpacing: 1.2,
  },
  leadingIcon: {
    marginRight: 4,
  },
  trailingIcon: {
    marginLeft: 4,
  },
});

export default MetaBadge;
