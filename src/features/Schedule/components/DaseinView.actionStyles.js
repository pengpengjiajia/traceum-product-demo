import { StyleSheet } from "react-native";
import { HOME_TEXT } from "@shared/theme";

const ACTION_TIME_COL_W = 30;
const ACTION_HEADER_TO_FIRST_ANCHOR_GAP = 6;
const ACTION_TIME_TO_CARD_GAP = 2;
const ACTION_ROW_GAP = 22;
const ACTION_CARD_MIN_H = 72;
const ACTION_CARD_PAD_V = 10;
const ACTION_CARD_PAD_H = 20;

export const actionFlowStyles = {
  // ── 行动整体容器：柔白大气层面板，创造时间流的深度感 ──
  actionsContainer: {
    overflow: "visible",
    paddingVertical: 10,
  },

  // ── 行动行（容器内的列表项，无独立阴影/边框） ──
  actionRowBounceable: {
    marginBottom: 0,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    position: "relative",
    overflow: "visible",
  },
  actionRowSurface: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    borderRadius: 20,
    paddingVertical: 0,
    paddingRight: 0,
    overflow: "visible",
  },
  actionRowSurfaceDone: {
    backgroundColor: "rgba(60,60,67,0.06)",
  },

  // ── 行动卡片（实体悬浮架构：取代全局白板的新焦点容器） ──
  actionCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 9,
    paddingBottom: 9,
    paddingLeft: 0,
    paddingRight: 4,
    borderRadius: 20,
  },
  actionCardActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },

  // ── 行动之间的分割线 ──
  actionDivider: {
    height: ACTION_ROW_GAP,
    backgroundColor: "transparent",
    marginLeft: 0,
    marginRight: 0,
  },
  timeCol: {
    width: ACTION_TIME_COL_W,
    justifyContent: "flex-start",
    alignItems: "flex-start",
    paddingLeft: 0,
    paddingRight: 0,
    position: "relative",
  },
  actionTimelineContent: {
    flex: 1,
    minWidth: 0,
    paddingRight: 0,
  },
  actionTimeStack: {
    minHeight: 21,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "flex-start",
    gap: 8,
    marginBottom: ACTION_TIME_TO_CARD_GAP,
  },
  timeAnchorLine: {
    position: "absolute",
    top: -14,
    bottom: -26,
    left: 9,
    width: StyleSheet.hairlineWidth,
    borderRadius: 20,
    backgroundColor: "rgba(60,60,67,0.075)",
  },
  timeAnchorLineFirst: {
    top: 9,
  },
  timeAnchorLineLast: {
    bottom: 132,
  },
  timeAnchorDot: {
    position: "absolute",
    left: 5.5,
    top: 5,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#C7C7CC",
  },
  timeAnchorDotCurrent: {
    left: 4.5,
    top: 4,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#1C1C1E",
  },
  actionRowSurfaceCurrent: {
    backgroundColor: "rgba(60,60,67,0.035)",
  },
  actionAnchorCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minHeight: ACTION_CARD_MIN_H,
    paddingTop: ACTION_CARD_PAD_V,
    paddingBottom: ACTION_CARD_PAD_V,
    paddingLeft: ACTION_CARD_PAD_H,
    paddingRight: ACTION_CARD_PAD_H,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.96)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(60,60,67,0.055)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.055,
    shadowRadius: 7,
    elevation: 2,
  },
  actionAnchorCardCurrent: {
    backgroundColor: "#FFFFFF",
  },
  actionAnchorCardDone: {
    borderColor: "rgba(60,60,67,0.05)",
  },
  timeText: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
    color: "#8E8E93",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.8,
  },
  durationText: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "500",
    color: "#C7C7CC",
    fontVariant: ["tabular-nums"],
    marginTop: 0,
  },
  // 内容体
  actionBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    zIndex: 1,
  },
  actionBodyScrubbing: {
    paddingRight: 74,
  },
  actionBodyPressable: {
    alignSelf: "stretch",
    maxWidth: "100%",
  },
  actionContentStack: {
    flex: 1,
    minWidth: 0,
  },
  actionTitle: {
    fontSize: HOME_TEXT.cardBody.fontSize,
    fontWeight: "600",
    color: HOME_TEXT.cardTitle.color,
    lineHeight: 22,
    letterSpacing: 0,
  },
  actionTitleDone: {
    color: "#8E8E93",
    opacity: 0.72,
    textDecorationLine: "line-through",
    textDecorationStyle: "solid",
    textDecorationColor: "#8E8E93",
  },
  actionDescription: {
    marginTop: 4,
    fontSize: HOME_TEXT.caption.fontSize,
    lineHeight: 18,
    fontWeight: "500",
    letterSpacing: 0,
  },
  actionMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 6,
  },
  actionMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    maxWidth: "100%",
  },
  actionMetaIcon: {
    marginRight: 4,
  },
  actionMetaText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    letterSpacing: 0,
  },
  // 标签 pill — 改为细线边框风格
  tag: {
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 3,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tagLabel: {
    fontSize: 9,
    fontWeight: "500",
    letterSpacing: 0.2,
  },

  // ── 当下行动列表：只承载行动行，时间/时长收敛在每一行内部 ──
  nowStripPane: {
    paddingTop: 0,
    paddingBottom: 8,
    overflow: "visible",
  },
  nowActionList: {
    marginTop: ACTION_HEADER_TO_FIRST_ANCHOR_GAP,
    overflow: "visible",
  },

  // ── 专注番茄钟入口：小号内联计时胶囊，只作为标题旁辅助入口 ──
  focusTimerPill: {
    height: 26,
    minWidth: 78,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 9,
    backgroundColor: "rgba(142,142,147,0.06)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(142,142,147,0.18)",
  },
  focusTimerText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "600",
    color: "#8E8E93",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.5,
  },

  // ── 朝向分组：目标标题高于行动标题，避免层级倒置 ──
  daseinGroupHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
    paddingHorizontal: 2,
  },
  daseinGroupAccent: {
    width: 3,
    height: 22,
    borderRadius: 20,
    marginRight: 10,
  },
  daseinGroupTitle: {
    flex: 1,
    fontSize: HOME_TEXT.cardBody.fontSize,
    lineHeight: 22,
    fontWeight: "600",
    letterSpacing: 0,
  },
  daseinGroupBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  daseinGroupBadgeText: {
    fontSize: HOME_TEXT.micro.fontSize,
    lineHeight: HOME_TEXT.micro.lineHeight,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  daseinGroupMeta: {
    fontSize: HOME_TEXT.caption.fontSize,
    lineHeight: HOME_TEXT.caption.lineHeight,
    fontWeight: HOME_TEXT.caption.fontWeight,
    letterSpacing: HOME_TEXT.caption.letterSpacing,
    paddingLeft: 15,
    marginBottom: 8,
    fontVariant: ["tabular-nums"],
  },
  daseinGroupFreeMeta: {
    fontStyle: "italic",
  },

  // ── 情绪选择器 ──
  moodPickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 4,
  },
  moodBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  moodEmoji: {
    fontSize: 18,
  },

  // ── 行动时长 Scrubber（独立于行动卡片，不覆盖内容）──
  durationScrubWrap: {
    overflow: "visible",
    paddingTop: 0,
    paddingBottom: 0,
  },
  durationMinutesOnlyWrap: {
    alignItems: "center",
  },
  durationCardProgressFill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 20,
    zIndex: 0,
  },
  durationScrubCardPill: {
    position: "absolute",
    right: 14,
    top: "50%",
    marginTop: -16,
    zIndex: 4,
  },
  durationMinutesOnlyPill: {
    minWidth: 58,
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  durationScrubValue: {
    fontSize: 15,
    lineHeight: 18,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
    letterSpacing: -0.25,
  },

  // ── 提取的内联样式（P0 性能优化）──
  rowCenter: { flexDirection: "row", alignItems: "center", flex: 1 },
  energyFillBase: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
  },
  minutesOverlay: {
    position: "absolute",
    right: 8,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    zIndex: 3,
  },
  minutesText: { fontSize: 17, fontWeight: "600", letterSpacing: -0.3 },
  pastOpacity: { opacity: 0.7 },
  flexSpacer: { flex: 1 },
  panoramaEmptyText: { fontSize: 11, color: "#C7C7CC", marginTop: 4 },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sectionMarginBottom: { marginBottom: 6 },
};
