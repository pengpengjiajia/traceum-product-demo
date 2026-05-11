import { GLASS, S } from "@shared/theme";
import { StyleSheet } from "react-native";

export const WHITEBOARD_CARD_RADIUS = 20;
export const WHITEBOARD_CARD_SELECTED_BORDER = "rgba(99,102,241,0.5)";
export const WHITEBOARD_CARD_IDLE_SHADOW = "#000000";
export const WHITEBOARD_CARD_BORDER_SCREEN_WIDTH = 1;
export const WHITEBOARD_CARD_SELECTED_BORDER_SCREEN_WIDTH = 1.5;

function getSafeZoomScale(zoomScale = 1) {
  const numericScale = Number(zoomScale);
  if (!Number.isFinite(numericScale) || numericScale <= 0) {
    return 1;
  }
  return numericScale;
}

export function getWhiteboardCardSurface(ac) {
  const isDark = ac.isDark;

  return {
    surfaceColor: isDark ? GLASS.fallbackSurfaceDark : GLASS.fallbackSurfaceLight,
    washColor: isDark ? GLASS.fallbackWashDark : GLASS.fallbackWashLight,
    borderColor: isDark ? GLASS.fallbackBorderColorDark : GLASS.fallbackBorderColor,
    borderTopColor: isDark ? GLASS.bevelTopColorDark : GLASS.bevelTopColorLight,
    borderBottomColor: isDark ? GLASS.borderBottomColorDark : GLASS.borderBottomColor,
  };
}

export function getWhiteboardCardShadow({
  selected = false,
  elevated = false,
  accentColor = WHITEBOARD_CARD_SELECTED_BORDER,
  idleColor = WHITEBOARD_CARD_IDLE_SHADOW,
}) {
  if (selected) {
    return {
      ...S(accentColor, 0, 0, 18, 0.45),
      elevation: 0,
    };
  }

  if (elevated) {
    return {
      ...S(idleColor, 0, 8, 20, 0.15),
      elevation: 0,
    };
  }

  return {
    ...S(idleColor, 0, 0, 8, 0.06),
    elevation: 0,
  };
}

export function getWhiteboardCardBorderStyle({
  borderColor,
  borderTopColor,
  borderBottomColor,
  selected = false,
  selectedBorderColor = WHITEBOARD_CARD_SELECTED_BORDER,
  zoomScale = 1,
}) {
  const safeScale = getSafeZoomScale(zoomScale);
  const screenWidth = selected
    ? WHITEBOARD_CARD_SELECTED_BORDER_SCREEN_WIDTH
    : WHITEBOARD_CARD_BORDER_SCREEN_WIDTH;

  if (selected) {
    return {
      borderColor: selectedBorderColor,
      borderWidth: Math.max(StyleSheet.hairlineWidth, screenWidth / safeScale),
    };
  }

  // 非选中态：仅保留上下 bevel（微妙的光影深度），左右透明
  return {
    borderTopColor: borderTopColor || borderColor,
    borderBottomColor: borderBottomColor || borderColor,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderWidth: Math.max(StyleSheet.hairlineWidth, screenWidth / safeScale),
  };
}
