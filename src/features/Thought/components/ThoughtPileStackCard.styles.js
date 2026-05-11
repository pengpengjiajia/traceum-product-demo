import { StyleSheet } from "react-native";
import { COLOR, GLASS, HOME_TEXT, RADIUS, SHADOW, S } from "@shared/theme";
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
    top: 12,
    left: 11,
    right: 11,
    bottom: 14,
    opacity: 0.6,
    borderRadius: CARD_RADIUS,
    borderCurve: "continuous",
    backgroundColor: COLOR.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
    ...S("#000000", 0, 0, 8, 0.045),
    elevation: 0,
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
    ...S("#000", 0, 0, 8, 0.06),
    elevation: 0,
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
