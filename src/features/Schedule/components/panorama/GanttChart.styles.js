import { StyleSheet } from "react-native";

export const makeGanttStyles = (ac) =>
  StyleSheet.create({
    outer: {
      flex: 1,
      paddingBottom: 20,
    },
    body: {
      flexDirection: "row",
    },

    labelCol: {
      backgroundColor: ac.pageBg,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: ac.cardBorder,
    },
    labelMonthSpacer: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    labelRow: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
      paddingHorizontal: 10,
      justifyContent: "center",
    },
    labelGoalRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: ac.pageBg,
    },
    labelProjectRow: {
      paddingLeft: 16,
    },
    goalDot: {
      width: 8,
      height: 8,
      borderRadius: 999,
      marginRight: 8,
      flexShrink: 0,
      opacity: 0.9,
    },
    labelCopy: {
      flex: 1,
      justifyContent: "center",
    },
    goalLabelTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: ac.text1,
      letterSpacing: -0.2,
    },
    goalLabelMeta: {
      fontSize: 11,
      color: ac.text2,
      marginTop: 4,
    },
    projectLabelCopy: {
      justifyContent: "center",
      gap: 3,
    },
    projectStageLabel: {
      fontSize: 10,
      fontWeight: "500",
      color: ac.text3,
    },
    projectLabelTitle: {
      fontSize: 13,
      fontWeight: "600",
      color: ac.text1,
      letterSpacing: -0.1,
    },
    projectLabelMeta: {
      fontSize: 10,
      color: ac.text2,
    },

    timeline: {
      flex: 1,
    },
    monthRow: {
      position: "relative",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
      backgroundColor: ac.pageBg,
    },
    monthCell: {
      position: "absolute",
      top: 0,
      bottom: 0,
      justifyContent: "center",
      paddingLeft: 8,
    },
    monthDivider: {
      position: "absolute",
      left: 0,
      top: 5,
      bottom: 5,
      width: StyleSheet.hairlineWidth,
      backgroundColor: ac.cardBorder,
    },
    monthDividerCurrent: {
      width: 1,
      backgroundColor: ac.isDark
        ? "rgba(255,255,255,0.24)"
        : "rgba(28,28,30,0.18)",
      opacity: 1,
    },
    monthText: {
      fontSize: 11,
      fontWeight: "500",
      color: ac.text3,
      fontVariant: ["tabular-nums"],
    },
    monthTextCurrent: {
      color: ac.text2,
      fontWeight: "600",
    },
    monthGrid: {
      position: "absolute",
      width: StyleSheet.hairlineWidth,
      backgroundColor: ac.cardBorder,
      opacity: 0.28,
    },

    goalRow: {
      position: "relative",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    goalTrack: {
      position: "absolute",
      borderRadius: 999,
      backgroundColor: ac.isDark
        ? "rgba(255,255,255,0.16)"
        : "rgba(60,60,67,0.18)",
    },
    goalAccentGlow: {
      position: "absolute",
      borderRadius: 999,
      opacity: 0.14,
    },
    goalAccent: {
      position: "absolute",
      borderRadius: 999,
      opacity: 0.9,
    },

    projectRow: {
      position: "relative",
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: ac.cardBorder,
    },
    projectBox: {
      position: "absolute",
      borderWidth: 1,
      borderRadius: 18,
      borderCurve: "continuous",
      overflow: "hidden",
      backgroundColor: ac.cardBg,
      borderColor: ac.cardBorder,
      shadowColor: ac.shadow,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: ac.shadowOpacity * 0.8,
      shadowRadius: 5,
      elevation: 1,
    },
    projectTitleBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingRight: 10,
      backgroundColor: ac.isDark
        ? "rgba(255,255,255,0.04)"
        : "rgba(28,28,30,0.03)",
    },
    projectAccent: {
      width: 3,
      alignSelf: "stretch",
      marginRight: 10,
    },
    projectTitleCopy: {
      flex: 1,
      justifyContent: "center",
    },
    projectStageText: {
      fontSize: 10,
      color: ac.text3,
      marginBottom: 2,
    },
    projectTitleText: {
      fontSize: 13,
      fontWeight: "600",
      color: ac.text1,
      letterSpacing: -0.1,
    },
    projectCountText: {
      fontSize: 12,
      fontWeight: "600",
      marginLeft: 8,
      color: ac.text2,
    },
    previewRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 10,
      backgroundColor: ac.isDark
        ? "rgba(255,255,255,0.015)"
        : "rgba(28,28,30,0.012)",
    },
    previewDot: {
      width: 4,
      height: 4,
      borderRadius: 999,
      marginRight: 6,
      flexShrink: 0,
    },
    previewText: {
      flex: 1,
      fontSize: 11,
      color: ac.text2,
    },
    previewMoreText: {
      fontSize: 11,
      color: ac.text2,
      paddingLeft: 10,
    },
    previewEmptyText: {
      fontSize: 11,
      color: ac.text3,
      paddingLeft: 10,
    },

    todayLine: {
      position: "absolute",
      top: 0,
      width: 1.5,
      backgroundColor: "#FF6B61",
      opacity: 0.5,
      zIndex: 20,
    },
    todayMarker: {
      position: "absolute",
      width: 6,
      height: 6,
      borderRadius: 999,
      backgroundColor: "#FF6B61",
      opacity: 0.85,
      zIndex: 21,
    },

    empty: {
      alignItems: "center",
      paddingVertical: 80,
    },
    emptyText: {
      fontSize: 15,
      color: ac.text3,
    },
  });
