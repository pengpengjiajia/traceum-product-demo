/**
 * EnergyArcDetailScreen — 时间河流详情页
 *
 * 语义：不是统计仪表盘，而是「过去时间的回放」。
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import EnergyArcTimeline from "@features/Schedule/components/energy-arc-detail/EnergyArcTimeline";
import {
  HISTORY_DAYS,
  RIVER_COLOR,
  aggregateFocusDaily,
  aggregateLifeTextureDaily,
  aggregateStreamDaily,
  aggregateTextureStreamDaily,
  buildDateWindow,
  buildTimelineDays,
  mergeTextureRows,
} from "@features/Schedule/components/energy-arc-detail/energyArcTimelineData";
import TimeRiver from "@shared/components/charts/TimeRiver";
import EmptyStateBlock from "@shared/components/ui/EmptyStateBlock";
import {
  getFocusSessionsByRange,
  getMomentsByRange,
} from "@shared/database";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";

import { getEnergyArcDetailStyles } from "./EnergyArcDetailScreen.styles";

export default function EnergyArcDetailScreen({ route }) {
  const {
    streamDailyData = [],
    focusDailyData = [],
    moodDailyData = [],
    lifeTextureData = [],
    lifeTextureDetailedData = [],
  } = route.params || {};
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const ac = useAdaptiveColors("schedule");
  const styles = useMemo(() => getEnergyArcDetailStyles(ac), [ac]);
  const scrollViewRef = useRef(null);
  const dateWindow = useMemo(() => buildDateWindow(HISTORY_DAYS), []);
  const [history, setHistory] = useState({
    loading: true,
    focusSessions: [],
    moments: [],
  });

  useEffect(() => {
    let alive = true;

    const loadHistory = async () => {
      setHistory((prev) => ({ ...prev, loading: true }));
      const [focusSessions, moments] = await Promise.all([
        getFocusSessionsByRange(dateWindow.startDate, dateWindow.endDate),
        getMomentsByRange(dateWindow.startDate, dateWindow.endDate),
      ]);

      if (!alive) return;
      setHistory({
        loading: false,
        focusSessions,
        moments,
      });
    };

    loadHistory();

    return () => {
      alive = false;
    };
  }, [dateWindow.endDate, dateWindow.startDate]);

  const fallbackFocusDailyData = useMemo(
    () => aggregateFocusDaily(history.focusSessions),
    [history.focusSessions],
  );
  const fallbackStreamDailyData = useMemo(
    () => aggregateStreamDaily(history.focusSessions),
    [history.focusSessions],
  );
  const chartTextureDetailedData = useMemo(
    () => mergeTextureRows(lifeTextureDetailedData, history.moments),
    [history.moments, lifeTextureDetailedData],
  );
  const textureStreamDailyData = useMemo(
    () => aggregateTextureStreamDaily(chartTextureDetailedData),
    [chartTextureDetailedData],
  );
  const chartFocusDailyData = focusDailyData.length > 0 ? focusDailyData : fallbackFocusDailyData;
  const actionStreamDailyData =
    streamDailyData.length > 0 ? streamDailyData : fallbackStreamDailyData;
  const isRecordOnlyRiver =
    actionStreamDailyData.length === 0 && textureStreamDailyData.length > 0;
  const chartStreamDailyData = isRecordOnlyRiver
    ? textureStreamDailyData
    : actionStreamDailyData;
  const fallbackLifeTextureData = useMemo(
    () => aggregateLifeTextureDaily(chartTextureDetailedData),
    [chartTextureDetailedData],
  );
  const chartLifeTextureData =
    lifeTextureData.length > 0 ? lifeTextureData : fallbackLifeTextureData;

  const hasOverviewData = useMemo(() => {
    const hasFocus = chartFocusDailyData.some((day) => (day.minutes || 0) > 0);
    return hasFocus || chartTextureDetailedData.length > 0;
  }, [chartFocusDailyData, chartTextureDetailedData.length]);

  const timelineDays = useMemo(() => {
    return buildTimelineDays({
      focusSessions: history.focusSessions,
      moments: history.moments,
      textureRows: lifeTextureDetailedData,
    });
  }, [history.focusSessions, history.moments, lifeTextureDetailedData]);

  const summaryText = useMemo(() => {
    const recordCount = timelineDays.reduce(
      (sum, day) => sum + day.entries.filter((entry) => entry.type !== "action").length,
      0,
    );
    const actionCount = history.focusSessions.length;

    if (actionCount === 0 && recordCount === 0) return "等待第一滴水";
    return `${actionCount} 条行动 · ${recordCount} 条记录`;
  }, [history.focusSessions.length, timelineDays]);

  const handleScrollLock = useCallback((locked) => {
    scrollViewRef.current?.setNativeProps({ scrollEnabled: !locked });
  }, []);

  const openBioEntry = useCallback(
    (entry) => {
      if (!entry?.id || entry.type === "action") return;
      navigation?.navigate("BioDetail", {
        bioItem: {
          id: entry.id,
          title: entry.title,
          date: entry.date,
          source: entry.source,
        },
        onSave: null,
        onDelete: null,
      });
    },
    [navigation],
  );

  const handlePearlPress = useCallback(
    (pearl) => {
      if (!pearl?.id) return;
      navigation?.navigate("BioDetail", {
        bioItem: {
          id: pearl.id,
          title: pearl.title,
          date: pearl.date,
          source: pearl.source,
        },
        onSave: null,
        onDelete: null,
      });
    },
    [navigation],
  );

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <OverviewCard
          styles={styles}
          hasOverviewData={hasOverviewData}
          isRecordOnlyRiver={isRecordOnlyRiver}
          chartStreamDailyData={chartStreamDailyData}
          chartFocusDailyData={chartFocusDailyData}
          moodDailyData={moodDailyData}
          lifeTextureData={chartLifeTextureData}
          lifeTextureDetailedData={chartTextureDetailedData}
          onScrollLock={handleScrollLock}
          onPearlPress={handlePearlPress}
        />

        <EnergyArcTimeline
          timelineDays={timelineDays}
          loading={history.loading}
          summaryText={summaryText}
          onOpenEntry={openBioEntry}
          styles={styles}
          ac={ac}
        />

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

function OverviewCard({
  styles,
  hasOverviewData,
  isRecordOnlyRiver,
  chartStreamDailyData,
  chartFocusDailyData,
  moodDailyData,
  lifeTextureData,
  lifeTextureDetailedData,
  onScrollLock,
  onPearlPress,
}) {
  return (
    <View style={styles.overviewCard}>
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleRow}>
          <Ionicons
            name="pulse"
            size={15}
            color={RIVER_COLOR}
            style={styles.headerIcon}
          />
          <Text style={styles.cardTitle}>流动概览</Text>
        </View>
        <Text style={styles.cardMeta}>近 {HISTORY_DAYS} 天</Text>
      </View>

      <Text style={styles.cardSubtitle}>
        {hasOverviewData
          ? isRecordOnlyRiver
            ? "记录形成河道，空白的时间也会自然流过。"
            : "行动形成河道，想法、日记和此刻沉淀成水滴。"
          : "完成行动或记录想法后，这里会开始有形。"}
      </Text>

      {hasOverviewData ? (
        <TimeRiver
          weekNav={false}
          days={HISTORY_DAYS}
          streamData={chartStreamDailyData}
          focusDailyData={chartFocusDailyData}
          moodDailyData={moodDailyData}
          lifeTextureData={lifeTextureData}
          textureDetailedData={lifeTextureDetailedData}
          height={118}
          compact={false}
          onScrollLock={onScrollLock}
          onPearlPress={onPearlPress}
          showMetricLabels={!isRecordOnlyRiver}
        />
      ) : (
        <View style={styles.emptyOverview}>
          <EmptyStateBlock
            icon="water-outline"
            iconSize={26}
            iconColor={RIVER_COLOR}
            title="等待第一滴水"
            hint="过去 30 天有行动、想法、日记或此刻时，会在这里形成时间河流。"
            style={styles.emptyBlock}
            titleStyle={styles.emptyTitle}
            hintStyle={styles.emptyHint}
          />
        </View>
      )}
    </View>
  );
}
