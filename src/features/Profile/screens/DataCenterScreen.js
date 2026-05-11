/**
 * DataCenterScreen — 回望
 *
 * 以时间范围回看专注变化，并进入回望馆里的沉淀空间。
 */

import React, { useState, useCallback, useEffect, useMemo, useRef } from "react";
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
import { useLanguage } from "@shared/i18n";
import ToolbarIconButton from "@shared/components/ui/ToolbarIconButton";
import { getFocusReviewByRange } from "@shared/database/pomodoro";
import {
  getFocusMuseumDayTraces,
  getReviewEntityMuseumStats,
  getReviewMuseumStats,
} from "@shared/database/review";
import { formatLocalDate } from "@shared/utils/date";

import ReviewTimeline from "../components/ReviewTimeline";
import { createDataCenterStyles } from "./DataCenterScreen.styles";

const styles = createDataCenterStyles();

const RANGE_OPTIONS = [
  { id: "7d", labelKey: "profile.reviewRanges.last7", fallbackLabel: "近7日", days: 7 },
  { id: "30d", labelKey: "profile.reviewRanges.last30", fallbackLabel: "近30日", days: 30 },
  { id: "90d", labelKey: "profile.reviewRanges.last90", fallbackLabel: "近90日", days: 90 },
];

const shiftDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
};

const resolveSelectedDate = (focusReview, currentDate) => {
  const days = [...(focusReview?.dailyTrend || [])].sort((a, b) => a.date.localeCompare(b.date));
  if (currentDate && days.some((day) => day.date === currentDate)) {
    return currentDate;
  }

  return null;
};

export default function DataCenterScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const colors = theme.colors;
  const focusMuseumOnly = route?.params?.focusMuseumOnly === true;

  const [focusReview, setFocusReview] = useState(null);
  const [entityMuseumStats, setEntityMuseumStats] = useState(null);
  const [reviewMuseumStats, setReviewMuseumStats] = useState(null);
  const [selectedDayTraces, setSelectedDayTraces] = useState(null);
  const [rangeId, setRangeId] = useState("30d");
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const accentColor = colors.accent || "#007AFF";
  const lineColor = colors.line || colors.backgroundSecondary || "#E5E5EA";
  const rangeOptions = useMemo(
    () =>
      RANGE_OPTIONS.map((option) => ({
        ...option,
        label: t(option.labelKey, option.fallbackLabel),
      })),
    [t],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    fadeAnim.setValue(0);

    try {
      const reviewEndDate = shiftDate(0);
      const selectedRange = RANGE_OPTIONS.find((option) => option.id === rangeId) || RANGE_OPTIONS[1];
      const reviewStartDate = shiftDate(-(selectedRange.days - 1));
      const [review, entityStats, museumStats] = await Promise.all([
        getFocusReviewByRange(reviewStartDate, reviewEndDate),
        focusMuseumOnly ? Promise.resolve(null) : getReviewEntityMuseumStats(),
        focusMuseumOnly ? Promise.resolve(null) : getReviewMuseumStats(),
      ]);

      setFocusReview(review);
      setEntityMuseumStats(entityStats);
      setReviewMuseumStats(museumStats);
      setSelectedDate((current) => resolveSelectedDate(review, current));
    } catch (error) {
      console.error("[DataCenterScreen] loadAll failed:", error);
      Alert.alert(
        t("profile.alerts.loadFailedTitle", "加载失败"),
        t("profile.alerts.reviewLoadFailed", "回望数据加载失败，请稍后重试。"),
      );
    } finally {
      setLoading(false);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }).start();
    }
  }, [fadeAnim, focusMuseumOnly, rangeId, t]);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
      return () => fadeAnim.setValue(0);
    }, [fadeAnim, loadAll]),
  );

  useEffect(() => {
    let isMounted = true;

    if (!selectedDate) {
      setSelectedDayTraces(null);
      return () => {
        isMounted = false;
      };
    }

    setSelectedDayTraces(null);
    getFocusMuseumDayTraces(selectedDate)
      .then((traces) => {
        if (isMounted) {
          setSelectedDayTraces(traces);
        }
      })
      .catch((error) => {
        console.error("[DataCenterScreen] load selected day traces failed:", error);
        if (isMounted) {
          setSelectedDayTraces({ date: selectedDate, entities: [], thoughts: [], actionMoments: [] });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedDate]);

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
        <Text style={[styles.headerTitle, { color: colors.primaryText }]}>
          {focusMuseumOnly
            ? t("settings.items.focusMuseum", "专注馆")
            : t("settings.items.review", "回望")}
        </Text>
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
            entityMuseumStats={entityMuseumStats}
            reviewMuseumStats={reviewMuseumStats}
            selectedDate={selectedDate}
            selectedDayTraces={selectedDayTraces}
            onSelectDate={setSelectedDate}
            rangeOptions={rangeOptions}
            activeRangeId={rangeId}
            onRangeChange={setRangeId}
            accentColor={accentColor}
            lineColor={lineColor}
            showReviewMuseumCard={!focusMuseumOnly}
          />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}
