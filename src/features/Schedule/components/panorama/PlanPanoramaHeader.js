import React, { useMemo } from "react";
import { Animated, View, Text } from "react-native";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { useLanguage } from "@shared/i18n/LanguageContext";

const SCOPE_ALL = "all";

export default function PlanPanoramaHeader({
  styles,
  ac,
  topInset = 0,
  onBack,
  title,
  scope,
  scopeTransition,
  onToggleScope,
  handleOpenPlanningBoard,
  hideScopeToggle = false,
  hidePlanningBoard = false,
}) {
  const { t } = useLanguage();
  const isAllScope = scope === SCOPE_ALL;
  const displayTitle = title ?? t("planning.panoramaTitle", "规划全景");
  const scopeToggleAnimatedStyle = useMemo(() => {
    if (!scopeTransition) {
      return null;
    }

    return {
      opacity: scopeTransition.interpolate({
        inputRange: [0, 1],
        outputRange: [0.45, 1],
      }),
      transform: [
        {
          scale: scopeTransition.interpolate({
            inputRange: [0, 1],
            outputRange: [0.92, 1],
          }),
        },
      ],
    };
  }, [scopeTransition]);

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

        <Text style={styles.navTitle}>{displayTitle}</Text>

        <View style={styles.headerActions}>
          {!hideScopeToggle ? (
            <Animated.View style={scopeToggleAnimatedStyle}>
              <ToolbarIconButton
                onPress={onToggleScope}
                icon={isAllScope ? "layers" : "layers-outline"}
                color={isAllScope ? ac.text1 : ac.text2}
                style={styles.viewToggle}
              />
            </Animated.View>
          ) : null}
          {!hidePlanningBoard ? (
            <ToolbarIconButton
              onPress={handleOpenPlanningBoard}
              icon="map-outline"
              color={ac.text1}
              style={styles.viewToggle}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}
