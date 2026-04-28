import React, { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const SCHEDULE_DETAIL_TOP_CONTROL_GUARD = 124;
export const SCHEDULE_DETAIL_BOTTOM_GUARD = 40;

const ScheduleCenteredDetailCard = ({
  children,
  cardStyle,
  contentContainerStyle,
  horizontalInset = 20,
  topGuard = SCHEDULE_DETAIL_TOP_CONTROL_GUARD,
  bottomGuard = SCHEDULE_DETAIL_BOTTOM_GUARD,
  keyboardShouldPersistTaps = "handled",
}) => {
  const insets = useSafeAreaInsets();

  const topClearance = Math.max(topGuard, insets.top + 76);
  const bottomClearance = Math.max(bottomGuard, insets.bottom + 24);
  const balancedClearance = Math.max(topClearance, bottomClearance);

  const scrollContentStyle = useMemo(
    () => [
      styles.scrollContent,
      {
        paddingBottom: balancedClearance,
        paddingHorizontal: horizontalInset,
        paddingTop: balancedClearance,
      },
    ],
    [balancedClearance, horizontalInset],
  );
  const scrollIndicatorInsets = useMemo(
    () => ({ top: topClearance, bottom: bottomClearance }),
    [bottomClearance, topClearance],
  );

  return (
    <ScrollView
      style={styles.viewport}
      contentContainerStyle={scrollContentStyle}
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      scrollIndicatorInsets={scrollIndicatorInsets}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
    >
      <View style={cardStyle}>
        <View style={contentContainerStyle}>{children}</View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
});

export default React.memo(ScheduleCenteredDetailCard);
