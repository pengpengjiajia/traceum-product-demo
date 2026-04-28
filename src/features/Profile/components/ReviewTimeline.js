import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import FocusTrendChart from "./FocusTrendChart";
import ReviewEntitySection from "./ReviewEntitySection";
import ReviewRangeSelector from "./ReviewRangeSelector";
import {
  collectConnections,
  formatFocusMinutes,
  getDateMeta,
  mergeReviewDays,
} from "./ReviewTimeline.utils";
import {
  buildNarrative,
  buildPlanningProgress,
  buildTextRecords,
  countUniqueConnections,
  getMomentMeta,
  getRangeLabel,
  hasDaySignal,
  summarizeRange,
} from "./ReviewTimeline.model";
import {
  ConnectionChips,
  DaySummary,
  FocusSessionRow,
  ItemTouchRow,
  SectionBlock,
  TextRecordRow,
} from "./ReviewDaySections";

const renderTextRecord = (entry, colors, lineColor, navigation) => {
  if (entry.timePoint) {
    return (
      <TextRecordRow
        key={`moment-${entry.id}`}
        entry={entry}
        fallbackTitle="此刻"
        icon="ellipse-outline"
        colors={colors}
        lineColor={lineColor}
        navigation={navigation}
        meta={getMomentMeta(entry)}
      />
    );
  }

  const isDiary = entry.kind === "diary";
  return (
    <TextRecordRow
      key={`${entry.kind}-${entry.id}`}
      entry={entry}
      fallbackTitle={isDiary ? "日记" : "想法"}
      icon={isDiary ? "book-outline" : "bulb-outline"}
      colors={colors}
      lineColor={lineColor}
      navigation={navigation}
    />
  );
};


