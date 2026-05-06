import { StyleSheet } from "react-native";
import { SHADOW } from "@shared/theme";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";
import { SCHEDULE_DETAIL_TEXT } from "./scheduleDetailTypography";

export default function getVisionDetailStyles(ac) {
  return StyleSheet.create({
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
    cardScrollContent: {
      paddingHorizontal: SCHEDULE_DETAIL_CARD_SPACING.contentX,
      paddingTop: SCHEDULE_DETAIL_CARD_SPACING.contentTop,
      paddingBottom: SCHEDULE_DETAIL_CARD_SPACING.contentBottom,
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
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: ac.cardBorder,
      marginVertical: SCHEDULE_DETAIL_CARD_SPACING.dividerY,
    },
    inCardSectionHeader: {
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

    goalTitle: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.contextBottom,
    },
    goalTitleInput: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.contextBottom,
      padding: 0,
    },

    sectionLabel: { ...SCHEDULE_DETAIL_TEXT.bodyStrong, color: ac.text2 },

    goalNoteRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.noteMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    goalNoteIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },
    goalNoteLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
    },
    goalNoteText: {
      ...SCHEDULE_DETAIL_TEXT.body,
      flex: 1,
      textAlign: "right",
    },
    goalNoteChevron: { marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowChevronGap },

    primaryStagePanel: {
      marginTop: 0,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ac.cardBorder,
      borderRadius: 20,
      paddingHorizontal: 12,
      paddingTop: 2,
      paddingBottom: 6,
      overflow: "hidden",
    },
    primaryStageNameRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    primaryStageDateRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    primaryStageFieldLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
    },
    primaryStageFieldValue: {
      flex: 1,
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
      textAlign: "right",
    },
    stageNameInput: {
      flex: 1,
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
      textAlign: "right",
      padding: 0,
    },
    primaryStageFieldIcon: {
      marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowChevronGap,
    },
    stagePeriodPanel: {
      paddingLeft: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
      paddingBottom: 2,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    stagePeriodRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
      paddingRight: 4,
    },
    stagePeriodLabel: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      flex: 1,
    },
    stagePeriodValue: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
    },
    primaryStageProjectHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.sectionHeaderMinHeight,
      marginTop: 6,
      marginBottom: 4,
    },
    primaryStageProjectTitle: {
      ...SCHEDULE_DETAIL_TEXT.bodyStrong,
      color: ac.text1,
    },
    primaryStageProjectActions: {
      flexDirection: "row",
      alignItems: "center",
    },
    primaryStageProjectCount: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
      marginRight: 8,
    },
    primaryProjectList: {
      marginTop: 2,
    },
    primaryProjectCreateRow: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.listItemMinHeight,
      justifyContent: "center",
    },
    primaryProjectCreateText: {
      ...SCHEDULE_DETAIL_TEXT.body,
    },
    stageAdvanceRow: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      flexDirection: "row",
      alignItems: "center",
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ac.cardBorder,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    stageAdvanceIcon: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      textAlign: "center",
    },
    stageAdvanceText: {
      flex: 1,
      ...SCHEDULE_DETAIL_TEXT.bodyStrong,
      color: ac.text1,
    },
    stageHistoryBlock: {
      marginTop: 12,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ac.cardBorder,
      paddingTop: 10,
    },
    stageHistoryHeader: {
      minHeight: 28,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    stageHistoryHeaderText: {
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text2,
    },
    stageHistoryHeaderCount: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
    },
    stageHistoryRow: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.listItemMinHeight,
      flexDirection: "row",
      alignItems: "center",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    stageHistoryTextWrap: {
      flex: 1,
      marginRight: 8,
    },
    stageHistoryTitle: {
      ...SCHEDULE_DETAIL_TEXT.bodyStrong,
      color: ac.text1,
    },
    stageHistoryMeta: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
      marginTop: 2,
    },
    stageHistoryCount: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
    },

    projectRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.listItemMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    projectIconWrap: {
      width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      height: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
      alignItems: "center",
      justifyContent: "center",
    },
    projectInfo: {
      flex: 1,
      marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
      marginRight: 8,
    },
    projectTitle: { ...SCHEDULE_DETAIL_TEXT.bodyStrong, color: ac.text1 },

    emptyHint: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
      textAlign: "center",
      paddingVertical: 14,
    },
  });
}
