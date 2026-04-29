/**
 * ThoughtCard.styles.js — 想法卡片样式表
 * 从 ThoughtCard.js 提取
 */
import { StyleSheet } from "react-native";
import { GLASS, HOME_TEXT, READING, SHADOW } from "@shared/theme";

const CARD_RIM_COLOR = GLASS.borderColor;
const CARD_RIM_TOP_COLOR = GLASS.bevelTopColorLight;
const CARD_RIM_BOTTOM_COLOR = GLASS.borderBottomColor;
const FOLDER_CARD_HEIGHT = 116;

const styles = StyleSheet.create({
  // PushPin
  pinWrap: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "25deg" }],
    marginTop: -4,
    marginRight: -4,
  },
  pinNeedle: {
    position: "absolute",
    bottom: 3,
    left: 11,
    width: 2,
    height: 10,
    backgroundColor: "#8E8E93",
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
  },
  pinShadow: {
    position: "absolute",
    bottom: 2,
    left: 10.5,
    width: 3,
    height: 1.5,
    borderRadius: 1.5,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  pinHead: {
    position: "absolute",
    top: 3,
    left: 7,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.1)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
    elevation: 2,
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
    marginBottom: 8,
    overflow: "visible",
  },
  folderCardPress: {
    height: FOLDER_CARD_HEIGHT,
    overflow: "visible",
  },
  folderIconStage: {
    position: "relative",
    height: FOLDER_CARD_HEIGHT,
    overflow: "visible",
  },
  folderIconShadow: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 2,
    height: 76,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.01)",
    shadowColor: "#000000",
    shadowOffset: SHADOW.light.shadowOffset,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 1,
  },
  folderSvg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  folderCardTitle: {
    position: "absolute",
    top: 65,
    left: 20,
    right: 20,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600",
    color: "#111111",
    letterSpacing: 0,
    textAlign: "center",
    zIndex: 5,
  },
  folderPin: {
    position: "absolute",
    top: 38,
    right: 26,
    width: 18,
    height: 34,
    alignItems: "center",
    zIndex: 4,
  },
  folderPinNeedle: {
    position: "absolute",
    top: 12,
    width: 3,
    height: 22,
    borderRadius: 1.5,
    backgroundColor: "#3C3C43",
  },
  folderPinHead: {
    position: "absolute",
    top: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3C3C43",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  folderPinDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#F4F5F9",
    opacity: 0.9,
  },
  folderCountText: {
    position: "absolute",
    right: 22,
    bottom: 10,
    fontSize: 12,
    lineHeight: 15,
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
  // 置顶图标 — 裸图标 + 紫色聚光灯（无包裹层）
  // 给足 padding 防止聚光灯（textShadow）被边框直接裁切成方块
  // 用负 margin 抵消 padding 占用，精确对齐首行文本中心
  pinInline: {
    padding: 8,
    marginTop: -3,
    marginLeft: -4,
  },
});

export default styles;
