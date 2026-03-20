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
// 精致的阅读体验：温暖色调 + 层次分明的排版
const markdownStyles = StyleSheet.create({
  body: {
    fontSize: 16,
    lineHeight: 28,
    color: "#3C3C43",
    letterSpacing: 0.2,
  },
  // ── 标题 ──
  heading1: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1C1C1E",
    marginTop: 24,
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  heading2: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1C1C1E",
    marginTop: 20,
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  heading3: {
    fontSize: 18,
    fontWeight: "700",
    color: "#2C2C2E",
    marginTop: 16,
    marginBottom: 6,
    letterSpacing: -0.1,
  },
  // ── 行内样式 ──
  strong: {
    fontWeight: "700",
    color: "#1C1C1E",
  },
  em: {
    fontStyle: "italic",
    color: "#48484A",
  },
  s: {
    textDecorationLine: "line-through",
    color: "#AEAEB2",
  },
  // ── 引用 ──
  blockquote: {
    backgroundColor: "#FAF8F5",
    borderLeftWidth: 4,
    borderLeftColor: "#C8B89A",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginVertical: 12,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#EDE8E0",
  },
  // ── 代码 ──
  code_inline: {
    backgroundColor: "#F2EFF8",
    color: "#7C3AED",
    fontSize: 14,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#E4DFF2",
  },
  code_block: {
    backgroundColor: "#1E1E2E",
    padding: 16,
    borderRadius: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 13,
    lineHeight: 21,
    color: "#CDD6F4",
    marginVertical: 12,
  },
  fence: {
    backgroundColor: "#1E1E2E",
    padding: 16,
    borderRadius: 12,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 13,
    lineHeight: 21,
    color: "#CDD6F4",
    marginVertical: 12,
  },
  // ── 列表 ──
  list_item: {
    flexDirection: "row",
    marginVertical: 4,
    alignItems: "flex-start",
  },
  bullet_list: {
    marginVertical: 6,
  },
  bullet_list_icon: {
    fontSize: 16,
    lineHeight: 28,
    marginRight: 10,
    color: "#C8B89A",
    fontWeight: "700",
  },
  ordered_list: {
    marginVertical: 6,
  },
  ordered_list_icon: {
    fontSize: 15,
    lineHeight: 28,
    marginRight: 10,
    color: "#9AADBC",
    fontWeight: "600",
  },
  // ── 分割线 ──
  hr: {
    backgroundColor: "#E8E0D6",
    height: 1.5,
    marginVertical: 20,
    borderRadius: 1,
  },
  // ── 链接 ──
  link: {
    color: "#007AFF",
    textDecorationLine: "none",
    fontWeight: "500",
  },
  // ── 段落 ──
  paragraph: {
    marginVertical: 6,
  },
  // ── 内联图片 ──
  image: {
    width: width - 40,
    height: 220,
    borderRadius: 12,
    marginVertical: 8,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFF",
  },
  editorContainer: {
    marginTop: 10,
    minHeight: 40,
    paddingBottom: 8,
    width: '100%',
  },
  editorInput: {
    fontSize: 17,
    lineHeight: 24,
    color: "#4A4A4A",
    minHeight: 60,
    width: '100%',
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

  // ── Extracted inline styles ──

  // Layout
  flex1: { flex: 1 },
  scrollPadBottom: { paddingBottom: 10, flexGrow: 1 },
  scrollPadBottomBar: { paddingBottom: 64, flexGrow: 1 },
  heightSpacer40: { height: 40 },
  minHeight120: { minHeight: 120 },
  suggestionsScroll: { maxHeight: 180 },
  toolbarCreateRow: { flexDirection: 'row', flex: 1 },

  // ── 浮动毛玻璃胶囊条（Safari 风格） ──
  floatingBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 24,
    borderRadius: 24,
    overflow: 'hidden',
    // 阴影
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  floatingBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 11,
    gap: 4,
  },
  fbBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 13,
    paddingVertical: 7,
    gap: 5,
  },
  fbLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#8D9EA5',
  },
  fbDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  toolBarSpacer: { flex: 1 },
  deleteBtn: { padding: 8 },

  // Color label
  colorLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingVertical: 6 },
  colorLabelPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  colorLabelDot: { width: 10, height: 10, borderRadius: 5, marginRight: 6 },
  colorLabelText: { fontSize: 13, fontWeight: '500' },
  colorLabelChevron: { marginLeft: 4 },
  colorToolDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#FFF' },

  // Backlink icon
  backlinkIcon: { marginRight: 8 },

  // Planted plans
  plantedContainer: { marginHorizontal: 16, marginTop: 16, padding: 12, backgroundColor: '#F0FFF4', borderRadius: 10 },
  plantedHeader: { fontSize: 14, fontWeight: '600', color: '#2E7D32', marginBottom: 8 },
  plantedItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  plantedText: { fontSize: 13, color: '#4A4A4A' },

  // Color picker modal
  cpOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  cpSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: 34, paddingTop: 20, paddingHorizontal: 20 },
  cpTitle: { fontSize: 17, fontWeight: '700', color: '#1C1C1E', marginBottom: 16, textAlign: 'center' },
  cpSectionLabel: { fontSize: 13, color: '#999', marginBottom: 10 },
  cpTagGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  cpTag: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  cpTagInactive: { backgroundColor: '#F5F5F5' },
  cpTagDot: { width: 14, height: 14, borderRadius: 7, marginRight: 6 },
  cpTagText: { fontSize: 13, color: '#4A4A4A' },
  cpAddBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: '#E0E0E0', borderStyle: 'dashed' },
  cpAddText: { fontSize: 13, color: '#999', marginLeft: 2 },
  cpPaletteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  cpPaletteSwatch: { width: 32, height: 32, borderRadius: 16 },
  cpCustomRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  cpCustomDot: { width: 24, height: 24, borderRadius: 12, marginRight: 10 },
  cpCustomInput: { flex: 1, height: 40, borderRadius: 10, backgroundColor: '#F5F5F5', paddingHorizontal: 12, fontSize: 14, color: '#1C1C1E' },
  cpCustomSaveBtn: { marginLeft: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  cpCustomSaveText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  cpClearBtn: { paddingVertical: 12, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 10, marginBottom: 8 },
  cpClearText: { fontSize: 15, color: '#FF3B30' },
  cpCancelBtn: { paddingVertical: 12, alignItems: 'center' },
  cpCancelText: { fontSize: 15, color: '#999' },

  // Plant menu modal
  pmTitle: { fontSize: 17, fontWeight: '700', color: '#2E7D32', marginBottom: 16, textAlign: 'center' },
  pmRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#EEE' },
  pmRowLast: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  pmLabel: { fontSize: 16, color: '#4A4A4A', marginLeft: 12 },
  pmHint: { fontSize: 13, color: '#999', marginLeft: 'auto' },
  pmCancelBtn: { marginTop: 12, paddingVertical: 12, alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 10 },
  pmCancelText: { fontSize: 16, color: '#999' },
});

export default styles;
export { markdownStyles };
