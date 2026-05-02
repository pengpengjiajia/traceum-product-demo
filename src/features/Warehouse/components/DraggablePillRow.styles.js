import { StyleSheet } from "react-native";
import { PILL } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";

export const PILL_H = PILL.height;
export const PILL_GAP = HOME_LAYOUT.selector.rowGap;

export const styles = StyleSheet.create({
  container: {
    paddingBottom: 8,
    paddingTop: HOME_LAYOUT.selector.paddingTop,
    overflow: "visible",
  },
  row: {
    flexDirection: "row",
    gap: PILL_GAP,
    paddingHorizontal: HOME_LAYOUT.sidePadding,
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: "100%",
    alignContent: "flex-start",
    gap: PILL_GAP,
    paddingHorizontal: HOME_LAYOUT.sidePadding,
  },
  pill: {
    height: PILL_H,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: PILL_H / 2,
    overflow: "hidden",
    backgroundColor: PILL.inactiveFillLight,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PILL.inactiveBorderLight,
  },
  pillEditing: {},
  pillPressable: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  pillText: {
    fontSize: PILL.textSize,
    fontWeight: PILL.textWeightInactive,
    color: "#8E8E93",
  },
  deleteBadge: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 2,
  },
});
