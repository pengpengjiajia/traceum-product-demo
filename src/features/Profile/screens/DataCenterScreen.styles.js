import { StyleSheet } from "react-native";

export function createDataCenterStyles() {
  return StyleSheet.create({
    container: {
      flex: 1,
    },
    centerBox: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    headerTitle: {
      fontSize: 17,
      fontWeight: "600",
    },
    headerSpacer: {
      width: 36,
      height: 36,
    },
    content: {
      paddingHorizontal: 16,
      paddingTop: 4,
      paddingBottom: 32,
    },
    card: {
      borderRadius: 20,
      padding: 18,
      marginBottom: 12,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
  });
}
