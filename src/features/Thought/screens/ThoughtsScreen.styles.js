/**
 * ThoughtsScreen.styles.js — 想法页面样式表
 * 从 ThoughtsScreen.js 提取的所有行内样式
 */
import { StyleSheet } from "react-native";
import { HOME_TEXT } from "@shared/theme";
import HOME_LAYOUT from "@shared/theme/homeLayout";

const styles = StyleSheet.create({
  // ── 根容器 ──
  root: {
    flex: 1,
    backgroundColor: "transparent",
  },
  contentWrap: {
    flex: 1,
    backgroundColor: "transparent",
  },
  scrollContent: {
    paddingBottom: HOME_LAYOUT.content.bottomPadding,
  },
  masonryList: {
    flex: 1,
    backgroundColor: "transparent",
  },

  // ── Header ──
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 0,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
  },
  headerTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  headerTitleButton: {
    flexShrink: 1,
  },
  backBtn: {
    marginRight: 6,
    marginLeft: -4,
    padding: 4,
  },
  headerTitleRoot: {
    fontSize: HOME_TEXT.pageTitle.fontSize,
    lineHeight: HOME_TEXT.pageTitle.lineHeight,
    fontWeight: HOME_TEXT.pageTitle.fontWeight,
    color: HOME_TEXT.pageTitle.color,
    letterSpacing: HOME_TEXT.pageTitle.letterSpacing,
    flexShrink: 1,
  },
  headerTitlePile: {
    fontSize: HOME_TEXT.pageTitle.fontSize,
    lineHeight: HOME_TEXT.pageTitle.lineHeight,
    fontWeight: HOME_TEXT.pageTitle.fontWeight,
    color: HOME_TEXT.pageTitle.color,
    letterSpacing: HOME_TEXT.pageTitle.letterSpacing,
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
  },
  cancelSelectBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    marginRight: 8,
    backgroundColor: "rgba(0,0,0,0.05)",
    borderRadius: 20,
  },
  cancelSelectText: {
    fontSize: 13,
  },
  batchMenuWrap: {
    position: "relative",
    zIndex: 999,
  },
  iconBtnRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtnRowSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  // ── 返回书架 ──
  categoryBackRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    gap: 2,
  },
  categoryBackText: {
    fontSize: HOME_TEXT.caption.fontSize,
    lineHeight: HOME_TEXT.caption.lineHeight,
    fontWeight: HOME_TEXT.caption.fontWeight,
    color: HOME_TEXT.caption.color,
    letterSpacing: HOME_TEXT.caption.letterSpacing,
  },

  // ── 想法堆关联规划标签 ──
  pileLinkedPlansRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    paddingBottom: 4,
    gap: 6,
  },
  planTag: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderRadius: 20,
  },
  planTagText: {
    fontSize: HOME_TEXT.micro.fontSize,
    lineHeight: HOME_TEXT.micro.lineHeight,
    fontWeight: HOME_TEXT.micro.fontWeight,
    color: HOME_TEXT.micro.color,
  },

  // ── 虚拟化 Masonry 布局 ──
  masonryCellLeft: {
    paddingLeft: HOME_LAYOUT.thoughtMasonry.sidePadding,
    paddingRight: HOME_LAYOUT.thoughtMasonry.columnGap / 2,
  },
  masonryCellRight: {
    paddingLeft: HOME_LAYOUT.thoughtMasonry.columnGap / 2,
    paddingRight: HOME_LAYOUT.thoughtMasonry.sidePadding,
  },

  // ── 浮动添加按钮 (FAB) — 仅定位，样式由 GlassIconButton 内部管理 ──
  fabShadow: {
    position: "absolute",
    bottom: HOME_LAYOUT.fab.bottom,
    right: HOME_LAYOUT.fab.right,
  },
});

export default styles;
