import React, { useEffect, useRef } from "react";
import { View, Text, Animated, Easing } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { SelectionPillSurface } from "@shared/components/ui/SelectionPill";
import { useLanguage } from "@shared/i18n";
import styles from "./DaseinView.styles";

const DIARY_ICON_IDLE_COLOR = "rgba(28, 28, 30, 0.72)";
const DIARY_ICON_SIZE = 22;
const DIARY_ICON_ACTIVE_DURATION = 150;
const DIARY_ICON_IDLE_DURATION = 130;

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

function AnimatedDiaryIcon({ active, titleColor }) {
  const diaryIconProgress = useRef(new Animated.Value(active ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(diaryIconProgress, {
      toValue: active ? 1 : 0,
      duration: active ? DIARY_ICON_ACTIVE_DURATION : DIARY_ICON_IDLE_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [diaryIconProgress, active]);

  const idleOpacity = diaryIconProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const idleScale = diaryIconProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.96],
  });
  const activeScale = diaryIconProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  return (
    <View style={styles.tidalHeaderDiaryIconStack}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tidalHeaderDiaryIconLayer,
          {
            opacity: idleOpacity,
            transform: [{ scale: idleScale }],
          },
        ]}
      >
        <MaterialCommunityIcons
          name="notebook-edit-outline"
          size={DIARY_ICON_SIZE}
          color={DIARY_ICON_IDLE_COLOR}
        />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.tidalHeaderDiaryIconLayer,
          {
            opacity: diaryIconProgress,
            transform: [{ scale: activeScale }],
          },
        ]}
      >
        <MaterialCommunityIcons
          name="notebook-edit"
          size={DIARY_ICON_SIZE}
          color={titleColor}
        />
      </Animated.View>
    </View>
  );
}

function FocusDurationText({ value }) {
  const text = typeof value === "string" && value.trim() ? value.trim() : "0m";
  const hourMatch = text.match(/^(\d+)h(?:(\d{2})m)?$/);
  const minuteMatch = text.match(/^(\d+)m$/);

  if (hourMatch) {
    const [, hours, minutes] = hourMatch;
    return (
      <Text
        allowFontScaling={false}
        maxFontSizeMultiplier={1}
        numberOfLines={1}
        style={styles.focusTimerText}
      >
        {hours}
        <Text style={styles.focusTimerUnitText}>h</Text>
        {minutes || ""}
        {minutes ? <Text style={styles.focusTimerUnitText}>m</Text> : null}
      </Text>
    );
  }

  if (minuteMatch) {
    return (
      <Text
        allowFontScaling={false}
        maxFontSizeMultiplier={1}
        numberOfLines={1}
        style={styles.focusTimerText}
      >
        {minuteMatch[1]}
        <Text style={styles.focusTimerUnitText}>m</Text>
      </Text>
    );
  }

  return (
    <Text
      allowFontScaling={false}
      maxFontSizeMultiplier={1}
      numberOfLines={1}
      style={styles.focusTimerText}
    >
      {text}
    </Text>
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
  recordMode,
  onEnterRecordMode,
  focusDisplay = "0m",
  onNavigatePlanning,
}) {
  const { t } = useLanguage();
  const modeLabel = isDaseinView
    ? t("schedule.header.direction", "朝向")
    : t("schedule.header.now", "当下");
  const titleText = displayedTitle || modeLabel;
  const titleColor = ac?.text1 || "#1C1C1E";

  return (
    <View style={styles.tidalHeaderRow}>
      <View style={styles.tidalHeaderLeft}>
        {hasContextTitle ? (
          <>
            <View style={styles.tidalHeaderTitleSlot}>
              <HeaderTitle
                titleFade={titleFade}
                titleText={titleText}
                color={titleColor}
                isContextTitle
              />
            </View>
            <View style={styles.focusTimerPill}>
              <Ionicons name="hourglass-outline" size={14} color="#8E8E93" />
              <FocusDurationText value={focusDisplay} />
            </View>
          </>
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
                <FocusDurationText value={focusDisplay} />
              </Bounceable>
            )}
          </>
        )}
      </View>

      {!isDaseinView || hasContextTitle ? (
        <View style={styles.tidalHeaderRight}>
          <Bounceable
            onPress={() => {
              if (recordMode !== 'recording') {
                onEnterRecordMode?.();
              } else {
                openDiaryTab();
              }
            }}
            style={styles.tidalHeaderIconButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <AnimatedDiaryIcon active={isDiaryView || recordMode === 'recording'} titleColor={titleColor} />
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
                  {t("schedule.header.panorama", "全景")}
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
