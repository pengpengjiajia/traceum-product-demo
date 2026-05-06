/**
 * ActionDetailModal.styles.js — 行动详情样式表
 *
 * 从 ActionDetailModal.js 提取。
 */

import { StyleSheet } from "react-native";
import { SHADOW } from "@shared/theme";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";
import { SCHEDULE_DETAIL_TEXT } from "./scheduleDetailTypography";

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
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text3,
    },
    actionPlainTextBox: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.noteMinHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 4,
      marginBottom: 2,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    actionPlainTextIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },
    actionPlainTextLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
    },
    actionPlainText: {
      ...SCHEDULE_DETAIL_TEXT.body,
      flex: 1,
      textAlign: "right",
    },
    actionPlainTextChevron: { marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowChevronGap },

    statLabel: { ...SCHEDULE_DETAIL_TEXT.caption, color: ac.text3 },

    actionBtn: {
      marginHorizontal: 20,
      borderRadius: 20,
      paddingVertical: 16,
      alignItems: "center",
      marginTop: 10,
    },
    actionBtnText: SCHEDULE_DETAIL_TEXT.sectionTitle,

    weekRow: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 6,
    },
    weekPillSurface: {
      width: 32,
      height: 32,
      minWidth: 32,
      paddingHorizontal: 0,
      borderRadius: 16,
    },
    weekPillText: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      lineHeight: 18,
    },
    intervalRow: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
    },
    intervalInput: {
      backgroundColor: ac.divider,
      borderRadius: 20,
      color: ac.text1,
      paddingHorizontal: 10,
      paddingVertical: 5,
      width: 48,
      textAlign: "center",
      marginHorizontal: 8,
      ...SCHEDULE_DETAIL_TEXT.bodyStrong,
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
      justifyContent: "flex-end",
      alignItems: "center",
      padding: 16,
      borderBottomWidth: 0.5,
      borderBottomColor: ac.cardBorder,
    },
    pickerTitle: { ...SCHEDULE_DETAIL_TEXT.sectionTitle, color: ac.text1 },
    pickerDone: { ...SCHEDULE_DETAIL_TEXT.sectionTitle, color: ac.text1 },
    wheelRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      paddingVertical: 20,
    },
    colon: { fontSize: 24, marginHorizontal: 10, fontWeight: "600", color: ac.text1 },

    statBox: { alignItems: "center" },
    statBigValue: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
    },
    statUnit: { ...SCHEDULE_DETAIL_TEXT.captionStrong, color: ac.text3, marginLeft: 2 },
    statDivider: { width: 1, height: 32, backgroundColor: ac.divider },

    cardHeaderTitle: { ...SCHEDULE_DETAIL_TEXT.sectionTitle, color: ac.text1 },

    emptyLogText: {
      textAlign: "center",
      color: ac.text3,
      ...SCHEDULE_DETAIL_TEXT.caption,
      marginTop: 24,
      fontStyle: "italic",
      marginBottom: 12,
    },

    linkedItemRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      padding: 8,
      marginBottom: 10,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ac.cardBorder,
    },
    linkedItemIcon: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: ac.divider,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      overflow: "hidden",
      justifyContent: "center",
      alignItems: "center",
    },
    linkedItemTitle: { ...SCHEDULE_DETAIL_TEXT.bodyStrong, color: ac.text1 },
    linkedItemSubtitle: { ...SCHEDULE_DETAIL_TEXT.caption, color: ac.text3, marginTop: 2 },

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
    badgeText: SCHEDULE_DETAIL_TEXT.micro,
    badgeChevron: { marginLeft: 4 },
    headerPlaceholder: { width: 32 },

    // Title
    titleText: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.titleBottom,
    },
    titleInput: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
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
    breadcrumbLabel: { ...SCHEDULE_DETAIL_TEXT.caption, marginLeft: 4 },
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
    rootsPathText: { ...SCHEDULE_DETAIL_TEXT.micro, color: "#9B8EC4" },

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
      paddingVertical: 2,
      marginBottom: 2,
    },
    detailRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    detailRowNoBorder: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    detailIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },
    detailLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
    },
    detailValue: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
      flex: 1,
      textAlign: "right",
    },
    detailValueGreen: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: "#3C3C43",
      flex: 1,
      textAlign: "right",
    },
    detailChevron: { marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowChevronGap },
    frequencyValueButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      marginRight: 8,
      maxWidth: "58%",
      flexShrink: 1,
    },
    frequencyValueText: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
      textAlign: "right",
    },
    frequencyValueChevron: {
      marginLeft: 6,
    },
    frequencySubSection: {
      paddingLeft:
        SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot +
        SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      paddingRight: 4,
      paddingBottom: 4,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    frequencySubRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    frequencyTypeRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    frequencySubLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      flex: 1,
    },
    frequencyChoiceRow: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 6,
      flexShrink: 1,
    },
    frequencyChoicePillSurface: {
      height: 32,
      minWidth: 46,
      paddingHorizontal: 12,
    },

    // Interval text
    intervalText: { ...SCHEDULE_DETAIL_TEXT.body, color: ac.text2 },

    // Linked items section
    linkedSectionContainer: { marginTop: SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderBottom },
    linkedSectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderMinHeight,
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderBottom,
    },
    linkedSectionTitleRow: { flexDirection: "row", alignItems: "center" },
    linkedItemBody: { flex: 1 },
    sectionHeaderIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },

    // Unit picker
    unitPickerRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      paddingLeft: 44,
      paddingBottom: 10,
      gap: 8,
    },
    unitPillSurface: {
      height: 32,
      minWidth: 46,
      paddingHorizontal: 12,
    },
    unitBtnCustom: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: ac.cardBg,
      borderWidth: 1,
      borderColor: ac.cardBorder,
      borderStyle: "dashed",
    },
    unitBtnCustomText: { ...SCHEDULE_DETAIL_TEXT.caption, color: ac.text3 },

    // Apple sync row
    syncRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
    syncLabel: { ...SCHEDULE_DETAIL_TEXT.body, color: ac.text1 },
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
    syncStatusText: { ...SCHEDULE_DETAIL_TEXT.caption, color: "#3C3C43" },

    // Time picker tabs
    timePickerTabs: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 10,
      paddingBottom: 20,
    },
    timePickerTabPillSurface: {
      height: 32,
      minWidth: 84,
      paddingHorizontal: 14,
    },

  });
