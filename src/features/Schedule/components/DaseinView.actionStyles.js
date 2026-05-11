import { StyleSheet } from "react-native";
import { HOME_TEXT , S } from "@shared/theme";

const ACTION_TIME_COL_W = 30;
const ACTION_HEADER_TO_FIRST_ANCHOR_GAP = 6;
const ACTION_TIME_TO_CARD_GAP = 2;
const ACTION_ROW_GAP = 22;
const ACTION_CARD_MIN_H = 72;
const ACTION_CARD_PAD_V = 10;
const ACTION_CARD_PAD_H = 20;
const ACTION_RAIL_X = 9;
const ACTION_RAIL_W = 0.75;
const ACTION_DOT_SIZE = 7.2;
const ACTION_DOT_CURRENT_SIZE = 8.2;
const ACTION_DOT_CENTER_Y = 8.5;
const ACTION_IMAGE_THUMB_SIZE = 48;
export const ACTION_DESCRIPTION_ACTIVE_COLOR = "rgba(28,28,30,0.78)";
export const ACTION_DONE_TEXT_COLOR = "#8E8E93";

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
    ...S("#000", 0, 4, 12, 0.06),
    elevation: 0,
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
    top: 0,
    bottom: -ACTION_ROW_GAP,
    left: ACTION_RAIL_X - ACTION_RAIL_W / 2,
    width: ACTION_RAIL_W,
    borderRadius: 20,
    backgroundColor: "rgba(60,60,67,0.085)",
  },
  timeAnchorLineFirst: {
    top: ACTION_DOT_CENTER_Y,
  },
  timeAnchorLineLast: {
    bottom: 132,
  },
  timeAnchorDot: {
    position: "absolute",
    left: ACTION_RAIL_X - ACTION_DOT_SIZE / 2,
    top: ACTION_DOT_CENTER_Y - ACTION_DOT_SIZE / 2,
    width: ACTION_DOT_SIZE,
    height: ACTION_DOT_SIZE,
    borderRadius: ACTION_DOT_SIZE / 2,
    backgroundColor: "#C7C7CC",
  },
  timeAnchorDotCurrent: {
    left: ACTION_RAIL_X - ACTION_DOT_CURRENT_SIZE / 2,
    top: ACTION_DOT_CENTER_Y - ACTION_DOT_CURRENT_SIZE / 2,
    width: ACTION_DOT_CURRENT_SIZE,
    height: ACTION_DOT_CURRENT_SIZE,
    borderRadius: ACTION_DOT_CURRENT_SIZE / 2,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.92)",
    ...S("#000", 0, 0, 3, 0.08),
    elevation: 0,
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
    ...S("#000", 0, 0, 7, 0.055),
    elevation: 0,
  },
  actionAnchorCardCurrent: {
    backgroundColor: "#FFFFFF",
  },
  actionAnchorCardDone: {
    borderColor: "rgba(60,60,67,0.05)",
  },
  timeText: {
    fontSize: HOME_TEXT.timeAnchor.fontSize,
    lineHeight: HOME_TEXT.timeAnchor.lineHeight,
    fontWeight: HOME_TEXT.timeAnchor.fontWeight,
    color: HOME_TEXT.timeAnchor.color,
    fontVariant: ["tabular-nums"],
    letterSpacing: HOME_TEXT.timeAnchor.letterSpacing,
  },
  durationText: {
    fontSize: HOME_TEXT.timeAnchorDuration.fontSize,
    lineHeight: HOME_TEXT.timeAnchorDuration.lineHeight,
    fontWeight: HOME_TEXT.timeAnchorDuration.fontWeight,
    color: HOME_TEXT.timeAnchorDuration.color,
    fontVariant: ["tabular-nums"],
    letterSpacing: HOME_TEXT.timeAnchorDuration.letterSpacing,
    marginTop: 0,
  },
  // 内容体
  actionBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    zIndex: 1,
  },
  actionTextScrubbing: {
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
    fontSize: HOME_TEXT.compactCardTitle.fontSize,
    fontWeight: HOME_TEXT.compactCardTitle.fontWeight,
    color: HOME_TEXT.compactCardTitle.color,
    lineHeight: HOME_TEXT.compactCardTitle.lineHeight,
    letterSpacing: HOME_TEXT.compactCardTitle.letterSpacing,
  },
  actionTitleDone: {
    color: ACTION_DONE_TEXT_COLOR,
    opacity: 0.72,
    textDecorationLine: "line-through",
    textDecorationStyle: "solid",
    textDecorationColor: ACTION_DONE_TEXT_COLOR,
  },
  actionDescription: {
    marginTop: 4,
    fontSize: HOME_TEXT.compactCardBody.fontSize,
    lineHeight: HOME_TEXT.compactCardBody.lineHeight,
    fontWeight: HOME_TEXT.compactCardBody.fontWeight,
    letterSpacing: HOME_TEXT.compactCardBody.letterSpacing,
  },
  actionDescriptionDone: {
    color: ACTION_DONE_TEXT_COLOR,
    opacity: 0.72,
  },
  actionDualPreviewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 4,
    gap: 4,
  },
  actionDualPreviewIcon: {
    marginTop: 3,
    flexShrink: 0,
  },
  actionImagePreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 6,
  },
  actionImageThumb: {
    width: ACTION_IMAGE_THUMB_SIZE,
    height: ACTION_IMAGE_THUMB_SIZE,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#F4F5F9",
  },
  actionImageThumbDone: {
    opacity: 0.62,
  },
  actionImageThumbImage: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  actionImageMoreBadge: {
    width: ACTION_IMAGE_THUMB_SIZE,
    height: ACTION_IMAGE_THUMB_SIZE,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(60,60,67,0.07)",
  },
  actionImageMoreText: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
    color: "#8E8E93",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0,
  },
  actionImageModalContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.95)",
  },
  actionImageModalCloseArea: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  actionImageModalImage: {
    width: "100%",
    height: "82%",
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
    minWidth: 72,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 8,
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
    letterSpacing: 0,
  },
  focusTimerUnitText: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
    color: "#8E8E93",
  },

  // ── 朝向分组：目标标题高于行动标题，避免层级倒置 ──
  daseinGroupHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
    paddingHorizontal: 2,
  },
  daseinGroupAccent: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },
  daseinGroupTitle: {
    flex: 1,
    fontSize: HOME_TEXT.cardBody.fontSize,
    lineHeight: 22,
    fontWeight: "600",
    letterSpacing: 0,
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
  durationScrubCardPillWithMedia: {
    top: 14,
    marginTop: 0,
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
    elevation: 0,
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
