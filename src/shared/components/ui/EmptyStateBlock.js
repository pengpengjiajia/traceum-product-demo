import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLOR, FONT } from "@shared/theme";

const EmptyStateBlock = React.memo(
  ({
    icon,
    title,
    hint,
    style,
    titleStyle,
    hintStyle,
    iconColor = COLOR.textDisabled,
    iconSize = 48,
    children,
  }) => {
    const hasIcon = !!icon;
    return (
      <View style={[styles.container, style]}>
        {React.isValidElement(icon) ? icon : icon ? (
          <Ionicons name={icon} size={iconSize} color={iconColor} />
        ) : null}
        {title ? (
          <Text style={[styles.title, !hasIcon && styles.titleNoIcon, titleStyle]}>{title}</Text>
        ) : null}
        {hint ? (
          <Text style={[styles.hint, !title && styles.hintNoTitle, hintStyle]}>{hint}</Text>
        ) : null}
        {children}
      </View>
    );
  },
);

EmptyStateBlock.displayName = "EmptyStateBlock";

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingVertical: 40,
  },
  title: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: FONT.medium,
    color: COLOR.textPrimary,
    textAlign: "center",
  },
  titleNoIcon: {
    marginTop: 0,
  },
  hint: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18,
    color: COLOR.textSecondary,
    textAlign: "center",
  },
  hintNoTitle: {
    marginTop: 0,
  },
});

export default EmptyStateBlock;
