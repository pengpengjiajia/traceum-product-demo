import { StyleSheet } from "react-native";
import { HOME_TEXT } from "@shared/theme";

const ACTION_TIME_COL_W = 86;
const ACTION_CONTENT_LEFT = ACTION_TIME_COL_W;

export const actionFlowStyles = {
  // ── 行动整体容器：柔白大气层面板，创造时间流的深度感 ──
  actionsContainer: {
    overflow: "visible",
    paddingVertical: 12,
  },

  // ── 行动行（容器内的列表项，无独立阴影/边框） ──
  actionRowBounceable: {
    marginBottom: 0,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: 170,
    position: "relative",
    overflow: "visible",
  },
  actionRowSurface: {
    flex: 1,
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: 170,
    borderRadius: 20,
    paddingVertical: 8,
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
    height: 20,
    backgroundColor: "transparent",
    marginLeft: 0,
    marginRight: 0,
  },
  timeCol: {
    width: ACTION_TIME_COL_W,
    minHeight: 154,
    justifyContent: "center",
    alignItems: "flex-start",
    paddingLeft: 0,
    paddingRight: 0,
    position: "relative",
  },
  actionTimeStack: {
    alignItems: "flex-start",
    justifyContent: "center",
    marginLeft: 31,
  },
  timeAnchorLine: {
    position: "absolute",
    top: -6,
    bottom: -6,
    left: 10,
    width: StyleSheet.hairlineWidth,
    borderRadius: 20,
    backgroundColor: "rgba(60,60,67,0.12)",
  },
  timeAnchorLineFirst: {
    top: "50%",
  },
  timeAnchorLineLast: {
    bottom: "50%",
  },
  timeAnchorDot: {
    position: "absolute",
    left: 6.5,
    top: "50%",
    width: 7,
    height: 7,
    marginTop: -3.5,
    borderRadius: 3.5,
    backgroundColor: "#C7C7CC",
  },
  timeAnchorDotCurrent: {
    left: 5.5,
    width: 9,
    height: 9,
    marginTop: -4.5,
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
    minHeight: 154,
    paddingTop: 20,
    paddingBottom: 20,
    paddingLeft: 20,
    paddingRight: 20,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(60,60,67,0.06)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  actionAnchorCardCurrent: {
    backgroundColor: "#FFFFFF",
  },
  actionAnchorCardDone: {
    borderColor: "rgba(60,60,67,0.05)",
  },
  timeText: {
    fontSize: 14,
    lineHeight: 17,
    fontWeight: "600",
    color: "#8E8E93",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0,
  },
  durationText: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "500",
    color: "#C7C7CC",
    fontVariant: ["tabular-nums"],
    marginTop: 1,
  },
  // 彩色竖条 (灵魂色线索，3px)
  bar: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 9999,
    marginRight: 12,
    marginVertical: 4,
    overflow: "visible",
    zIndex: 1,
  },

  // 内容体
  actionBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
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
    opacity: 0.56,
  },
  actionDescription: {
    marginTop: 6,
    fontSize: HOME_TEXT.caption.fontSize,
    lineHeight: 20,
    fontWeight: "500",
    letterSpacing: 0,
  },
  actionMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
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
    marginTop: 2,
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
    paddingTop: 4,
    paddingBottom: 6,
  },
  durationMinutesOnlyWrap: {
    alignItems: "center",
  },
  durationScrubListOffset: {
    marginLeft: ACTION_CONTENT_LEFT,
    marginRight: 10,
    marginTop: -2,
  },
  durationScrubTimelineOffset: {
    marginLeft: ACTION_CONTENT_LEFT,
    marginRight: 8,
    marginTop: -2,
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
    shadowOpacity: 0.1,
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
