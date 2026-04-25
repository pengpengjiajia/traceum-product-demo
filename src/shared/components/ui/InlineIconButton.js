import React from "react";
import { StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { INLINE_ICON } from "@shared/theme";

const InlineIconButton = React.memo(
  ({
    onPress,
    icon,
    color = "#3C3C43",
    size = INLINE_ICON.size,
    iconSize = INLINE_ICON.iconSize,
    iconStyle,
    style,
    hitSlop,
    haptic = false,
    disabled = false,
    backgroundColor = "transparent",
    borderWidth = 0,
    borderColor = "transparent",
    borderRadius,
  }) => {
    return (
      <Bounceable
        onPress={onPress}
        style={[
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: borderRadius ?? size / 2,
            backgroundColor,
            borderWidth,
            borderColor,
          },
          style,
        ]}
        hitSlop={hitSlop || 8}
        haptic={haptic}
        disabled={disabled}
      >
        <Ionicons name={icon} size={iconSize} color={color} style={iconStyle} />
      </Bounceable>
    );
  },
);

InlineIconButton.displayName = "InlineIconButton";

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
  },
});

export default InlineIconButton;
