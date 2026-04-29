import { StyleSheet } from "react-native";
import { READING } from "@shared/theme";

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
});

export default dayRecordStyles;