const JourneySection = ({ title, meta, children, colors, style }) => {
  if (!children || React.Children.count(children) === 0) return null;
  return (
    <View style={[localStyles.section, style]}>
      <View style={localStyles.sectionHeader}>
        <Text style={[localStyles.sectionTitle, { color: colors.primaryText }]}>{title}</Text>
        {meta ? (
          <Text style={[localStyles.sectionMeta, { color: colors.secondaryText }]} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
};

const MetricRail = ({ metrics, colors, accentColor, lineColor }) => {
  const visible = metrics.filter((metric) => metric.value);
  if (!visible.length) return null;

  return (
    <View style={[localStyles.metricRail, { borderTopColor: lineColor }]}>
      {visible.map((metric) => (
        <View key={metric.label} style={localStyles.metricItem}>
          <Text style={[localStyles.metricValue, { color: accentColor }]}>{metric.value}</Text>
          <Text style={[localStyles.metricLabel, { color: colors.secondaryText }]}>{metric.label}</Text>
        </View>
      ))}
    </View>
  );
};

const RangeStory = ({ lines, metrics, colors, accentColor, lineColor }) => {
  if (!lines.length && !metrics.some((metric) => metric.value)) return null;

  return (
    <View
      style={[
        localStyles.storyPanel,
        { backgroundColor: colors.card, shadowColor: colors.primaryText },
      ]}
    >
      {lines.map((line, index) => (
        <Text
          key={`${line}-${index}`}
          style={[localStyles.storyLine, { color: colors.primaryText }]}
        >
          {line}
        </Text>
      ))}
      <MetricRail metrics={metrics} colors={colors} accentColor={accentColor} lineColor={lineColor} />
    </View>
  );
};

const DailyJournalSection = ({
  selectedDay,
  selectedMeta,
  colors,
  accentColor,
  lineColor,
  navigation,
}) => {
  if (!hasDaySignal(selectedDay)) return null;
  const connections = collectConnections(selectedDay);
  const textRecords = buildTextRecords(selectedDay);

  return (
    <View style={[localStyles.dailyPanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
      <View style={localStyles.dayHeader}>
        <Text style={[localStyles.dayTitle, { color: colors.primaryText }]}>
          {selectedMeta.label}
        </Text>
      </View>

      <DaySummary day={selectedDay} colors={colors} accentColor={accentColor} />

      <SectionBlock title="做过" colors={colors}>
        {selectedDay.sessions?.length
          ? selectedDay.sessions.map((session) => (
              <FocusSessionRow
                key={session.id}
                session={session}
                colors={colors}
                accentColor={accentColor}
                lineColor={lineColor}
              />
            ))
          : null}
      </SectionBlock>

      <SectionBlock title="想过" colors={colors}>
        {textRecords.length
          ? textRecords.map((entry) =>
              renderTextRecord(entry, colors, lineColor, navigation),
            )
          : null}
      </SectionBlock>

      <SectionBlock title="照面" colors={colors}>
        {selectedDay.itemTouches?.length
          ? selectedDay.itemTouches.slice(0, 8).map((touch) => (
              <ItemTouchRow
                key={touch.id}
                touch={touch}
                colors={colors}
                lineColor={lineColor}
              />
            ))
          : null}
      </SectionBlock>

      <SectionBlock title="连接" colors={colors}>
        {connections.length ? (
          <ConnectionChips
            connections={connections}
            colors={colors}
            lineColor={lineColor}
          />
        ) : null}
      </SectionBlock>
    </View>
  );
};

export default function ReviewTimeline({
  styles,
  colors,
  navigation,
  focusReview,
  reviewTimeline,
  entityReview,
  selectedDate,
  onSelectDate,
  rangeOptions,
  activeRangeId,
  onRangeChange,
  accentColor,
  lineColor,
}) {
  const days = useMemo(
    () => mergeReviewDays(focusReview, reviewTimeline),
    [focusReview, reviewTimeline],
  );
  const selectedDay =
    days.find((day) => day.date === selectedDate) || days[days.length - 1] || null;
  const selectedMeta = getDateMeta(selectedDay?.date);
  const rangeLabel = getRangeLabel(rangeOptions, activeRangeId);
  const trendHasFocus = (focusReview?.dailyTrend || []).some(
    (day) => (day.minutes || 0) > 0,
  );
  const rangeStats = useMemo(() => summarizeRange(days, entityReview), [days, entityReview]);
  const plans = useMemo(() => buildPlanningProgress(days), [days]);
  const connectionCount = useMemo(() => countUniqueConnections(days), [days]);
  const selectedDayHasSignal = hasDaySignal(selectedDay);
  const narrative = useMemo(
    () =>
      buildNarrative({
        rangeLabel,
        stats: rangeStats,
        plans,
        entityReview,
        textCount: rangeStats.recordCount,
        connectionCount,
      }),
    [connectionCount, entityReview, plans, rangeLabel, rangeStats],
  );

  const metrics = [
    { label: "专注", value: formatFocusMinutes(rangeStats.totalMinutes) },
    { label: "行动", value: rangeStats.sessionCount ? `${rangeStats.sessionCount}` : null },
    { label: "记录", value: rangeStats.recordCount ? `${rangeStats.recordCount}` : null },
    { label: "实体", value: rangeStats.entityCount ? `${rangeStats.entityCount}` : null },
  ];

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={localStyles.topArea}>
        {rangeOptions?.length ? (
          <ReviewRangeSelector
            options={rangeOptions}
            activeId={activeRangeId}
            onChange={onRangeChange}
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
          />
        ) : null}

        <RangeStory
          lines={narrative}
          metrics={metrics}
          colors={colors}
          accentColor={accentColor}
          lineColor={lineColor}
        />
      </View>

      {entityReview ? (
        <ReviewEntitySection
          entityReview={entityReview}
          colors={colors}
          accentColor={accentColor}
          lineColor={lineColor}
          navigation={navigation}
        />
      ) : null}

      {trendHasFocus || selectedDayHasSignal ? (
        <JourneySection title="时间游记" meta={selectedMeta.label} colors={colors}>
          <View style={localStyles.journalStack}>
            {trendHasFocus ? (
              <View style={[localStyles.softPanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
                <FocusTrendChart
                  data={focusReview.dailyTrend}
                  selectedDate={selectedDay?.date}
                  onSelectDate={onSelectDate}
                  colors={colors}
                  accentColor={accentColor}
                  lineColor={lineColor}
                />
              </View>
            ) : null}
            {selectedDayHasSignal ? (
              <DailyJournalSection
                selectedDay={selectedDay}
                selectedMeta={selectedMeta}
                colors={colors}
                accentColor={accentColor}
                lineColor={lineColor}
                navigation={navigation}
              />
            ) : null}
          </View>
        </JourneySection>
      ) : null}

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  topArea: {
    gap: 14,
    marginBottom: 24,
  },
  section: {
    marginBottom: 26,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: "600",
  },
  sectionMeta: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  storyPanel: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 8,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  storyLine: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "500",
  },
  metricRail: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  metricItem: {
    flex: 1,
  },
  metricValue: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "600",
  },
  metricLabel: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
  },
  softPanel: {
    borderRadius: 20,
    padding: 16,
    gap: 14,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  journalStack: {
    gap: 10,
  },
  dailyPanel: {
    borderRadius: 20,
    padding: 18,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  dayHeader: {
    marginBottom: 12,
  },
  dayTitle: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: "600",
  },
  footerSpace: {
    height: 40,
  },
});
