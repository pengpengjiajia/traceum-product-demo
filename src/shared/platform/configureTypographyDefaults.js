import { Text, TextInput } from "react-native";

import { isAndroid } from "./platformCapabilities";

const ANDROID_MAX_FONT_SIZE_MULTIPLIER = 1.1;

export function configureTypographyDefaults() {
  if (!isAndroid) {
    return;
  }

  Text.defaultProps = Text.defaultProps || {};
  Text.defaultProps.maxFontSizeMultiplier = ANDROID_MAX_FONT_SIZE_MULTIPLIER;

  TextInput.defaultProps = TextInput.defaultProps || {};
  TextInput.defaultProps.maxFontSizeMultiplier = ANDROID_MAX_FONT_SIZE_MULTIPLIER;
}
