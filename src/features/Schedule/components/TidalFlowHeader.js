import React from "react";
import { View, Text, Animated } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { SelectionPillSurface } from "@shared/components/ui/SelectionPill";
import styles from "./DaseinView.styles";

function HeaderTitle({ titleFade, titleText, color, isContextTitle = false }) {
  return (
    <Animated.Text
      allowFontScaling={false}
      maxFontSizeMultiplier={1}
      numberOfLines={1}
      style={[
        styles.tidalHeaderTitle,
        isContextTitle ? styles.tidalHeaderDateTitle : null,
        {
          opacity: titleFade,
          color,
        },
      ]}
    >
      {titleText}
    </Animated.Text>
  );
}

const TidalFlowHeader = React.memo(function TidalFlowHeader({
  titleFade,
  displayedTitle,
  hasContextTitle,
  ac,
  toggleDaseinView,
  onStartFocus,
  isDaseinView,
  openDiaryTab,
  isDiaryView,
  diaryHintText,
  onNavigatePlanning,
}) {
  const modeLabel = isDaseinView ? "朝向" : "当下";
  const titleText = displayedTitle || modeLabel;
  const titleColor = ac?.text1 || "#1C1C1E";

  return (
    <View style={styles.tidalHeaderRow}>
      <View style={styles.tidalHeaderLeft}>
        {hasContextTitle ? (
          <View style={styles.tidalHeaderTitleSlot}>
            <HeaderTitle
              titleFade={titleFade}
              titleText={titleText}
              color={titleColor}
              isContextTitle
            />
          </View>
        ) : (
          <>
            <Bounceable
              onPress={toggleDaseinView}
              style={styles.tidalHeaderTitleSlot}
              hitSlop={{ top: 15, bottom: 15, left: 15, right: 30 }}
            >
              <HeaderTitle
                titleFade={titleFade}
                titleText={titleText}
                color={titleColor}
              />
            </Bounceable>

            {isDaseinView ? (
              <Ionicons name="eye-outline" size={14} color="#AEAEB2" />
            ) : (
              <Bounceable
                onPress={onStartFocus}
                scaleTo={0.97}
                style={styles.focusTimerPill}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="hourglass-outline" size={14} color="#8E8E93" />
                <Text style={styles.focusTimerText}>00:00</Text>
              </Bounceable>
            )}
          </>
        )}
      </View>

      {!isDaseinView || hasContextTitle ? (
        <View style={styles.tidalHeaderRight}>
          <Bounceable
            onPress={openDiaryTab}
            style={styles.tidalHeaderIconButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MaterialCommunityIcons
              name={
                isDiaryView
                  ? "notebook-edit"
                  : diaryHintText && diaryHintText.trim().length > 0
                    ? "notebook-edit"
                    : "notebook-edit-outline"
              }
              size={22}
              color={isDiaryView ? ac.accent || ac.text1 : ac.text1}
            />
          </Bounceable>
        </View>
      ) : (
        <Bounceable
          onPress={onNavigatePlanning}
          style={styles.tidalHeaderPlanningButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <SelectionPillSurface
            state="selected"
            isDark={ac?.isDark}
            surfaceStyle={styles.tidalHeaderPlanningPill}
            shadowStyle={styles.tidalHeaderPlanningShadow}
            renderContent={() => (
              <View style={styles.tidalHeaderPlanningContent}>
                <MaterialCommunityIcons
                  name="map-outline"
                  size={15}
                  color={ac?.text2 || "#8E8E93"}
                />
                <Text
                  allowFontScaling={false}
                  maxFontSizeMultiplier={1}
                  style={[
                    styles.tidalHeaderPlanningText,
                    { color: ac?.text2 || "#8E8E93" },
                  ]}
                >
                  全景
                </Text>
              </View>
            )}
          />
        </Bounceable>
      )}
    </View>
  );
});

export default TidalFlowHeader;
