import React from "react";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { TOOLBAR_ICON } from "@shared/theme";

const ToolbarIconButton = React.memo(
  ({
    onPress,
    icon,
    color = "#3C3C43",
    iconSize = TOOLBAR_ICON.plain,
    iconStyle,
    style,
    hitSlop,
    haptic = false,
    disabled = false,
  }) => {
    return (
      <Bounceable
        onPress={onPress}
        style={[styles.button, style]}
        hitSlop={hitSlop || 8}
        haptic={haptic}
        disabled={disabled}
      >
        <Ionicons name={icon} size={iconSize} color={color} style={iconStyle} />
      </Bounceable>
    );
  },
);

ToolbarIconButton.displayName = "ToolbarIconButton";

const styles = StyleSheet.create({
  button: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ToolbarIconButton;
