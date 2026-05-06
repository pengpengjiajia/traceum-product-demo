export const WHEEL_PICKER_ITEM_HEIGHT = 44;
export const WHEEL_PICKER_VISIBLE_ITEMS = 5;
export const WHEEL_PICKER_PADDING_ITEMS = Math.floor(WHEEL_PICKER_VISIBLE_ITEMS / 2);
export const WHEEL_PICKER_HEIGHT = WHEEL_PICKER_ITEM_HEIGHT * WHEEL_PICKER_VISIBLE_ITEMS;
export const WHEEL_PICKER_COLUMN_WIDTH = 84;
export const WHEEL_PICKER_YEAR_COLUMN_WIDTH = 108;

export const getWheelPickerHighlightColors = (ac) => ({
  backgroundColor: ac?.isDark ? "rgba(255,255,255,0.09)" : "rgba(60,60,67,0.055)",
  borderColor: ac?.isDark ? "rgba(255,255,255,0.16)" : "rgba(60,60,67,0.08)",
});

export const getWheelPickerTextState = (ac, isSelected) => ({
  color: isSelected ? ac?.text1 || "#1C1C1E" : ac?.text3 || "#C7C7CC",
  fontWeight: isSelected ? "600" : "500",
  opacity: isSelected ? 1 : 0.58,
});
