/**
 * ThoughtCard.styles.js — 想法卡片样式表
 * 从 ThoughtCard.js 提取
 */
import { StyleSheet } from "react-native";
import { GLASS, HOME_TEXT, READING, SHADOW } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";

const CARD_RIM_COLOR = GLASS.borderColor;
const CARD_RIM_TOP_COLOR = GLASS.bevelTopColorLight;
const CARD_RIM_BOTTOM_COLOR = GLASS.borderBottomColor;

const styles = StyleSheet.create({
  // Board card — 单层阴影（与 ItemCard 统一）
  pileStackWrapper: {
    position: "relative",
    marginBottom: HOME_LAYOUT.thoughtMasonry.rowGap,
    overflow: "visible",
  },
  pileStackLayer: {
    position: "absolute",
    zIndex: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.045,
    shadowRadius: 7,
    elevation: 1,
  },
  pileBoardLayerBack: {
    top: 0,
    left: 12,
    right: 6,
    height: 92,
    opacity: 0.46,
    transform: [{ rotate: "-1.2deg" }],
  },
  pileCardOuter: {
    zIndex: 3,
    marginTop: 0,
    marginLeft: 4,
    marginRight: 4,
    // 仅控制布局，不承载阴影（阴影在 contentStyle 里，同 thoughtCard）
  },
  // Bounceable contentStyle：完全对齐 thoughtCard 的视觉规范
  pileCardContent: {
    borderRadius: 20,
    borderCurve: "continuous",
    // 阴影在 contentStyle（无 overflow:hidden，不会被裁切）
    shadowColor: "#000000",
    shadowOffset: SHADOW.light.shadowOffset,
    shadowOpacity: SHADOW.light.shadowOpacity,
    shadowRadius: SHADOW.light.shadowRadius,
    elevation: 2,
    // Rim Light 边框
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
  },

  selectionOverlay: { position: "absolute", top: 8, right: 8, zIndex: 10 },
  cardPad16: { padding: 14 },
  pileTitleWrap: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  pileFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },

  // Thought card — 单层阴影（与 ItemCard 统一）
  thoughtCard: {
    borderRadius: 20,
    borderCurve: "continuous",
    marginBottom: HOME_LAYOUT.thoughtMasonry.rowGap,
    // L1 单层阴影
    shadowColor: "#000000",
    shadowOffset: SHADOW.light.shadowOffset,
    shadowOpacity: SHADOW.light.shadowOpacity,
    shadowRadius: SHADOW.light.shadowRadius,
    elevation: 2,
    // Rim Light：顶亮底暗
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
  },
  thoughtImage: {
    width: "100%",
    height: 120,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: "#F4F5F9",
  },
  metaFooter: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  // Tag chip — bottom meta only; label comes from thoughts.tag_label.
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: "rgba(60,60,67,0.07)",
  },
  tagChipDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  tagChipText: {
    fontSize: 10,
    fontWeight: "500",
    color: "#8E8E93",
    letterSpacing: 0.2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  thoughtTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: HOME_TEXT.cardTitle.fontWeight,
    lineHeight: 22,
    letterSpacing: 0,
    color: "#1A1A1A",
  },
  thoughtContent: {
    fontSize: 13,
    fontWeight: READING.body.fontWeight,
    lineHeight: 20,
    color: READING.body.color,
    letterSpacing: READING.body.letterSpacing,
    marginBottom: 10,
  },
  metaRow: { flexDirection: "row", alignItems: "center", opacity: 0.5 },
  metaText: {
    fontSize: HOME_TEXT.micro.fontSize,
    lineHeight: HOME_TEXT.micro.lineHeight,
    fontWeight: HOME_TEXT.micro.fontWeight,
    fontVariant: ["tabular-nums"],
    marginLeft: 4,
    letterSpacing: HOME_TEXT.micro.letterSpacing,
    color: HOME_TEXT.micro.color,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    flexWrap: "wrap",
    gap: 4,
  },
  backlinkBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(60,60,67,0.06)",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeEmoji: { fontSize: 9 },
  backlinkText: {
    fontSize: 9,
    color: "#3C3C43",
    marginLeft: 2,
    fontWeight: "500",
    letterSpacing: 0.2,
    fontVariant: ["tabular-nums"],
  },
  iterBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(60,60,67,0.06)",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  iterText: {
    fontSize: 9,
    color: "#3C3C43",
    marginLeft: 2,
    fontWeight: "500",
    letterSpacing: 0.2,
    fontVariant: ["tabular-nums"],
  },
  // Inline pin uses the exact same marker geometry as the folder pin.
  pinInline: {
    marginTop: 1,
    marginLeft: 7,
  },
});

export default styles;
