/**
 * DataCenterScreen — 回望
 *
 * 以日期为入口回看专注、想法、此刻、实体触达，以及它们之间的连接。
 */

import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  Animated,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";

import { useTheme } from "@shared/context/ThemeContext";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getFocusReviewByRange } from "@shared/database/pomodoro";
import {
  getEntityReviewByRange,
  getReviewMuseumStats,
  getReviewTimelineByRange,
} from "@shared/database/review";
import { formatLocalDate } from "@shared/utils/date";

import ReviewTimeline from "../components/ReviewTimeline";
import { createDataCenterStyles } from "./DataCenterScreen.styles";

const styles = createDataCenterStyles();

const RANGE_OPTIONS = [
  { id: "7d", label: "近7日", days: 7 },
  { id: "30d", label: "近30日", days: 30 },
  { id: "90d", label: "近90日", days: 90 },
];

const shiftDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
};

const resolveSelectedDate = (focusReview, reviewTimeline, currentDate) => {
  const byDate = {};
  (focusReview?.dailyTrend || []).forEach((day) => {
    byDate[day.date] = {
      date: day.date,
      minutes: day.minutes || 0,
      sessionCount: day.sessionCount || 0,
      signalCount: 0,
    };
  });
  (reviewTimeline?.days || []).forEach((day) => {
    byDate[day.date] = {
      ...(byDate[day.date] || { date: day.date, minutes: 0, sessionCount: 0 }),
      signalCount: day.signalCount || 0,
    };
  });

  const days = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  if (currentDate && days.some((day) => day.date === currentDate)) {
    return currentDate;
  }

  return (
    [...days]
      .reverse()
      .find(
        (day) => (day.minutes || 0) > 0 || (day.sessionCount || 0) > 0 || (day.signalCount || 0) > 0,
      )?.date ||
    days[days.length - 1]?.date ||
    null
  );
};

export default function DataCenterScreen({ navigation }) {
  const { theme } = useTheme();
  const colors = theme.colors;

  const [focusReview, setFocusReview] = useState(null);
  const [reviewTimeline, setReviewTimeline] = useState(null);
  const [entityReview, setEntityReview] = useState(null);
  const [reviewMuseumStats, setReviewMuseumStats] = useState(null);
  const [rangeId, setRangeId] = useState("30d");
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const accentColor = colors.accent || "#007AFF";
  const lineColor = colors.line || colors.backgroundSecondary || "#E5E5EA";

  const loadAll = useCallback(async () => {
    setLoading(true);
    fadeAnim.setValue(0);

    try {
      const reviewEndDate = shiftDate(0);
      const selectedRange = RANGE_OPTIONS.find((option) => option.id === rangeId) || RANGE_OPTIONS[1];
      const reviewStartDate = shiftDate(-(selectedRange.days - 1));
      const [review, timeline, entities, museumStats] = await Promise.all([
        getFocusReviewByRange(reviewStartDate, reviewEndDate),
        getReviewTimelineByRange(reviewStartDate, reviewEndDate),
        getEntityReviewByRange(reviewStartDate, reviewEndDate),
        getReviewMuseumStats(),
      ]);

      setFocusReview(review);
      setReviewTimeline(timeline);
      setEntityReview(entities);
      setReviewMuseumStats(museumStats);
      setSelectedDate((current) => resolveSelectedDate(review, timeline, current));
    } catch (error) {
      console.error("[DataCenterScreen] loadAll failed:", error);
      Alert.alert("加载失败", "回望数据加载失败，请稍后重试。");
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }).start();
    }
  }, [fadeAnim, rangeId]);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
      return () => fadeAnim.setValue(0);
    }, [fadeAnim, loadAll]),
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <ToolbarIconButton
          onPress={() => navigation.goBack()}
          icon="chevron-back"
          color={colors.primaryText}
          iconStyle={{ marginLeft: -2 }}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        />
        <Text style={[styles.headerTitle, { color: colors.primaryText }]}>回望</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color={colors.secondaryText} />
        </View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <ReviewTimeline
            styles={styles}
            colors={colors}
            navigation={navigation}
            focusReview={focusReview}
            reviewTimeline={reviewTimeline}
            entityReview={entityReview}
            reviewMuseumStats={reviewMuseumStats}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            rangeOptions={RANGE_OPTIONS}
            activeRangeId={rangeId}
            onRangeChange={setRangeId}
            accentColor={accentColor}
            lineColor={lineColor}
          />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
