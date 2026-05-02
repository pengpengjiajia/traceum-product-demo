/**
 * ThoughtCard.styles.js — 想法卡片样式表
 * 从 ThoughtCard.js 提取
 */
import { StyleSheet } from "react-native";
import { GLASS, HOME_TEXT, READING, SHADOW } from "@shared/theme";

const CARD_RIM_COLOR = GLASS.borderColor;
const CARD_RIM_TOP_COLOR = GLASS.bevelTopColorLight;
const CARD_RIM_BOTTOM_COLOR = GLASS.borderBottomColor;
const FOLDER_CARD_HEIGHT = 136;

const styles = StyleSheet.create({
  // Pin marker: shared by ordinary thought cards, boards, and thought folders.
  pinMarker: {
    width: 8,
    height: 24,
    alignItems: "center",
    flexShrink: 0,
  },
  pinMarkerNeedle: {
    position: "absolute",
    top: 7,
    width: 1.6,
    height: 17,
    borderRadius: 1,
    backgroundColor: "#3C3C43",
  },
  pinMarkerHead: {
    position: "absolute",
    top: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3C3C43",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 1.5,
    elevation: 2,
  },
  pinMarkerDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: "#F4F5F9",
    opacity: 0.9,
  },

  // Folder/Board card — 单层阴影（与 ItemCard 统一）
  // 文件夹容器：相对定位，允许背景插卡露出边界
  pileStackWrapper: {
    position: "relative",
    overflow: "visible",
  },
  // 背景纸卡：绝对定位，无阴影，有 Rim Light 边框，长相同主卡简单旋出
  pileStackLayer: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
  },
  pileCardOuter: {
    marginTop: 4,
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
    // 注意：无 overflow: 'hidden' — 文件夹卡片没有图片，不需要裁切
  },
  folderCardOuter: {
    height: FOLDER_CARD_HEIGHT,
    marginTop: 4,
    marginLeft: 2,
    marginRight: 2,
    marginBottom: 12,
    overflow: "visible",
  },
  folderCardPress: {
    height: FOLDER_CARD_HEIGHT,
    overflow: "visible",
  },
  folderPocketStage: {
    position: "relative",
    height: FOLDER_CARD_HEIGHT,
    overflow: "visible",
  },
  folderPocketImage: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: -1,
    width: "100%",
    height: FOLDER_CARD_HEIGHT + 1,
  },
  folderCardTitle: {
    position: "absolute",
    top: 80,
    left: 20,
    right: 20,
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    color: "#111111",
    letterSpacing: 0,
    textAlign: "center",
    zIndex: 5,
  },
  folderCardTitlePinned: {
    right: 36,
  },
  folderPin: {
    position: "absolute",
    top: 52,
    right: 27,
    zIndex: 4,
  },
  folderCountText: {
    position: "absolute",
    right: 22,
    bottom: 12,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    color: "#8E8E93",
    letterSpacing: 0,
    fontVariant: ["tabular-nums"],
  },
  stackLayer: {
    // 散页效果：仅负责视觉露角，无需自身投影
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CARD_RIM_COLOR,
    borderTopColor: CARD_RIM_TOP_COLOR,
    borderBottomColor: CARD_RIM_BOTTOM_COLOR,
    borderCurve: "continuous",
  },

  selectionOverlay: { position: "absolute", top: 8, right: 8, zIndex: 10 },
  pileCardInner: {
    // 仅保留为兼容性备用（已不使用）
    borderRadius: 20,
  },
  pileImage: { width: "100%", height: 100, backgroundColor: "#F4F5F9" },
  cardPad16: { padding: 14 },
  pileTitleWrap: { flexDirection: "row", alignItems: "flex-start", marginBottom: 8 },
  pileFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  pileIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  pileCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderRadius: 8,
  },

  // Thought card — 单层阴影（与 ItemCard 统一）
  thoughtCard: {
    borderRadius: 20,
    borderCurve: "continuous",
    marginBottom: 12,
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
  // Tag chip — 中性灰色标签（替代灵魂色）
  tagChip: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: "rgba(60,60,67,0.07)",
    marginBottom: 7,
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
