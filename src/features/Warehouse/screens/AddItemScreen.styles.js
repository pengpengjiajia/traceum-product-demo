/**
 * AddItemScreen.styles.js — 实体详情页样式表
 *
 * 从 AddItemScreen.js 提取，减少主文件体积。
 */

import { StyleSheet } from "react-native";
import { GLASS, SHADOW } from "@shared/theme";

export const COLORS = {
  background: "#F4F5F9",
  inputBg: "#FFF",
  border: "#E5E5EA",
  primaryText: "#1C1C1E",
  secondaryText: "#8E8E93",
  accent: "#8E8E93",
  delete: "#D4A5A5",
  highlight: "#D9C8B0",
};

export const STATUS_OPTIONS_STANDARD = [
  { key: "正在使用", icon: "✨", label: "使用中" },
  { key: "冷落期", icon: "🍂", label: "落灰期" },
  { key: "告别", icon: "👋", label: "告别" },
];

export const ENTITY_DETAIL_SPACING = {
  cardTop: 32,
  cardBottom: 22,
  sectionX: 16,
  sectionGap: 24,
  sectionHeaderGap: 12,
  identityTop: 2,
  identityTitleLine: 38,
  identityTitleBottom: 8,
  identityToMedia: 18,
  mediaToNextSection: 30,
  detailExpandedGap: 14,
  templateRowY: 8,
  templateRowBottom: 16,
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  screenSafeArea: {
    flex: 1,
  },
  screenTopBoundary: {
    flex: 1,
  },
  screenScroll: {
    flex: 1,
  },
  screenScrollContent: {
    paddingBottom: 0,
  },
  inlineHeader: {
    height: 40,
    marginHorizontal: 16,
    marginBottom: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  mainCard: {
    borderRadius: 20,
    marginHorizontal: 16,
    marginBottom: 20,
  },
  mainCardContent: {
    paddingTop: ENTITY_DETAIL_SPACING.cardTop,
    paddingBottom: ENTITY_DETAIL_SPACING.cardBottom,
  },
  addStatusRow: {
    paddingHorizontal: ENTITY_DETAIL_SPACING.sectionX,
    marginBottom: ENTITY_DETAIL_SPACING.sectionGap,
  },
  addStatusAction: {
    paddingVertical: 10,
  },
  addStatusActionText: {
    fontSize: 15,
    fontWeight: "500",
  },
  container: { padding: 20 },
  deleteButton: { alignItems: "center", padding: 15 },
  deleteButtonText: { color: COLORS.delete, fontSize: 15 },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 10 },
  segmentBtnActive: {
    backgroundColor: "#FFF",
    ...SHADOW.light,
  },
  segmentText: { fontSize: 15, color: "#8E8E93", fontWeight: "600" },
  segmentTextActive: { color: "#000", fontWeight: "500" },
  sectionHeading: {
    fontSize: 15,
    color: "#3C3C43",
    fontWeight: "600",
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  statusButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 4,
    paddingVertical: 6, // 给阴影呼吸空间（S11）
    overflow: "visible",
  },
  statusButtonBase: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 20,
    borderCurve: "continuous",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: GLASS.borderColor,
  },
  statusHintText: {
    fontSize: 13,
    color: "#8E8E93",
    textAlign: "center",
    marginTop: 4,
    minHeight: 18,
    fontStyle: "italic",
  },
});

export default styles;
