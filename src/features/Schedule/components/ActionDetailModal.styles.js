/**
 * ActionDetailModal.styles.js — 行动详情样式表
 *
 * 从 ActionDetailModal.js 提取。
 */

import { StyleSheet } from "react-native";
import { SHADOW } from "@shared/theme";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";

export const getStyles = (ac) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: ac.pageBg, position: "relative" },
    headerOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 24,
      paddingVertical: 16,
    },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    content: {
      flex: 1,
      position: "relative",
    },

    card: {
      backgroundColor: ac.cardBg,
      borderRadius: 20,
      marginBottom: 0,
      shadowColor: ac.shadow,
      shadowOffset: SHADOW.light.shadowOffset,
      shadowOpacity: SHADOW.light.shadowOpacity,
      shadowRadius: SHADOW.light.shadowRadius,
      elevation: 2,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ac.cardBorder,
    },
    cardScrollContent: {
      paddingHorizontal: SCHEDULE_DETAIL_CARD_SPACING.contentX,
      paddingTop: SCHEDULE_DETAIL_CARD_SPACING.contentTop,
      paddingBottom: SCHEDULE_DETAIL_CARD_SPACING.contentBottom,
    },

    sectionLabel: {
      fontSize: 13,
      color: ac.text3,
      fontWeight: "600",
    },
    actionPlainTextBox: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.noteMinHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 0,
      paddingHorizontal: 2,
    },
    actionPlainText: {
      fontSize: 13,
      lineHeight: 20,
      fontWeight: "400",
      flex: 1,
    },
    actionPlainTextChevron: { marginLeft: 8 },

    statLabel: { fontSize: 13, color: ac.text3 },

    actionBtn: {
      marginHorizontal: 20,
      borderRadius: 20,
      paddingVertical: 16,
      alignItems: "center",
      marginTop: 10,
    },
    actionBtnText: { fontSize: 17, fontWeight: "600" },

    freqTypeSegment: {
      flexDirection: "row",
      backgroundColor: ac.divider,
      borderRadius: 20,
      padding: 3,
      marginBottom: 16,
    },
    freqTypeBtn: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: 20 },
    freqTypeBtnActive: {
      backgroundColor: ac.cardBg,
      shadowColor: ac.shadow,
      shadowOpacity: 0.06,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 0 },
    },
    freqTypeText: { fontSize: 13, color: ac.text2, fontWeight: "500" },
    freqTypeTextActive: { color: ac.text1, fontWeight: "600" },

    weekContainer: { marginVertical: 8 },
    subLabel: { fontSize: 13, color: ac.text2, marginBottom: 8 },
    weekRow: { flexDirection: "row", justifyContent: "space-between" },
    weekBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: ac.divider,
      justifyContent: "center",
      alignItems: "center",
    },
    weekBtnActive: {
      backgroundColor: "#007AFF",
      shadowColor: "#007AFF",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 3,
    },
    weekBtnText: { fontSize: 15, color: ac.text2 },
    weekBtnTextActive: { color: "#FFF", fontWeight: "600" },
    intervalRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8,
    },
    intervalInput: {
      backgroundColor: ac.divider,
      borderRadius: 20,
      color: ac.text1,
      paddingHorizontal: 12,
      paddingVertical: 8,
      width: 60,
      textAlign: "center",
      marginHorizontal: 10,
      fontSize: 17,
    },

    pickerOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.15)",
      justifyContent: "flex-end",
    },
    pickerContainer: {
      backgroundColor: ac.cardBg,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingBottom: 40,
    },
    pickerHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 0.5,
      borderBottomColor: ac.cardBorder,
    },
    pickerTitle: { fontSize: 17, fontWeight: "600", color: ac.text1 },
    pickerDone: { fontSize: 17, color: "#007AFF", fontWeight: "600" },
    wheelRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 20,
    },
    colon: { fontSize: 24, marginHorizontal: 10, fontWeight: "bold", color: ac.text1 },

    statBox: { alignItems: "center" },
    statBigValue: {
      fontSize: 20,
      fontWeight: "600",
      color: ac.text1,
    },
    statUnit: { fontSize: 13, fontWeight: "600", color: ac.text3, marginLeft: 2 },
    statDivider: { width: 1, height: 32, backgroundColor: ac.divider },

    cardHeaderTitle: { fontSize: 17, fontWeight: "600", color: ac.text1 },

    emptyLogText: {
      textAlign: "center",
      color: ac.text3,
      fontSize: 13,
      marginTop: 24,
      fontStyle: "italic",
      marginBottom: 12,
    },

    freqEditContainer: {
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      padding: 12,
      marginBottom: 12,
    },

    linkedItemRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      padding: 10,
      marginBottom: 10,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ac.cardBorder,
    },
    linkedItemIcon: {
      width: 44,
      height: 44,
      borderRadius: 20,
      backgroundColor: ac.divider,
      marginRight: 14,
      overflow: "hidden",
      justifyContent: "center",
      alignItems: "center",
    },
    linkedItemTitle: { fontSize: 15, fontWeight: "600", color: ac.text1 },
    linkedItemSubtitle: { fontSize: 13, color: ac.text3, marginTop: 2 },

    // Badge in header
    badgeBtn: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 20,
      borderWidth: 1,
    },
    badgeIcon: { marginRight: 4 },
    badgeText: { fontSize: 11, fontWeight: "600", letterSpacing: 1.2 },
    badgeChevron: { marginLeft: 4 },
    headerPlaceholder: { width: 32 },

    // Title
    titleText: {
      fontSize: 20,
      fontWeight: "600",
      color: ac.text1,
      textAlign: "center",
      letterSpacing: -0.3,
      lineHeight: 26,
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.titleBottom,
    },
    titleInput: {
      fontSize: 20,
      fontWeight: "600",
      color: ac.text1,
      textAlign: "center",
      letterSpacing: -0.3,
      lineHeight: 26,
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.titleBottom,
      padding: 0,
    },

    // Breadcrumb
    breadcrumbRow: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.contextBottom,
    },
    breadcrumbLabel: { fontSize: 13, marginLeft: 4 },
    breadcrumbChevron: { marginLeft: 2 },

    // Roots path (vision chain)
    rootsPathRow: {
      alignSelf: "center",
      marginBottom: 10,
      backgroundColor: "#F9F5FF",
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingVertical: 5,
    },
    rootsPathText: { fontSize: 11, color: "#9B8EC4", letterSpacing: 0.2 },

    // Stats row
    statsRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      paddingVertical: 12,
    },
    statBoxFlex: { flex: 1 },

    // Detail card sections
    sectionDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: ac.cardBorder,
      marginVertical: SCHEDULE_DETAIL_CARD_SPACING.dividerY,
    },
    detailBlock: {
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      paddingHorizontal: 14,
      paddingVertical: 2,
      marginBottom: 2,
    },
    detailRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    detailRowNoBorder: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 10,
    },
    detailIcon: { marginRight: 10 },
    detailLabel: { fontSize: 15, color: ac.text2, width: 65 },
    detailValue: {
      fontSize: 15,
      color: ac.text1,
      flex: 1,
      textAlign: "right",
      fontWeight: "500",
    },
    detailValueGreen: {
      fontSize: 15,
      color: "#3C3C43",
      flex: 1,
      textAlign: "right",
      fontWeight: "600",
    },
    detailChevron: { marginLeft: 6 },

    // Date sub-section
    dateSubSection: { paddingLeft: 28, paddingRight: 4, paddingBottom: 4 },
    dateSubRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
    dateSubLabel: { fontSize: 15, color: ac.text2, flex: 1 },
    dateSubValue: { fontSize: 15, color: "#007AFF", fontWeight: "500" },

    // Interval text
    intervalText: { fontSize: 15, color: ac.text2 },

    // Linked items section
    linkedSectionContainer: { marginTop: 10 },
    linkedSectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    linkedSectionTitleRow: { flexDirection: "row", alignItems: "center" },
    linkedItemBody: { flex: 1 },

    // Unit picker
    unitPickerRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      paddingLeft: 50,
      paddingBottom: 10,
      gap: 8,
    },
    unitBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: ac.divider,
    },
    unitBtnActive: {
      backgroundColor: "#007AFF",
      shadowColor: "#007AFF",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.4,
      shadowRadius: 8,
      elevation: 3,
    },
    unitBtnText: { fontSize: 13, color: ac.text2 },
    unitBtnTextActive: { color: "#FFF", fontWeight: "600" },
    unitBtnCustom: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: ac.cardBg,
      borderWidth: 1,
      borderColor: ac.cardBorder,
      borderStyle: "dashed",
    },
    unitBtnCustomText: { fontSize: 13, color: ac.text3 },

    // Apple sync row
    syncRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
    syncLabel: { fontSize: 15, color: "#007AFF", fontWeight: "500" },
    syncStatusRow: { flexDirection: "row", alignItems: "center" },
    syncDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: "#3C3C43",
      marginRight: 6,
      shadowColor: "#3C3C43",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 4,
      elevation: 2,
    },
    syncStatusText: { fontSize: 13, color: "#3C3C43" },

    // Time picker tabs
    timePickerTabs: {
      flexDirection: "row",
      justifyContent: "space-around",
      paddingBottom: 20,
    },
    timePickerTab: { padding: 10 },
    timePickerTabText: { color: "#007AFF", fontWeight: "600" },

    // Create button in header
    createHeaderBtn: { paddingHorizontal: 4, paddingVertical: 4 },
    createHeaderBtnText: { fontSize: 17, fontWeight: "600", color: "#007AFF" },
  });
