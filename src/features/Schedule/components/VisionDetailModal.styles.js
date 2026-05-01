import { StyleSheet } from "react-native";
import { SHADOW } from "@shared/theme";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";
import { SCHEDULE_DETAIL_TEXT } from "./scheduleDetailTypography";

export default function getVisionDetailStyles(ac) {
  return StyleSheet.create({
    overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.15)", justifyContent: "flex-end" },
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
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 24,
      paddingVertical: 16,
    },
    closeBtn: { padding: 4 },
    moreBtn: { padding: 4 },
    headerTitle: SCHEDULE_DETAIL_TEXT.sectionTitle,
    content: { flex: 1, paddingHorizontal: 20 },
    scrollContent: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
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
      marginBottom: 10,
    },

    badge: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "center",
      backgroundColor: "rgba(251, 245, 232, 0.85)",
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 20,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: "rgba(240, 228, 200, 0.6)",
    },
    badgeText: {
      ...SCHEDULE_DETAIL_TEXT.micro,
      color: "#B89A4A",
    },

    titleRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    goalTitle: {
      ...SCHEDULE_DETAIL_TEXT.title,
      color: ac.text1,
      textAlign: "center",
      marginBottom: SCHEDULE_DETAIL_CARD_SPACING.contextBottom,
    },

    statusPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
    statusText: SCHEDULE_DETAIL_TEXT.caption,

    thoughtsContainer: { backgroundColor: "#FFF9F0", borderRadius: 20, padding: 14 },
    thoughtsHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
    thoughtsTitle: { ...SCHEDULE_DETAIL_TEXT.captionStrong, color: "#DC863B" },
    thoughtsContent: { ...SCHEDULE_DETAIL_TEXT.body, color: "#5A4A42" },

    dateSection: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: 4,
    },
    iconBox: {
      width: 36,
      height: 36,
      borderRadius: 20,
      justifyContent: "center",
      alignItems: "center",
    },
    dateTextMain: SCHEDULE_DETAIL_TEXT.bodyStrong,
    timeBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
    timeBadgeText: SCHEDULE_DETAIL_TEXT.caption,

    sectionLabel: { ...SCHEDULE_DETAIL_TEXT.captionStrong, color: ac.text3 },
    percentText: { ...SCHEDULE_DETAIL_TEXT.sectionTitle, color: ac.text1 },
    progressBarBg: {
      height: 10,
      backgroundColor: ac.divider,
      borderRadius: 5,
      overflow: "hidden",
      marginTop: 4,
      marginBottom: 8,
    },
    progressBarFill: { height: "100%", borderRadius: 5 },
    progressDetailText: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
      textAlign: "right",
    },

    sectionHeader: { ...SCHEDULE_DETAIL_TEXT.title, color: ac.text1 },
    countBadge: {
      marginLeft: 8,
      backgroundColor: ac.divider,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 20,
    },
    countText: { ...SCHEDULE_DETAIL_TEXT.caption, color: ac.text3 },
    planSectionHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    planSectionTitle: { flex: 1, ...SCHEDULE_DETAIL_TEXT.sectionTitle, marginLeft: 8 },

    emptyContainer: { alignItems: "center", paddingVertical: 40 },
    emptyText: { ...SCHEDULE_DETAIL_TEXT.body, color: ac.text3 },

    thoughtsTouchable: { paddingVertical: 10 },
    thoughtsIcon: {
      width: 24,
      height: 24,
      borderRadius: 8,
      backgroundColor: "#FFB84D",
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    thoughtsLabel: { ...SCHEDULE_DETAIL_TEXT.bodyStrong, color: ac.text1 },
    thoughtsBody: { ...SCHEDULE_DETAIL_TEXT.body, color: ac.text2 },
    thumbImg: {
      width: 52,
      height: 52,
      borderRadius: 20,
      marginRight: 8,
      backgroundColor: ac.divider,
    },

    stageHeader: { flexDirection: "row", alignItems: "center", paddingVertical: 10 },
    stageTitle: { ...SCHEDULE_DETAIL_TEXT.bodyStrong, color: ac.text1 },
    stageDate: { ...SCHEDULE_DETAIL_TEXT.micro, color: ac.text3, marginTop: 3 },
    stageContent: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ac.cardBorder,
      paddingTop: 4,
    },

    projectRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    projectIconWrap: {
      width: 30,
      height: 30,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: ac.divider,
    },
    projectInfo: { flex: 1, marginHorizontal: 12 },
    projectTitle: { ...SCHEDULE_DETAIL_TEXT.bodyStrong, color: ac.text1 },
    progressRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
    progressBg: {
      flex: 1,
      height: 3,
      backgroundColor: ac.cardBorder,
      borderRadius: 2,
      overflow: "hidden",
      marginRight: 8,
    },
    progressFill: { height: "100%", borderRadius: 2, backgroundColor: ac.text1 },
    projectStats: {
      ...SCHEDULE_DETAIL_TEXT.micro,
      color: ac.text3,
      fontVariant: ["tabular-nums"],
    },

    addProjectBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 10,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: ac.cardBorder,
    },
    addProjectText: {
      ...SCHEDULE_DETAIL_TEXT.captionStrong,
      color: ac.text2,
      marginLeft: 4,
    },

    emptyHint: {
      ...SCHEDULE_DETAIL_TEXT.caption,
      color: ac.text3,
      textAlign: "center",
      paddingVertical: 14,
    },
    emptyStageBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 20,
      borderRadius: 20,
      borderWidth: 1.5,
      borderColor: ac.cardBorder,
      borderStyle: "dashed",
      marginBottom: 16,
    },
    emptyStageText: { ...SCHEDULE_DETAIL_TEXT.caption, color: ac.text2, marginLeft: 6 },
  });
}
