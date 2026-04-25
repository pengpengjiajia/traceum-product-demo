import { UIManager } from "react-native";

export function enableLayoutAnimationExperimental() {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}
