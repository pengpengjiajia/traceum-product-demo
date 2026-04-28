import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import FocusTrendChart from "./FocusTrendChart";
import ReviewEntitySection from "./ReviewEntitySection";
import ReviewRangeSelector from "./ReviewRangeSelector";
import {
  collectConnections,
  getDateMeta,
  mergeReviewDays,
} from "./ReviewTimeline.utils";
import {
  ConnectionChips,
  DaySummary,
  FocusSessionRow,
  ItemTouchRow,
  SectionBlock,
  TextRecordRow,
} from "./ReviewDaySections";

const buildTextRecords = (day) =>
  [
    ...(day?.moments || []),
    ...(day?.diaries || []),
    ...(day?.thoughts || []),
  ].slice(0, 8);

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
        meta={entry.timePoint}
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
  const trendHasFocus = (focusReview?.dailyTrend || []).some(
    (day) => (day.minutes || 0) > 0,
  );
  const connections = selectedDay ? collectConnections(selectedDay) : [];
  const textRecords = buildTextRecords(selectedDay);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {rangeOptions?.length ? (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <ReviewRangeSelector
            options={rangeOptions}
            activeId={activeRangeId}
            onChange={onRangeChange}
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
          />
        </View>
      ) : null}

      {trendHasFocus ? (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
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

      {entityReview ? (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
          <ReviewEntitySection
            entityReview={entityReview}
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
            navigation={navigation}
          />
        </View>
      ) : null}

      {selectedDay ? (
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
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
      ) : null}

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  dayHeader: {
    marginBottom: 14,
  },
  dayTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  footerSpace: {
    height: 40,
  },
});
