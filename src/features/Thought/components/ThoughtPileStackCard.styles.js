import { StyleSheet } from "react-native";
import { COLOR, GLASS, HOME_TEXT, RADIUS, SHADOW } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";

const CARD_RIM_COLOR = GLASS.borderColor;
const CARD_RIM_TOP_COLOR = GLASS.bevelTopColorLight;
const CARD_RIM_BOTTOM_COLOR = GLASS.borderBottomColor;
const CARD_RADIUS = RADIUS.standard;

const styles = StyleSheet.create({
  root: {
    position: "relative",
    marginBottom: HOME_LAYOUT.thoughtMasonry.rowGap + 6,
    paddingTop: 12,
    paddingHorizontal: 7,
    paddingBottom: 14,
    overflow: "visible",
  },
  stackLayer: {
    position: "absolute",
    borderRadius: CARD_RADIUS,
    borderCurve: "continuous",
    backgroundColor: COLOR.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 1,
  },
  stackBack: {
    top: 2,
    left: 11,
    right: -4,
    height: 164,
    opacity: 0.48,
    transform: [{ rotate: "2.4deg" }],
  },
  stackLeft: {
    top: 18,
    left: -5,
    right: 10,
    height: 164,
    opacity: 0.68,
    transform: [{ rotate: "-2.8deg" }, { translateY: 1 }],
  },
  stackRight: {
    top: 10,
    left: 9,
    right: -7,
    height: 164,
    opacity: 0.58,
    transform: [{ rotate: "3deg" }],
  },
  pressable: {
    zIndex: 3,
    marginHorizontal: 4,
  },
  mainCard: {
    minHeight: 164,
    borderRadius: CARD_RADIUS,
    borderCurve: "continuous",
    backgroundColor: COLOR.card,
    shadowColor: "#000000",
    shadowOffset: SHADOW.light.shadowOffset,
    shadowOpacity: SHADOW.light.shadowOpacity,
    shadowRadius: SHADOW.light.shadowRadius,
    elevation: 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
  },
  content: {
    minHeight: 164,
    paddingTop: 22,
    paddingHorizontal: 16,
    paddingBottom: 14,
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  titleRowSelecting: {
    paddingRight: 30,
  },
  title: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: HOME_TEXT.cardTitle.fontWeight,
    color: "#1A1A1A",
    letterSpacing: 0,
  },
  pin: {
    marginTop: 1,
    marginLeft: 7,
  },
  footer: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stackIconBadge: {
    width: 30,
    height: 30,
    borderRadius: CARD_RADIUS,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(60,60,67,0.055)",
  },
  countBadge: {
    minWidth: 46,
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 3,
    backgroundColor: "rgba(60,60,67,0.06)",
    borderRadius: CARD_RADIUS,
  },
  countText: {
    fontSize: HOME_TEXT.micro.fontSize,
    lineHeight: HOME_TEXT.micro.lineHeight,
    fontWeight: HOME_TEXT.micro.fontWeight,
    color: COLOR.textSecondary,
    letterSpacing: HOME_TEXT.micro.letterSpacing,
    fontVariant: ["tabular-nums"],
  },
  selectionOverlay: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
  },
});

export default styles;
