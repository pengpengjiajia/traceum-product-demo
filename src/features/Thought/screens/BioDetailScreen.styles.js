/**
 * BioDetailScreen.styles.js — 想法详情页样式表
 * 从 BioDetailScreen.js 提取
 */
import { StyleSheet, Dimensions, Platform } from 'react-native';

const { width } = Dimensions.get('window');

export const COLORS = {
  background: '#F7F5F2',
  paper: '#FFF',
  primaryText: '#4A4A4A',
  secondaryText: '#8D9EA5',
  accent: '#9AADBC',
  highlight: '#D9C8B0',
};

// ==================== Markdown 渲染样式 ====================
// 这些样式控制 Markdown 预览模式下各元素的外观
const markdownStyles = StyleSheet.create({
  body: {
    fontSize: 16,
    lineHeight: 26,
    color: "#4A4A4A",
  },
  heading1: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1C1C1E",
    marginTop: 16,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5EA",
    paddingBottom: 8,
  },
  heading2: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1C1C1E",
    marginTop: 14,
    marginBottom: 6,
  },
  heading3: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginTop: 12,
    marginBottom: 4,
  },
  strong: {
    fontWeight: "700",
    color: "#1C1C1E",
  },
  em: {
    fontStyle: "italic",
    color: "#555",
  },
  s: {
    textDecorationLine: "line-through",
    color: "#999",
  },
  blockquote: {
    backgroundColor: "#F7F5F2",
    borderLeftWidth: 4,
    borderLeftColor: "#D9C8B0",
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginVertical: 8,
    borderRadius: 4,
  },
  code_inline: {
    backgroundColor: "#F0F0F5",
    color: "#D63384",
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  code_block: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 13,
    lineHeight: 20,
    marginVertical: 8,
  },
  fence: {
    backgroundColor: "#F5F5F5",
    padding: 12,
    borderRadius: 8,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 13,
    lineHeight: 20,
    marginVertical: 8,
  },
  list_item: {
    flexDirection: "row",
    marginVertical: 3,
    alignItems: "flex-start",
  },
  bullet_list: {
    marginVertical: 4,
  },
  bullet_list_icon: {
    fontSize: 16,
    lineHeight: 26,
    marginRight: 8,
    color: "#4A4A4A",
  },
  ordered_list: {
    marginVertical: 4,
  },
  ordered_list_icon: {
    fontSize: 16,
    lineHeight: 26,
    marginRight: 8,
    color: "#4A4A4A",
  },
  hr: {
    backgroundColor: "#E5E5EA",
    height: 1,
    marginVertical: 16,
  },
  link: {
    color: "#007AFF",
    textDecorationLine: "underline",
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF",
  },
  editorContainer: {
    marginTop: 10,
    minHeight: 200, // Ensure there is always tap space
    paddingBottom: 40,
  },
  editorInput: {
    fontSize: 16,
    lineHeight: 26,
    color: "#4A4A4A",
    minHeight: 120, // To give a comfortable initial area
  },
  addBlockArea: {
    minHeight: 80,
    justifyContent: "flex-start",
    paddingTop: 12,
  },
  addBlockText: {
    fontSize: 16,
    color: "#C7C7CC",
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
    fontSize: 16,
    color: COLORS.primaryText,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.primaryText,
  },
  headerPublish: {
    fontSize: 16,
    fontWeight: "bold",
    color: COLORS.highlight,
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  titleInput: {
    fontSize: 24,
    fontFamily: "NotoSerifSC_700Bold",
    color: COLORS.primaryText,
    paddingVertical: 10,
    marginBottom: 5,
  },
  readOnlyTitle: {
    color: COLORS.secondaryText,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  contentInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: COLORS.primaryText,
    textAlignVertical: "top",
    minHeight: 150,
  },
  bottomContainer: {
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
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
    fontSize: 12,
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
    fontSize: 14,
    color: "#999",
  },
  // 键盘工具栏
  keyboardToolbar: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#E8F4FD",
    borderTopWidth: 1,
    borderTopColor: "#D0E8F7",
  },
  keyboardToolbarBtn: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  keyboardToolbarText: {
    fontSize: 15,
    color: "#007AFF",
    fontWeight: "600",
    marginLeft: 8,
  },
  // 其他样式
  imagePreview: {
    maxHeight: 120,
    marginBottom: 10,
  },
  previewImageWrapper: {
    width: 100,
    height: 100,
    marginRight: 10,
    borderRadius: 8,
    overflow: "hidden",
    position: "relative",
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
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "bold",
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
    borderRadius: 16,
  },
  dateText: {
    fontSize: 14,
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
    fontSize: 14,
    fontWeight: "600",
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
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  backlinkDate: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
  },
  // 迭代历史样式
  iterationContainer: {
    marginTop: 24,
    marginBottom: 20,
  },
  iterationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  iterationHeaderText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8D9EA5",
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
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FF9500",
    marginTop: 4,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#F0E6D6",
    marginTop: 4,
  },
  iterationContent: {
    flex: 1,
    backgroundColor: "#FAFAF8",
    borderRadius: 12,
    padding: 14,
    marginLeft: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F0EDE8",
  },
  iterationMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  iterationDate: {
    fontSize: 12,
    color: "#8D9EA5",
    fontWeight: "500",
  },
  iterationVersion: {
    fontSize: 11,
    color: "#FF9500",
    fontWeight: "700",
    backgroundColor: "#FFF5E6",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  iterationTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#4A4A4A",
    marginBottom: 4,
  },
  iterationText: {
    fontSize: 14,
    lineHeight: 20,
    color: "#6B6B6B",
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
    borderRadius: 16,
  },
  iterationDetailBadgeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FF9500",
  },
  iterationDetailScroll: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  iterationDetailTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#333",
    marginBottom: 16,
    lineHeight: 32,
  },
  iterationDetailText: {
    fontSize: 16,
    lineHeight: 26,
    color: "#4A4A4A",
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
    borderRadius: 10,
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
    fontWeight: "700",
    color: COLORS.primaryText,
  },
  emptyGraphContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 100,
  },
  emptyGraphText: {
    fontSize: 16,
    color: "#999",
    marginTop: 16,
  },
  emptyGraphHint: {
    fontSize: 13,
    color: "#BBB",
    marginTop: 8,
  },
});

export default styles;
export { markdownStyles };
