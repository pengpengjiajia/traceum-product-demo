import { StyleSheet } from "react-native";
import { SHADOW, S } from "@shared/theme";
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
      ...S(ac.shadow, 0, 0, 8, 0.06),
      elevation: SHADOW.light.elevation,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: ac.cardBorder,
    },
    divider: {
      height: 0,
      marginVertical: 8,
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

    stageSection: {
      marginBottom: 0,
    },
    stageSectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    stageTitleTouchable: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      marginLeft: 8,
    },
    stageTitleText: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
      flex: 1,
      textAlign: "right",
    },
    stageTitleInline: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text1,
      flex: 1,
      textAlign: "right",
      marginLeft: 8,
      padding: 0,
    },
    stageFooterRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 4,
    },
    stageDateInline: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
    },
    primaryStageNameRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    primaryStageDateRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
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
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
    },
    primaryStageProjectTitle: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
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
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ac.cardBorder,
    },
    primaryProjectCreateRow: {
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.listItemMinHeight,
      justifyContent: "flex-start",
      paddingLeft: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
    },
    primaryProjectCreateText: {
      ...SCHEDULE_DETAIL_TEXT.body,
    },
    stageAdvanceHeaderAction: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      paddingLeft: 10,
      paddingVertical: 4,
    },
    stageAdvanceHeaderActionDisabled: {
      opacity: 0.45,
    },
    stageAdvanceHeaderText: {
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text2,
      marginRight: 2,
    },
    stageAdvanceAction: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "flex-end",
      paddingVertical: 8,
      marginTop: 4,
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
    stageHistoryProjectList: {
      paddingLeft: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
      paddingBottom: 4,
    },
    stageHistoryProjectRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.listItemMinHeight - 4,
      paddingVertical: 4,
    },
    stageHistoryProjectTitle: {
      ...SCHEDULE_DETAIL_TEXT.body,
      color: ac.text2,
      flex: 1,
    },

    projectRow: {
      flexDirection: "row",
      alignItems: "center",
      minHeight: SCHEDULE_DETAIL_CARD_SPACING.listItemMinHeight,
      paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
      paddingLeft: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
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
    projectTitle: { ...SCHEDULE_DETAIL_TEXT.body, color: ac.text1 },

    emptyHint: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
      textAlign: "center",
      paddingVertical: 14,
    },
  });
}
