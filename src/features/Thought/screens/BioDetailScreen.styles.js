import { StyleSheet, Dimensions } from "react-native";
import { COLOR, READING } from "@shared/theme";
import markdownStyles from "./BioDetailScreen.markdownStyles";

const { width } = Dimensions.get("window");
const PREVIEW_IMAGE_WIDTH = 335;
const PREVIEW_IMAGE_HEIGHT = 220;
const DETAIL_TOP_BAR_SIZE = 40;
export const BIO_DETAIL_TOP_BAR_ICON_SIZE = 22;
const DETAIL_TOP_BAR_GAP = 18;
const DETAIL_TOP_BAR_CLEARANCE = DETAIL_TOP_BAR_SIZE + DETAIL_TOP_BAR_GAP;
const DETAIL_BOTTOM_CONTENT_END_PADDING = 28;
const DETAIL_KEYBOARD_ACCESSORY_CLEARANCE = 56;
const DETAIL_MENTION_ACTION_CLEARANCE = 76;
const DETAIL_MENTION_SUGGESTIONS_CLEARANCE = 180;
const DETAIL_MENTION_PANEL_GAP = 12;
export const BIO_DETAIL_DOCUMENT_TOP_CLEARANCE = DETAIL_TOP_BAR_CLEARANCE;
export const BIO_DETAIL_DOCUMENT_BOTTOM_CLEARANCE = DETAIL_BOTTOM_CONTENT_END_PADDING;
export const BIO_DETAIL_KEYBOARD_ACCESSORY_CLEARANCE = DETAIL_KEYBOARD_ACCESSORY_CLEARANCE;
export const BIO_DETAIL_MENTION_ACTION_CLEARANCE = DETAIL_MENTION_ACTION_CLEARANCE;
export const BIO_DETAIL_MENTION_SUGGESTIONS_CLEARANCE = DETAIL_MENTION_SUGGESTIONS_CLEARANCE;
export const BIO_DETAIL_MENTION_PANEL_GAP = DETAIL_MENTION_PANEL_GAP;

