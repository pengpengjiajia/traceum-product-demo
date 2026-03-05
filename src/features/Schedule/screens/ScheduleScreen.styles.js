import { StyleSheet, Dimensions } from 'react-native';

export const DEFAULT_COLORS = {
  background: "#F7F5F2",
  card: "#FFFFFF",
  primaryText: "#4A4A4A",
  secondaryText: "#7B8A92",
  accent: "#9AADBC",
  accentBg: "#E1F0FF",
  line: "#E5E5EA",
  inputBg: "#F2F2F7",
  delete: "#FF3B30",
  edit: "#FF9500",
  success: "#34C759",
};

export const SHADOW = {
  elevation: 3,
  shadowColor: "#000",
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.08,
  shadowRadius: 6,
};

const { width, height } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DEFAULT_COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 0,
    backgroundColor: DEFAULT_COLORS.background,
    zIndex: 10,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
    marginBottom: 5,
  },
  tabContainer: {
    flexDirection: "row",
    marginHorizontal: 20, // Added to match HomeScreen
    backgroundColor: DEFAULT_COLORS.inputBg, // Adapted to DEFAULT_COLORS
    borderRadius: 12,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    justifyContent: "center", // Added
    paddingVertical: 6, // 8 -> 6
    alignItems: "center",
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: DEFAULT_COLORS.card,
    ...SHADOW,
    shadowOpacity: 0.1,
  },
  tabText: {
    fontSize: 14,
    color: DEFAULT_COLORS.secondaryText,
  },
  tabTextActive: {
    color: DEFAULT_COLORS.primaryText,
  },
  headerTitle: {
    fontSize: 28,
    color: DEFAULT_COLORS.primaryText,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: DEFAULT_COLORS.secondaryText,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 150,
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 100,
    opacity: 0.6,
  },
  emptyText: {
    marginTop: 10,
    fontSize: 16,
    color: DEFAULT_COLORS.secondaryText,
  },

  // Timeline Structure
  timelineItem: {
    flexDirection: "row",
    marginBottom: 25,
  },
  timelineLeft: {
    width: 50,
    alignItems: "center",
    marginRight: 10, // Reduced from 15
  },
  dateBubble: {
    width: 46,
    height: 54,
    borderRadius: 12,
    backgroundColor: DEFAULT_COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: DEFAULT_COLORS.line,
    marginBottom: 8,
  },
  dateDay: {
    fontSize: 20,
    color: DEFAULT_COLORS.primaryText,
  },
  dateMonth: {
    fontSize: 11,
    color: DEFAULT_COLORS.secondaryText,
    marginTop: -2,
  },
  line: {
    width: 2,
    flex: 1,
    backgroundColor: DEFAULT_COLORS.line,
    borderRadius: 1,
  },

  // Card
  cardContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: DEFAULT_COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10, // Spacing between cards
    ...SHADOW,
    shadowOpacity: 0.05, // Softer shadow for cards
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  moreBtn: {
    padding: 4,
    marginRight: -4, // Touch alignment
  },
  diaryText: {
    fontSize: 15,
    color: DEFAULT_COLORS.primaryText,
    lineHeight: 22,
  },
  mentionLink: {
    color: DEFAULT_COLORS.accent,
    fontSize: 16,
    lineHeight: 24,
  },
  timestamp: {
    fontSize: 11,
    color: "#C7C7CC", // Very light grey for non-intrusive timestamp
    marginTop: 8,
    alignSelf: "flex-end",
  },

  // Diary Images
  diaryImagesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  diaryImage: {
    width: 70,
    height: 70,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: "#F2F2F7",
  },

  // Mention Thumbnails
  mentionImages: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F9F9F9",
  },
  mentionThumbContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 8,
    marginBottom: 5,
    backgroundColor: "#F5F7FA", // Matches background
    borderRadius: 20,
    paddingRight: 10,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: "#EFEFEF",
  },
  miniThumb: {
    width: 24, // Smaller thumbnails
    height: 24,
    borderRadius: 12,
    marginBottom: 2,
    borderWidth: 1,
    borderColor: "#FFF",
  },
  miniThumbText: {
    fontSize: 10, // Tiny label
    color: DEFAULT_COLORS.secondaryText,
    marginLeft: 6,
    maxWidth: 60,
  },

  // Input Area
  inputWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(255,255,255,0.95)", // Glassy-ish
    borderTopWidth: 1,
    borderTopColor: "#E5E5EA",
    paddingBottom: 0,
  },
  imagePreviewContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  previewImageWrapper: {
    marginRight: 12,
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
  },
  removeImageBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: DEFAULT_COLORS.delete,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFF",
  },

  inputContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "flex-end", // Align bottom for multiline growth
    marginBottom: 10, // Safe buffer
  },
  imageBtn: {
    padding: 8,
    marginBottom: 2, // Align with input text
  },
  cancelEditBtn: {
    padding: 8,
    marginBottom: 2,
  },
  input: {
    flex: 1,
    backgroundColor: DEFAULT_COLORS.inputBg,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 16,
    maxHeight: 120,
    marginHorizontal: 8,
    color: DEFAULT_COLORS.primaryText,
  },
  inputEditing: {
    backgroundColor: "#FFF8E1", // Subtle yellow tint for edit mode
    borderWidth: 1,
    borderColor: DEFAULT_COLORS.edit,
  },
  sendBtn: {
    backgroundColor: DEFAULT_COLORS.accent,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    backgroundColor: "#D1D1D6",
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)", // Darker dim for premium feel
    backgroundColor: "rgba(0,0,0,0.4)", // Darker dim for premium feel
    justifyContent: "flex-end",
  },

  // Thought Card Styles
  thoughtCard: {
    backgroundColor: DEFAULT_COLORS.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    ...SHADOW,
  },
  thoughtHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  thoughtTitle: {
    fontSize: 15,
    color: DEFAULT_COLORS.primaryText,
    marginBottom: 4,
    flex: 1,
  },
  thoughtDate: {
    fontSize: 12,
    color: DEFAULT_COLORS.secondaryText,
  },
  thoughtPreview: {
    fontSize: 14,
    color: DEFAULT_COLORS.primaryText,
    lineHeight: 20,
    marginBottom: 12,
  },
  thoughtPreviewPlaceholder: {
    fontSize: 14,
    color: DEFAULT_COLORS.secondaryText,
    fontStyle: "italic",
    marginBottom: 12,
  },
  thoughtFooter: {
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
  },

  // --- Diary Add Modal Styles ---
  modalInputContainer: {
    height: "90%", // High sheet
    backgroundColor: DEFAULT_COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 0, // No extra padding at bottom
    overflow: "hidden", // Clip corners
    ...SHADOW,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between", // Spread Cancel/Send
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 10,
    backgroundColor: DEFAULT_COLORS.card, // Header bg
    zIndex: 10,
  },
  modalCancelText: {
    fontSize: 16,
    color: DEFAULT_COLORS.secondaryText,
  },
  modalTitle: {
    fontSize: 17,
    color: DEFAULT_COLORS.primaryText,
  },
  modalSendText: {
    fontSize: 16,
    color: DEFAULT_COLORS.accent, // Active color
  },
  modalInput: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 80, // Add padding to avoid content being hidden by absolute toolbar
    fontSize: 17,
    color: DEFAULT_COLORS.primaryText,
    textAlignVertical: "top",
    lineHeight: 26,
  },
  modalImagePreview: {
    maxHeight: 100,
    paddingHorizontal: 16,
    marginBottom: 60, // Lift above toolbar
  },
  modalToolBtn: {
    padding: 8,
    marginRight: 10,
  },

  // Keep existing modal styles just in case for Mention modal
  modalContainer: {
    width: "100%",
    height: "80%", // Taller modal
    backgroundColor: "#FFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  modalHeader: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontSize: 17,
    color: DEFAULT_COLORS.primaryText,
  },
  modalCloseText: {
    color: DEFAULT_COLORS.secondaryText,
    fontSize: 16,
  },
  modalConfirmText: {
    color: DEFAULT_COLORS.accent,
    fontSize: 16,
  },
  modalContent: {
    flex: 1,
    backgroundColor: DEFAULT_COLORS.background,
  },

  // Plan Styles
  planSection: {
    backgroundColor: "#FFF",
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 16,
    ...SHADOW,
  },
  planSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    borderBottomWidth: 0, // Remove divider for cleaner look
    paddingBottom: 0, // Reduce padding
  },
  planSectionTitle: {
    flex: 1,
    fontSize: 16,
    color: "#333",
    marginLeft: 8,
  },
  planItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F9F9F9",
  },
  planStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  planItemTitle: {
    fontSize: 15,
    color: "#333",
    flex: 1,
  },
  emptyTextSmall: {
    color: "#999",
    fontSize: 13,
    fontStyle: "italic",
    textAlign: "center",
    marginTop: 8,
  },

  // Tree/List Items
  categoryHeader: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10, // Separation for root categories
  },
  categoryTitle: {
    fontSize: 15,
    color: DEFAULT_COLORS.primaryText,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F9F9F9",
    backgroundColor: "#FFF",
  },
  itemRowSelected: {
    backgroundColor: DEFAULT_COLORS.accentBg,
  },
  itemCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#C7C7CC",
    marginRight: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  itemCheckSelected: {
    backgroundColor: DEFAULT_COLORS.accent,
    borderColor: DEFAULT_COLORS.accent,
    borderWidth: 0,
  },
  itemThumb: {
    width: 36,
    height: 36,
    borderRadius: 6,
    marginRight: 12,
    backgroundColor: "#F2F2F7",
  },
  subCategoryTitle: {
    fontSize: 15,
    color: DEFAULT_COLORS.primaryText,
  },

  // Image Viewer Modal Styles
  imageViewOverlay: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },
  imageViewCloseBtn: {
    position: "absolute",
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  createfullScreenImage: {
    width: width,
    height: height,
  },
});

export default styles;
