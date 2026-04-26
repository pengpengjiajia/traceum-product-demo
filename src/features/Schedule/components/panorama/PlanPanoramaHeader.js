import React from "react";
import { View, Text } from "react-native";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";

export default function PlanPanoramaHeader({
  styles,
  ac,
  topInset = 0,
  onBack,
  handleOpenPlanningBoard,
  handleAddGoal,
  summary,
}) {
  return (
    <View style={[styles.headerBlock, { paddingTop: topInset + 8 }]}>
      <View style={styles.topBar}>
        <ToolbarIconButton
          onPress={onBack}
          icon="chevron-back"
          color={ac.text1}
          iconStyle={{ marginLeft: -2 }}
          style={styles.viewToggle}
        />

        <Text style={styles.navTitle}>规划全景</Text>

        <View style={styles.headerActions}>
          <ToolbarIconButton
            onPress={handleOpenPlanningBoard}
            icon="map-outline"
            color={ac.text1}
            style={styles.viewToggle}
          />
          <ToolbarIconButton
            onPress={handleAddGoal}
            icon="add"
            color={ac.text1}
            style={styles.viewToggle}
          />
        </View>
      </View>

      {summary ? (
        <Text style={styles.headerSummary} numberOfLines={1}>
          {summary}
        </Text>
      ) : null}
    </View>
  );
}
