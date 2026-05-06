import { StyleSheet } from "react-native";
import { SHADOW } from "@shared/theme";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";
import { SCHEDULE_DETAIL_TEXT } from "./scheduleDetailTypography";

export const getStyles = (ac) =>
  StyleSheet.create({
    modalBackdrop: { flex: 1, backgroundColor: ac.pageBg },
    container: {
      flex: 1,
      backgroundColor: ac.pageBg,
      overflow: "hidden",
      position: "relative",
    },
    headerOverlay: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
    },
    moreBtn: { padding: 4 },
    content: { flex: 1 },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 20,
    },
    cardScrollContent: {
      paddingHorizontal: SCHEDULE_DETAIL_CARD_SPACING.contentX,
      paddingTop: SCHEDULE_DETAIL_CARD_SPACING.contentTop,
      paddingBottom: SCHEDULE_DETAIL_CARD_SPACING.contentBottom,
    },
    titleInput: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.titleBottom,
      padding: 0,
    },
    titleText: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.titleBottom,
    },
    goalLink: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.contextBottom,
    },
    goalLinkText: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      marginLeft: 4,
    },
    goalLinkChevron: { marginLeft: 2 },
    sectionLabel: {
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text3,
    },
    projectNoteRow: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.noteMinHeight,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    projectNoteIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },
    projectNoteLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
    },
    projectNoteText: {
      ...SCHEDULE_DETAIL_TEXT.body,
      flex: 1,
      textAlign: "right",
    },
    projectNoteChevron: {
      marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowChevronGap,
    },
    card: {
      backgroundColor: ac.cardBg,
      borderRadius: 20,
      marginBottom: 0,
      shadowColor: ac.shadow,
      shadowOffset: SHADOW.light.shadowOffset,
      shadowOpacity: SHADOW.light.shadowOpacity,
      shadowRadius: SHADOW.light.shadowRadius,
      elevation: SHADOW.light.elevation,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ac.cardBorder,
    },
    thoughtsContainer: {
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      padding: 14,
    },
    thoughtsHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 8,
    },
    thoughtsHeaderIcon: { marginRight: 6 },
    thoughtsTitle: { ...SCHEDULE_DETAIL_TEXT.captionStrong, color: "#D97706" },
    thoughtsChevron: { marginLeft: "auto" },
    thoughtsContent: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
    },
    divider: {
      height: 1,
      backgroundColor: ac.cardBorder,
      marginVertical: SCHEDULE_DETAIL_CARD_SPACING.dividerY,
    },
    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    progressLabel: {
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text3,
    },
    progressValue: {
      ...SCHEDULE_DETAIL_TEXT.sectionTitle,
      color: ac.text1,
    },
    progressBarBg: {
      height: 8,
      backgroundColor: ac.divider,
      borderRadius: 4,
      overflow: "hidden",
    },
    progressBarFill: {
      height: "100%",
      backgroundColor: ac.text1,
      borderRadius: 4,
    },
    progressMeta: {
      ...SCHEDULE_DETAIL_TEXT.micro,
      color: ac.text3,
      marginTop: 8,
      textAlign: "right",
    },
    planSectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderMinHeight,
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderBottom,
    },
    sectionHeaderIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },
    planSectionTitle: {
      flex: 1,
      ...SCHEDULE_DETAIL_TEXT.sectionTitle,
      color: ac.text1,
      marginLeft: 8,
    },
    emptyState: {
      alignItems: "center",
      padding: 20,
    },
    emptyText: {
      ...SCHEDULE_DETAIL_TEXT.bodyStrong,
      color: ac.text3,
      marginBottom: 4,
    },
    emptySubText: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
    },
    archivedSection: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: ac.cardBorder,
    },
    archivedToggle: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    archivedTitle: {
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text2,
    },
    habitCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: ac.glassBg,
      borderRadius: 20,
      padding: 12,
      marginBottom: 10,
    },
    archivedHabitCard: {
      opacity: 0.8,
    },
    archivedHabitIcon: { marginRight: 12 },
    habitTitle: {
      ...SCHEDULE_DETAIL_TEXT.sectionTitle,
      color: ac.text1,
    },
    archivedHabitTitle: {
      textDecorationLine: "line-through",
    },
  });