export const COLORS = {
  background: "#F8F8F6",
  paper: "#FFF",
  primaryText: COLOR.textPrimary,
  secondaryText: COLOR.textSecondary,
  accent: COLOR.textSecondary,
  highlight: "#D6C8B4",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF",
  },
  editorContainer: {
    marginTop: 12,
    minHeight: 40,
    paddingBottom: 8,
    width: "100%",
  },
  editorInput: {
    fontSize: READING.body.fontSize,
    fontWeight: READING.body.fontWeight,
    lineHeight: READING.body.lineHeight,
    color: READING.body.color,
    minHeight: 60,
    width: "100%",
    paddingVertical: 0,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    paddingRight: 0,
    includeFontPadding: false,
  },
  editorPreviewBlock: {
    minHeight: 28,
  },
  editorReadBlock: {
    minHeight: 60,
  },
  editorActiveBlock: {
    minHeight: 40,
  },
  editorDocument: {
    width: "100%",
    minHeight: 180,
  },
  editorEmptyTapArea: {
    minHeight: 120,
  },
  editorImageBlock: {
    width: PREVIEW_IMAGE_WIDTH,
    height: PREVIEW_IMAGE_HEIGHT,
    borderRadius: 20,
    overflow: "hidden",
    marginVertical: 8,
    alignSelf: "center",
    backgroundColor: "#F4F5F9",
  },
  editorImage: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 15,
    backgroundColor: "#FFF",
  },
  headerCancel: {
    fontSize: 17,
    color: COLORS.primaryText,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: COLORS.primaryText,
  },
  headerPublish: {
    fontSize: 17,
    fontWeight: "600",
    color: COLORS.highlight,
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 0,
  },
  titleInput: {
    fontSize: READING.title.fontSize,
    lineHeight: READING.title.lineHeight,
    fontWeight: READING.title.fontWeight,
    color: READING.title.color,
    letterSpacing: READING.title.letterSpacing,
    paddingVertical: 6,
    marginBottom: 10,
  },
  readOnlyTitle: {
    color: COLORS.secondaryText,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  contentInput: {
    flex: 1,
    fontSize: 17,
    fontWeight: "500",
    lineHeight: 26,
    color: COLORS.primaryText,
    textAlignVertical: "top",
    minHeight: 150,
  },
  bottomContainer: {
    backgroundColor: "#FFF",
    flexShrink: 0,
    overflow: "visible",
    zIndex: 9,
    elevation: 9,
  },
  mentionAssistOverlay: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 10,
    elevation: 10,
  },
  mentionAssistHost: {
    backgroundColor: "#FFF",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    zIndex: 12,
    elevation: 12,
  },
  mentionAccessoryGap: {
    height: DETAIL_MENTION_PANEL_GAP,
    backgroundColor: "#FFF",
  },
  markdownAccessoryHost: {
    backgroundColor: "#FFF",
    zIndex: 1,
    elevation: 1,
    overflow: "hidden",
  },
  // 建议列表样式
  suggestionsContainer: {
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#F9F9FB",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 6,
  },
  suggestionItem: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#F0F0F0",
  },
  suggestionText: {
    fontSize: 15,
    color: "#333",
  },
  emptyHint: {
    padding: 16,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 15,
    color: "#999",
  },
  // @提及动作栏
  mentionActionBar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 52,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "#F7F7F5",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(60,60,67,0.10)",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(60,60,67,0.08)",
  },
  mentionActionRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  toolbarDivider: {
    width: 0.5,
    height: 20,
    backgroundColor: "rgba(60,60,67,0.2)",
    marginHorizontal: 4,
  },
  mentionActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    gap: 6,
    paddingVertical: 8,
  },
  mentionActionText: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 13,
    color: "#3C3C43",
    fontWeight: "500",
  },
  // 其他样式
  imagePreview: {
    maxHeight: 120,
    marginTop: 2,
    marginBottom: 10,
  },
  imagePreviewContent: {
    paddingVertical: 4,
    paddingRight: 12,
  },
  previewImageWrapper: {
    width: 100,
    height: 100,
    marginRight: 10,
    borderRadius: 20,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#F4F5F9",
  },
  previewImagePress: {
    width: "100%",
    height: "100%",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  removeImageBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.5)",
    width: 20,
    height: 20,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtnText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "600",
    marginTop: -2,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#FFF",
  },
  toolBtn: {
    padding: 8,
    marginRight: 10,
  },
  dateToolBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F7F9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  dateText: {
    fontSize: 15,
    color: COLORS.primaryText,
    fontWeight: "500",
    marginLeft: 4,
  },
  backlinksContainer: {
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#EEE",
    marginBottom: 20,
  },
  backlinksHeader: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.secondaryText,
    marginBottom: 10,
  },
  backlinkItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    backgroundColor: "#F9F9F9",
    marginBottom: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  backlinkTitle: {
    fontSize: 15,
    color: "#1C1C1E",
    fontWeight: "500",
  },
  backlinkDate: {
    fontSize: 11,
    color: "#8E8E93",
    marginTop: 2,
  },
  // 迭代历史样式
  iterationContainer: {
    marginTop: 32,
    marginBottom: 24,
  },
  iterationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  iterationHeaderText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#8E8E93",
    marginLeft: 6,
  },
  iterationCard: {
    flexDirection: "row",
    marginBottom: 0,
  },
  timelineTrack: {
    width: 24,
    alignItems: "center",
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1C1C1E",
    marginTop: 6,
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: "#E8E5DE",
    marginTop: 6,
  },
  iterationContent: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 15,
    marginLeft: 10,
    marginBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(60,60,67,0.12)",
  },
  iterationMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  iterationDate: {
    fontSize: 13,
    color: "#8E9AA6",
    fontWeight: "500",
  },
  iterationVersion: {
    fontSize: 11,
    color: "#1C1C1E",
    fontWeight: "600",
    backgroundColor: "#FFF5E6",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  iterationTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    color: "#1C1C1E",
    marginBottom: 6,
  },
  iterationText: {
    fontSize: 15,
    lineHeight: 24,
    color: "#565C66",
  },
  iterationImages: {
    marginTop: 8,
  },
  iterationThumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 6,
  },
  // 迭代详情 Modal 样式
  iterationDetailContainer: {
    flex: 1,
    backgroundColor: "#FFF",
  },
  iterationDetailHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  iterationDetailBadge: {
    backgroundColor: "#FFF5E6",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  iterationDetailBadgeText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1C1C1E",
  },
  iterationDetailScroll: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  iterationDetailTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1C1C1E",
    marginBottom: 16,
    lineHeight: 30,
  },
  iterationDetailText: {
    fontSize: 15,
    fontWeight: "500",
    lineHeight: 26,
    color: "#1C1C1E",
  },
  iterationDetailEmpty: {
    fontSize: 15,
    color: "#BBB",
    fontStyle: "italic",
    marginTop: 10,
  },
  iterationDetailImages: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 20,
    gap: 8,
  },
  iterationDetailImageWrap: {
    borderRadius: 20,
    overflow: "hidden",
  },
  iterationDetailImage: {
    width: (width - 56) / 3,
    height: (width - 56) / 3,
  },
  // 全屏图片预览样式
  imageModalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  imageModalCloseArea: {
    flex: 1,
    width: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  fullScreenImage: {
    width: width,
    height: "80%",
  },
  imageModalCloseBtn: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
  },
  imageModalDeleteBtn: {
    position: "absolute",
    top: 50,
    left: 20,
    zIndex: 10,
  },
  // 迷你图谱样式
  miniGraphContainer: {
    flex: 1,
    backgroundColor: "#F7F5F2",
  },
  miniGraphHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
  },
  miniGraphTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: COLORS.primaryText,
  },
  emptyGraphContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 100,
  },
  emptyGraphText: {
    fontSize: 17,
    color: "#999",
    marginTop: 16,
  },
  emptyGraphHint: {
    fontSize: 13,
    color: "#BBB",
    marginTop: 8,
  },

  // ── Extracted inline styles ──

  // Layout
  flex1: { flex: 1 },
  scrollPadTop: {
    flexGrow: 1,
  },
  heightSpacer40: { height: 40 },
  minHeight120: { minHeight: 120 },
  suggestionsScroll: { maxHeight: 180 },
  detailTopBar: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 100,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailTopBarBackIcon: {
    marginLeft: -2,
  },

  // Color label
  colorLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingVertical: 6,
  },
  colorLabelPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  colorLabelDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  colorLabelText: { fontSize: 13, fontWeight: "500" },
  colorLabelChevron: { marginLeft: 4 },
  colorToolDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#FFF",
  },

  // Backlink icon
  backlinkIcon: { marginRight: 8 },

  // Planted plans
  plantedContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 12,
    backgroundColor: "#F0FFF4",
    borderRadius: 10,
  },
  plantedHeader: { fontSize: 15, fontWeight: "600", color: "#2E7D32", marginBottom: 8 },
  plantedItem: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
  plantedText: { fontSize: 13, color: "#1C1C1E" },

  // Bottom sheet modal (shared by color picker / plant menu)
  cpOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  cpSheet: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 34,
    paddingTop: 20,
    paddingHorizontal: 20,
  },

  // Plant menu modal
  pmTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#2E7D32",
    marginBottom: 16,
    textAlign: "center",
  },
  pmRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: "#EEE",
  },
  pmRowLast: { flexDirection: "row", alignItems: "center", paddingVertical: 14 },
  pmLabel: { fontSize: 17, color: "#1C1C1E", marginLeft: 12 },
  pmHint: { fontSize: 13, color: "#999", marginLeft: "auto" },
  pmCancelBtn: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#F4F5F9",
    borderRadius: 10,
  },
  pmCancelText: { fontSize: 17, color: "#999" },
});

export default styles;
export { markdownStyles };
