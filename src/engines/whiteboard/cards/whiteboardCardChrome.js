import { GLASS } from "@shared/theme";

export const WHITEBOARD_CARD_RADIUS = 20;
export const WHITEBOARD_CARD_SELECTED_BORDER = "rgba(99,102,241,0.5)";
export const WHITEBOARD_CARD_IDLE_SHADOW = "#1C1C1E";

export function getWhiteboardCardSurface(ac) {
  const isDark = ac.isDark;

  return {
    surfaceColor: isDark ? GLASS.fallbackSurfaceDark : GLASS.fallbackSurfaceLight,
    washColor: isDark ? GLASS.fallbackWashDark : GLASS.fallbackWashLight,
    borderColor: isDark ? GLASS.fallbackBorderColorDark : GLASS.fallbackBorderColor,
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
      shadowColor: accentColor,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.45,
      shadowRadius: 18,
      elevation: 6,
    };
  }

  if (elevated) {
    return {
      shadowColor: idleColor,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 20,
      elevation: 6,
    };
  }

  return {
    shadowColor: idleColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 4,
  };
}
