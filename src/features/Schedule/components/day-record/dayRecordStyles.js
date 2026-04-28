import { StyleSheet } from "react-native";
import { PILL, READING } from "@shared/theme";

const dayRecordStyles = StyleSheet.create({
  kav: { flex: 1 },
  card: {
    flex: 1,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tabText: {
    fontSize: 15,
    fontWeight: "500",
    letterSpacing: -0.2,
  },
  tabDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    opacity: 0.4,
  },
  contextRow: {
    minHeight: 26,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  contextSpacer: {
    height: 1,
  },
  contextMeta: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "500",
    letterSpacing: 0,
  },
  contextHint: {
    fontSize: READING.meta.fontSize,
    lineHeight: READING.meta.lineHeight,
    fontWeight: READING.meta.fontWeight,
    letterSpacing: READING.meta.letterSpacing,
  },
  extractPill: {
    height: PILL.height,
    borderRadius: PILL.radius,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  extractPillText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    letterSpacing: 0,
  },
  editor: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: -0.2,
  },
  diaryPreview: {
    flex: 1,
    paddingTop: 2,
  },
  diaryPreviewText: {
    fontSize: READING.body.fontSize,
    lineHeight: READING.body.lineHeight,
    fontWeight: READING.body.fontWeight,
    color: READING.body.color,
    letterSpacing: READING.body.letterSpacing,
  },
  thoughtsScroll: {
    flex: 1,
  },
  quickInputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
    marginBottom: 12,
  },
  quickInput: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.2,
    minHeight: 36,
    maxHeight: 100,
  },
  addBtn: {
    marginLeft: 8,
    marginBottom: 2,
  },
  emptyHint: {
    fontSize: 13,
    textAlign: "center",
    marginTop: 24,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  thoughtItem: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  thoughtTitle: {
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: -0.2,
  },
  thoughtSnippet: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
});

export default dayRecordStyles;
