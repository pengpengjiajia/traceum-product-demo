import { StyleSheet } from "react-native";
import { READING } from "@shared/theme";

export const DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT = 48;

const dayRecordStyles = StyleSheet.create({
  kav: {
    flex: 1,
    position: "relative",
  },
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
  cardWithAccessory: {
    marginBottom: DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT,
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
  mentionPanelHost: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: DAY_RECORD_MARKDOWN_ACCESSORY_HEIGHT,
    backgroundColor: "#FFFFFF",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.06)",
    overflow: "hidden",
    zIndex: 20,
    elevation: 20,
  },
  markdownAccessoryHost: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    zIndex: 18,
    elevation: 18,
  },
});

export default dayRecordStyles;
