import { StyleSheet } from "react-native";

export function createDataCenterStyles(museumTile) {
  return StyleSheet.create({
    container: { flex: 1 },
    centerBox: { flex: 1, justifyContent: "center", alignItems: "center" },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    headerTitle: { fontSize: 17, fontWeight: "600" },
    headerSpacer: { width: 36, height: 36 },
    tabNav: { paddingBottom: 16 },

    tabBar: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
    tabPill: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      paddingVertical: 9,
      borderRadius: 20,
      backgroundColor: "rgba(142,142,147,0.1)",
    },
    tabLabel: { fontSize: 13, fontWeight: "600" },

    tabContent: { paddingHorizontal: 16, paddingTop: 4 },

    card: {
      borderRadius: 18,
      padding: 18,
      marginBottom: 12,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    cardTitle: { fontSize: 15, fontWeight: "600", marginBottom: 14 },

    heroRow: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
    heroCard: { alignItems: "center", paddingVertical: 14 },
    heroValue: { fontSize: 24, fontWeight: "600", letterSpacing: -0.5 },
    heroUnit: { fontSize: 13 },
    heroLabel: { fontSize: 11, marginTop: 3 },
    heroDivider: { width: StyleSheet.hairlineWidth, height: 40 },

    insightValue: { fontSize: 20, fontWeight: "600" },
    insightUnit: { fontSize: 13 },
    insightLabel: { fontSize: 11 },

    dustyCard: { borderRadius: 18, padding: 16, marginBottom: 12 },
    dustyHeader: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 10 },
    dustyDot: { width: 8, height: 8, borderRadius: 4 },
    dustyTitle: { fontSize: 15, fontWeight: "600" },
    dustyStats: { gap: 4 },
    dustyStat: { fontSize: 13, lineHeight: 20 },
    dustyEmphasis: { fontWeight: "600" },

    companionCard: {},
    companionLabel: { fontSize: 11, marginBottom: 4 },
    companionTitle: { fontSize: 17, fontWeight: "600", marginBottom: 4 },
    companionDays: { fontSize: 13 },

    barRow: { flexDirection: "row", alignItems: "center", marginBottom: 11 },
    barLabelBox: { width: 60, marginRight: 8 },
    barLabel: { fontSize: 13 },
    barBg: { flex: 1, height: 6, borderRadius: 3, overflow: "hidden", marginRight: 8 },
    barFill: { height: "100%", borderRadius: 3 },
    barCount: { fontSize: 11, textAlign: "right", minWidth: 30 },
    soulDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },

    museumHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    museumAllBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
    museumAllText: { fontSize: 13 },
    museumScroll: { gap: 8 },
    museumTile: { width: museumTile, alignItems: "center", gap: 5 },
    museumImg: { width: museumTile, height: museumTile, borderRadius: 10 },
    museumItemTitle: { fontSize: 10, width: museumTile, textAlign: "center" },
    museumEmpty: {
      fontSize: 13,
      fontStyle: "italic",
      paddingVertical: 20,
      textAlign: "center",
    },
  });
}
