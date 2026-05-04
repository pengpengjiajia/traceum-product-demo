import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import FocusTrendChart from "./FocusTrendChart";
import ReviewEntitySection from "./ReviewEntitySection";
import {
  collectConnections,
  formatFocusMinutes,
  getDateMeta,
  mergeReviewDays,
} from "./ReviewTimeline.utils";
import {
  buildPlanningProgress,
  buildRangeHighlights,
  buildTextRecords,
  countUniqueConnections,
  flattenTextRecords,
  getMomentMeta,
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

const JourneySubsection = ({ title, meta, children, colors }) => {
  if (!children || React.Children.count(children) === 0) return null;

  return (
    <View style={localStyles.subsection}>
      <View style={localStyles.subsectionHeader}>
        <Text style={[localStyles.subsectionTitle, { color: colors.primaryText }]}>{title}</Text>
        {meta ? (
          <Text style={[localStyles.subsectionMeta, { color: colors.secondaryText }]} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
};

const RangeDigest = ({ highlights, metrics, colors, accentColor, lineColor }) => {
  const visible = metrics.filter((metric) => metric.value);
  if (!highlights.length && !visible.length) return null;

  return (
    <View style={[localStyles.digestPanel, { borderTopColor: lineColor }]}>
      {highlights.length ? (
        <View style={localStyles.highlightGrid}>
          {highlights.map((item) => (
            <View
              key={`${item.value}-${item.label}`}
              style={[
                localStyles.highlightToken,
                { backgroundColor: colors.background, borderColor: lineColor },
              ]}
            >
              <Text style={[localStyles.highlightValue, { color: colors.primaryText }]} numberOfLines={1}>
                {item.value}
              </Text>
              <Text style={[localStyles.highlightLabel, { color: colors.secondaryText }]} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {visible.length ? (
        <View
          style={[
            localStyles.metricStrip,
            highlights.length && {
              borderTopColor: lineColor,
              borderTopWidth: StyleSheet.hairlineWidth,
              paddingTop: 12,
            },
          ]}
        >
          {visible.map((metric) => (
            <View key={metric.label} style={localStyles.metricItem}>
              <Text style={[localStyles.metricValue, { color: accentColor }]}>{metric.value}</Text>
              <Text style={[localStyles.metricLabel, { color: colors.secondaryText }]}>{metric.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
};

const TextPillRow = ({ values, colors, lineColor }) => {
  const visible = (values || []).filter(Boolean).slice(0, 4);
  if (!visible.length) return null;

  return (
    <View style={localStyles.textPillRow}>
      {visible.map((value, index) => (
        <View
          key={`${value}-${index}`}
          style={[
            localStyles.textPill,
            { backgroundColor: colors.background, borderColor: lineColor },
          ]}
        >
          <Text style={[localStyles.textPillText, { color: colors.secondaryText }]} numberOfLines={1}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
};

const ProgressSignal = ({ plans, colors, accentColor, lineColor }) => {
  const visible = (plans || []).slice(0, 3);
  if (!visible.length) return null;

  return (
    <View style={[localStyles.listPanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
      {visible.map((plan, index) => {
        const meta = [
          formatFocusMinutes(plan.minutes),
          plan.sessionCount ? `${plan.sessionCount} 次行动` : null,
          plan.goalTitle,
        ]
          .filter(Boolean)
          .join(" · ");

        return (
          <View
            key={`${plan.type}-${plan.id}`}
            style={[
              localStyles.progressRow,
              index < visible.length - 1 && {
                borderBottomColor: lineColor,
                borderBottomWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            <View style={localStyles.progressHeader}>
              <Text style={[localStyles.progressTitle, { color: colors.primaryText }]} numberOfLines={1}>
                {plan.title}
              </Text>
              {meta ? (
                <Text style={[localStyles.progressMeta, { color: accentColor }]} numberOfLines={1}>
                  {meta}
                </Text>
              ) : null}
            </View>
            <TextPillRow
              values={[
                ...(plan.actions || []),
                ...(plan.items || []),
                ...(plan.thoughts || []),
              ]}
              colors={colors}
              lineColor={lineColor}
            />
          </View>
        );
      })}
    </View>
  );
};

const EmergingTextSignal = ({ records, colors, lineColor, navigation }) => {
  const visible = (records || []).slice(0, 3);
  if (!visible.length) return null;

  return (
    <View style={[localStyles.listPanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
      <View style={localStyles.recordList}>
        {visible.map((entry) => renderTextRecord(entry, colors, lineColor, navigation))}
      </View>
    </View>
  );
};

const SignalGroup = ({ title, children, colors }) => {
  if (!children || React.Children.count(children) === 0) return null;

  return (
    <View style={localStyles.signalGroup}>
      <Text style={[localStyles.signalTitle, { color: colors.primaryText }]}>{title}</Text>
      {children}
    </View>
  );
};

const SignalsBlock = ({
  plans,
  entityReview,
  records,
  colors,
  accentColor,
  lineColor,
  navigation,
}) => {
  const hasPlans = Boolean((plans || []).length);
  const hasEntities = Boolean(
    (entityReview?.createdItems || []).length || (entityReview?.touchedItems || []).length,
  );
  const hasRecords = Boolean((records || []).length);

  if (!hasPlans && !hasEntities && !hasRecords) return null;

  return (
    <JourneySubsection title="本段线索" colors={colors}>
      <View style={localStyles.signalStack}>
        {hasPlans ? (
          <SignalGroup title="推进" colors={colors}>
            <ProgressSignal
              plans={plans}
              colors={colors}
              accentColor={accentColor}
              lineColor={lineColor}
            />
          </SignalGroup>
        ) : null}

        {hasEntities ? (
          <SignalGroup title="照面" colors={colors}>
            <ReviewEntitySection
              entityReview={entityReview}
              colors={colors}
              accentColor={accentColor}
              lineColor={lineColor}
              navigation={navigation}
              showHeader={false}
              embedded
            />
          </SignalGroup>
        ) : null}

        {hasRecords ? (
          <SignalGroup title="浮现" colors={colors}>
            <EmergingTextSignal
              records={records}
              colors={colors}
              lineColor={lineColor}
              navigation={navigation}
            />
          </SignalGroup>
        ) : null}
      </View>
    </JourneySubsection>
  );
};

const SpaceEntryRow = ({ entry, colors, accentColor, lineColor, isLast }) => (
  <Bounceable
    scaleTo={0.97}
    onPress={entry.onPress}
    style={[
      localStyles.spaceRow,
      !isLast && { borderBottomColor: lineColor, borderBottomWidth: StyleSheet.hairlineWidth },
    ]}
  >
    <Ionicons name={entry.icon} size={20} color={colors.secondaryText} />
    <View style={localStyles.spaceTextBlock}>
      <Text style={[localStyles.spaceTitle, { color: colors.primaryText }]}>{entry.title}</Text>
      <Text style={[localStyles.spaceSubtitle, { color: colors.secondaryText }]} numberOfLines={1}>
        {entry.subtitle}
      </Text>
    </View>
    <Ionicons name="chevron-forward" size={17} color={accentColor} />
  </Bounceable>
);

const CompleteSpaceSection = ({ colors, accentColor, lineColor, navigation, museumCount }) => {
  const entries = [
    {
      key: "planning",
      title: "规划全景",
      subtitle: "目标、项目与行动",
      icon: "flag-outline",
      onPress: () => navigation?.navigate("PlanPanorama"),
    },
    {
      key: "warehouse",
      title: "实体仓库",
      subtitle: "所有仍在照面的实体",
      icon: "cube-outline",
      onPress: () => navigation?.navigate("Main", { screen: "Warehouse" }),
    },
    {
      key: "museum",
      title: "旧物博物馆",
      subtitle: museumCount > 0 ? `${museumCount} 件馆藏` : "告别档案",
      icon: "archive-outline",
      onPress: () => navigation?.navigate("Museum"),
    },
    {
      key: "thoughts",
      title: "想法",
      subtitle: "想法、日记与此刻",
      icon: "bulb-outline",
      onPress: () => navigation?.navigate("Main", { screen: "Thoughts" }),
    },
  ];

  return (
    <JourneySection title="完整空间" colors={colors}>
      <View style={[localStyles.spacePanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
        {entries.map((entry, index) => (
          <SpaceEntryRow
            key={entry.key}
            entry={entry}
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
            isLast={index === entries.length - 1}
          />
        ))}
      </View>
    </JourneySection>
  );
};

const DailyJournalSection = ({
  selectedDay,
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
  const trend = focusReview?.dailyTrend || [];
  const hasTimeLens = trend.length > 0 || Boolean(rangeOptions?.length);
  const rangeStats = useMemo(() => summarizeRange(days, entityReview), [days, entityReview]);
  const plans = useMemo(() => buildPlanningProgress(days), [days]);
  const textRecords = useMemo(() => flattenTextRecords(days), [days]);
  const connectionCount = useMemo(() => countUniqueConnections(days), [days]);
  const selectedDayHasSignal = hasDaySignal(selectedDay);
  const rangeHighlights = useMemo(
    () =>
      buildRangeHighlights({
        stats: rangeStats,
        plans,
        entityReview,
        connectionCount,
      }),
    [connectionCount, entityReview, plans, rangeStats],
  );

  const metrics = [
    { label: "行动", value: rangeStats.sessionCount ? `${rangeStats.sessionCount}` : null },
    { label: "记录", value: rangeStats.recordCount ? `${rangeStats.recordCount}` : null },
    { label: "实体", value: rangeStats.entityCount ? `${rangeStats.entityCount}` : null },
  ];

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <JourneySection title="最近回望" colors={colors}>
        <View style={localStyles.recentStack}>
          <View style={localStyles.topArea}>
            {hasTimeLens ? (
              <View style={[localStyles.softPanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
                <FocusTrendChart
                  data={trend}
                  selectedDate={selectedDay?.date}
                  onSelectDate={onSelectDate}
                  colors={colors}
                  accentColor={accentColor}
                  lineColor={lineColor}
                  rangeOptions={rangeOptions}
                  activeRangeId={activeRangeId}
                  onRangeChange={onRangeChange}
                />
                <RangeDigest
                  highlights={rangeHighlights}
                  metrics={metrics}
                  colors={colors}
                  accentColor={accentColor}
                  lineColor={lineColor}
                />
              </View>
            ) : null}
          </View>

          <SignalsBlock
            plans={plans}
            entityReview={entityReview}
            records={textRecords}
            colors={colors}
            accentColor={accentColor}
            lineColor={lineColor}
            navigation={navigation}
          />

          {selectedDayHasSignal ? (
            <JourneySubsection title="每日证据" meta={selectedMeta.label} colors={colors}>
              <DailyJournalSection
                selectedDay={selectedDay}
                colors={colors}
                accentColor={accentColor}
                lineColor={lineColor}
                navigation={navigation}
              />
            </JourneySubsection>
          ) : null}
        </View>
      </JourneySection>

      <CompleteSpaceSection
        colors={colors}
        accentColor={accentColor}
        lineColor={lineColor}
        navigation={navigation}
        museumCount={entityReview?.museumCount || 0}
      />

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  recentStack: {
    gap: 22,
  },
  topArea: {
    gap: 14,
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
  subsection: {
    gap: 12,
  },
  subsectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  subsectionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  subsectionMeta: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  digestPanel: {
    gap: 12,
    marginTop: 2,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  highlightGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  highlightToken: {
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 48,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: "center",
  },
  highlightValue: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "600",
  },
  highlightLabel: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
  },
  metricStrip: {
    flexDirection: "row",
    gap: 12,
  },
  metricItem: {
    flex: 1,
  },
  metricValue: {
    fontSize: 16,
    lineHeight: 20,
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
  listPanel: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  signalStack: {
    gap: 18,
  },
  signalGroup: {
    gap: 10,
  },
  signalTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  progressRow: {
    gap: 8,
    paddingVertical: 12,
  },
  progressHeader: {
    gap: 4,
  },
  progressTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  progressMeta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  textPillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  textPill: {
    maxWidth: "100%",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  textPillText: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "500",
  },
  recordList: {
    gap: 14,
    paddingVertical: 12,
  },
  dailyPanel: {
    borderRadius: 20,
    padding: 18,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  spacePanel: {
    borderRadius: 20,
    paddingHorizontal: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  spaceRow: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  spaceTextBlock: {
    flex: 1,
    gap: 2,
  },
  spaceTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  spaceSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  footerSpace: {
    height: 40,
  },
});
