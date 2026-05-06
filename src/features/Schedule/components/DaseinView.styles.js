import { StyleSheet } from "react-native";
import { HOME_TEXT, SHADOW } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";
import { actionFlowStyles } from "./DaseinView.actionStyles";
import {
  durationStyles,
  panoramaEntryStyles,
  thoughtInlineStyles,
  tidalStyles,
} from "./DaseinView.auxStyles";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: "relative",
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: HOME_LAYOUT.dasein.sidePadding,
    paddingTop: HOME_LAYOUT.dasein.scrollTopPadding,
    paddingBottom: HOME_LAYOUT.dasein.scrollBottomPadding,
  },

  // ===== 综合概览卡片 (Overview Card) =====
  overviewCard: {
    borderRadius: 20,
    paddingTop: 16,
    paddingBottom: 4,
    paddingHorizontal: 0,
    marginBottom: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(150, 150, 150, 0.12)",
    shadowColor: "#1C1C1E",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },

  // ===== 强化的分区标题 (Section Headers) =====
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 10,
    paddingHorizontal: 0,
  },
  sectionTitle: {
    fontSize: HOME_TEXT.pageTitle.fontSize,
    lineHeight: HOME_TEXT.pageTitle.lineHeight,
    fontWeight: HOME_TEXT.pageTitle.fontWeight,
    color: HOME_TEXT.pageTitle.color,
    letterSpacing: HOME_TEXT.pageTitle.letterSpacing,
  },
  tidalHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: HOME_TEXT.pageTitle.lineHeight + 8,
    marginTop: 0,
    marginBottom: 2,
    paddingHorizontal: 0,
  },
  tidalHeaderLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tidalHeaderTitleSlot: {
    minHeight: HOME_TEXT.pageTitle.lineHeight + 8,
    justifyContent: "center",
  },
  tidalHeaderTitle: {
    fontSize: HOME_TEXT.pageTitle.fontSize,
    lineHeight: HOME_TEXT.pageTitle.lineHeight,
    fontWeight: HOME_TEXT.pageTitle.fontWeight,
    color: HOME_TEXT.pageTitle.color,
    letterSpacing: HOME_TEXT.pageTitle.letterSpacing,
    includeFontPadding: false,
    flexShrink: 1,
  },
  tidalHeaderDateTitle: {
    fontSize: HOME_TEXT.pageTitle.fontSize - 3,
    lineHeight: HOME_TEXT.pageTitle.lineHeight,
    fontWeight: HOME_TEXT.pageTitle.fontWeight,
    letterSpacing: HOME_TEXT.pageTitle.letterSpacing,
  },
  tidalHeaderRight: {
    minWidth: 44,
    minHeight: HOME_TEXT.pageTitle.lineHeight + 8,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  tidalHeaderIconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  tidalHeaderDiaryIconStack: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tidalHeaderDiaryIconLayer: {
    position: "absolute",
    left: 0,
    top: 0,
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tidalHeaderPlanningButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  tidalHeaderPlanningPill: {
    height: 30,
    minWidth: 70,
    paddingHorizontal: 10,
    borderRadius: 15,
  },
  tidalHeaderPlanningShadow: {
    borderRadius: 15,
  },
  tidalHeaderPlanningContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  tidalHeaderPlanningText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "500",
    letterSpacing: -0.2,
  },
  // ===== 面包屑 =====
  seeAll: {
    fontSize: HOME_TEXT.micro.fontSize,
    lineHeight: HOME_TEXT.micro.lineHeight,
    color: HOME_TEXT.caption.color,
    fontWeight: HOME_TEXT.micro.fontWeight,
    letterSpacing: HOME_TEXT.micro.letterSpacing,
  },

  // ===== 通用分隔线 =====
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0, 0, 0, 0.06)",
  },

  ...actionFlowStyles,

  // ===== 想法行（关联想法仍用） =====
  thoughtRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 11,
  },
  thoughtDot: {
    width: 28,
    height: 28,
    borderRadius: 20,
    backgroundColor: "rgba(0, 122, 255, 0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  thoughtTitle: {
    fontSize: HOME_TEXT.cardBody.fontSize,
    lineHeight: HOME_TEXT.cardBody.lineHeight,
    fontWeight: HOME_TEXT.cardBody.fontWeight,
    color: HOME_TEXT.cardBody.color,
    flex: 1,
    marginRight: 8,
  },
  thoughtSub: {
    fontSize: HOME_TEXT.caption.fontSize,
    lineHeight: HOME_TEXT.caption.lineHeight,
    fontWeight: HOME_TEXT.caption.fontWeight,
    color: HOME_TEXT.caption.color,
    marginTop: 2,
    letterSpacing: HOME_TEXT.caption.letterSpacing,
  },

  // ===== 强化的空状态 (Enhanced Empty State) =====
  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
    backgroundColor: "rgba(255,255,255,0.32)",
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(0,0,0,0.04)",
    marginHorizontal: 4,
    marginBottom: 20,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: HOME_TEXT.cardTitle.fontSize,
    lineHeight: HOME_TEXT.cardTitle.lineHeight,
    fontWeight: HOME_TEXT.cardTitle.fontWeight,
    color: HOME_TEXT.cardTitle.color,
    marginBottom: 8,
    letterSpacing: HOME_TEXT.cardTitle.letterSpacing,
  },
  emptySubtitle: {
    fontSize: HOME_TEXT.cardBody.fontSize,
    color: HOME_TEXT.caption.color,
    lineHeight: HOME_TEXT.cardBody.lineHeight,
    fontWeight: HOME_TEXT.cardBody.fontWeight,
    letterSpacing: HOME_TEXT.cardBody.letterSpacing,
    textAlign: "center",
    marginBottom: 24,
  },
  emptyCtaBtn: {
    backgroundColor: "#1C1C1E",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  emptyCtaText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  }, // ===== Independent Thought Cards =====

  // ── 当下添加行动 FAB：复用想法页 GlassAddButton，只负责固定定位 ──
  actionAddFab: {
    position: "absolute",
    bottom: HOME_LAYOUT.fab.bottom,
    right: HOME_LAYOUT.fab.right,
    zIndex: 40,
    elevation: 20,
  },
  dayRecordAccessoryLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 80,
    elevation: 40,
  },
  dayRecordMarkdownAccessoryHost: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    zIndex: 82,
    elevation: 42,
  },
  dayRecordMentionAccessoryHost: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.06)",
    overflow: "hidden",
    zIndex: 84,
    elevation: 44,
  },

  // ===== Pile Pill Tabs =====
  pilePill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.45)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.6)",
  },
  pilePillActive: {
    backgroundColor: "#FFFFFF",
    borderColor: "rgba(0,0,0,0.06)",
    // 聚光灯效果：中性色阴影，内外背景统一
    ...SHADOW.light,
  },
  pilePillText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#8E8E93",
    maxWidth: 100,
    letterSpacing: -0.1,
  },
  pilePillTextActive: {
    color: "#1C1C1E",
    fontWeight: "500",
  },
  pilePillCountBadge: {
    marginLeft: 6,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: "center",
  },
  pilePillCountBadgeActive: {
    backgroundColor: "rgba(28,28,30,0.06)",
  },
  pilePillCount: {
    fontSize: 10,
    fontWeight: "600",
    color: "#B0B0B5",
    fontVariant: ["tabular-nums"],
  },

  // ===== Picker Modal =====
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.15)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 30,
  },
  pickerHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E5E5EA",
    alignSelf: "center",
    marginBottom: 16,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#1C1C1E",
    marginBottom: 4,
  },
  pickerSub: {
    fontSize: 13,
    color: "#8E8E93",
    marginBottom: 16,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0, 0, 0, 0.06)",
  },
  pickerCheck: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E5E5EA",
    alignItems: "center",
    justifyContent: "center",
  },
  pickerCheckActive: {
    backgroundColor: "#1C1C1E",
    borderColor: "#1C1C1E",
    shadowColor: "#1C1C1E",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  pickerRowTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#1C1C1E",
  },
  pickerRowCount: {
    fontSize: 13,
    color: "#8E8E93",
    marginTop: 2,
  },
  pickerDone: {
    backgroundColor: "#1C1C1E",
    borderRadius: 20,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 16,
    shadowColor: "#1C1C1E",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  pickerDoneText: {
    fontSize: 17,
    fontWeight: "600",
    color: "#FFF",
  },

  // ===== 目标卡片 =====
  goalCard: {
    flexDirection: "row",
    marginBottom: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
    overflow: "hidden",
  },
  goalAccent: {
    width: 3,
    borderRadius: 1.5,
    marginVertical: 10,
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1C1C1E",
    letterSpacing: -0.2,
  },

  // Layout
  flex1: { flex: 1 },
  heightSpacer100: { height: HOME_LAYOUT.dasein.bottomSpacer },
  weekStripOpen: {
    marginBottom: 0,
  },
  tidalOpenSection: {
    paddingTop: 0,
    paddingBottom: HOME_LAYOUT.dasein.tidalSectionBottom,
    paddingHorizontal: 0,
  },

  // Header bar
  headerBar: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 0,
    paddingBottom: 8,
  },
  headerBaselineRow: { flexDirection: "row", alignItems: "baseline" },
  headerMonth: {
    fontSize: 25,
    fontWeight: "600",
    color: "#1C1C1E",
    letterSpacing: 0,
    includeFontPadding: false,
  },
  headerMonthUnit: { fontSize: 15, color: "#1C1C1E", marginLeft: 2, marginBottom: 4 },
  headerMonthEng: {
    fontSize: 11,
    fontWeight: "600",
    color: "#A1A1A6",
    marginLeft: 6,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 4,
  },

  // 晨曦区域（一日之形 + 语句）
  dawnRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  dawnSentence: {
    flex: 1,
    fontSize: 13,
    color: "#8E8E93",
    letterSpacing: 0.2,
  },

  // ===== 规划紧凑入口 =====
  planEntryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 4,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(0,0,0,0.06)",
  },
  planEntryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  planEntryLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#3C3C43",
  },
  planEntryBadge: {
    backgroundColor: "rgba(0,0,0,0.04)",
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  planEntryBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#8E8E93",
    fontVariant: ["tabular-nums"],
  },

  // Panorama goal card (next-action)
  nextActionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    opacity: 0.8,
  },
  nextActionDot: { width: 4, height: 4, borderRadius: 2, marginRight: 6 },
  nextActionText: { fontSize: 11, color: "#8E8E93", flex: 1 },
  progressRingWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  progressRingLabel: {
    position: "absolute",
    fontSize: 10,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  stageIconMr3: { marginRight: 3 },

  // Linked Thoughts section inline
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 0,
    marginBottom: 8,
  },
  sectionLabel: { fontSize: 13, fontWeight: "600", color: "#1C1C1E", letterSpacing: 0.3 },
  ltIconMr5: { marginRight: 5 },
  ltGroupPadY: { paddingVertical: 8 },
  ltGroupHeaderRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  ltGroupLabel: { fontSize: 11, color: "#8E8E93", fontWeight: "500", marginLeft: 4 },
  ltBodyFlex: { flex: 1, marginLeft: 10 },
  ltSettingsBtn: { marginLeft: "auto", paddingLeft: 8, paddingRight: 0 },
  ltPickerScroll: { maxHeight: 360 },
  ltPickerEmpty: {
    textAlign: "center",
    color: "#8E8E93",
    paddingVertical: 30,
    fontSize: 15,
  },
  ltPickerBodyWrap: { flex: 1, marginLeft: 10 },

});

export default styles;
export { durationStyles, panoramaEntryStyles, thoughtInlineStyles, tidalStyles };
