import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import FocusTrendChart from "./FocusTrendChart";
import { buildReviewNewArrivals } from "./ReviewTimeline.model";
import { mergeReviewDays } from "./ReviewTimeline.utils";

const MAX_GROUP_ROWS = 3;

const ARRIVAL_GROUP_CONFIG = {
  thoughts: { title: "新想法" },
  piles: { title: "新想法堆" },
  entities: { title: "新实体" },
};

const NewArrivalChip = ({ item, colors, lineColor, emphasized = false }) => (
  <View
    style={[
      localStyles.arrivalChip,
      emphasized && localStyles.arrivalChipEmphasized,
      {
        backgroundColor: emphasized ? colors.backgroundSecondary || colors.background : colors.background,
        borderColor: lineColor,
      },
    ]}
  >
    <Text
      style={[
        emphasized ? localStyles.arrivalChipTextEmphasized : localStyles.arrivalChipText,
        { color: emphasized ? colors.primaryText : colors.secondaryText },
      ]}
      numberOfLines={1}
    >
      {item.title}
    </Text>
  </View>
);

const MoreChip = ({ count, colors, lineColor }) => (
  <View
    style={[
      localStyles.arrivalChip,
      {
        backgroundColor: colors.background,
        borderColor: lineColor,
      },
    ]}
  >
    <Text style={[localStyles.arrivalChipText, { color: colors.secondaryText }]}>
      +{count}
    </Text>
  </View>
);

const NewArrivalGroup = ({ group, colors, lineColor, isLast }) => {
  const { title, items } = group;
  if (!items?.length) return null;
  const visibleItems = items.slice(0, MAX_GROUP_ROWS);
  const hiddenCount = Math.max(items.length - visibleItems.length, 0);

  return (
    <View
      style={[
        localStyles.arrivalGroup,
        !isLast && {
          borderBottomColor: lineColor,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={localStyles.arrivalGroupLabel}>
        <Text style={[localStyles.arrivalGroupTitle, { color: colors.primaryText }]} numberOfLines={1}>
          {title}
        </Text>
        <View
          style={[
            localStyles.arrivalCountPill,
            {
              backgroundColor: colors.backgroundSecondary || colors.background,
              borderColor: lineColor,
            },
          ]}
        >
          <Text style={[localStyles.arrivalGroupCount, { color: colors.secondaryText }]}>
            {items.length}
          </Text>
        </View>
      </View>
      <View style={localStyles.arrivalChipWrap}>
        {visibleItems.map((item, index) => (
          <NewArrivalChip
            key={`${item.id || item.title}-${index}`}
            item={item}
            colors={colors}
            lineColor={lineColor}
          />
        ))}
        {hiddenCount > 0 ? (
          <MoreChip count={hiddenCount} colors={colors} lineColor={lineColor} />
        ) : null}
      </View>
    </View>
  );
};

const NewArrivalsCard = ({ arrivals, colors, lineColor }) => {
  const groups = [
    { key: "thoughts", ...ARRIVAL_GROUP_CONFIG.thoughts, items: arrivals?.thoughts || [] },
    { key: "piles", ...ARRIVAL_GROUP_CONFIG.piles, items: arrivals?.piles || [] },
    { key: "entities", ...ARRIVAL_GROUP_CONFIG.entities, items: arrivals?.entities || [] },
  ].filter((group) => group.items.length > 0);

  if (!groups.length) return null;

  return (
    <View style={[localStyles.arrivalsCard, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
      <View style={localStyles.arrivalsHeader}>
        <Text style={[localStyles.arrivalsTitle, { color: colors.primaryText }]}>新出现</Text>
      </View>
      <View style={localStyles.arrivalBody}>
        {groups.map((group, index) => (
          <NewArrivalGroup
            key={group.key}
            group={group}
            colors={colors}
            lineColor={lineColor}
            isLast={index === groups.length - 1}
          />
        ))}
      </View>
    </View>
  );
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) return "价值档案";
  if (amount >= 10000) {
    const valueInWan = amount / 10000;
    const precision = valueInWan >= 10 ? 0 : 1;
    return `约 ¥${valueInWan.toFixed(precision)} 万`;
  }
  return `约 ¥${Math.round(amount).toLocaleString("zh-CN")}`;
};

const formatDailyCurrency = (value) => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) return "价值档案";
  if (amount >= 10000) return `${formatCurrency(amount).replace("约 ", "")}/天`;
  if (amount >= 100) return `¥${Math.round(amount).toLocaleString("zh-CN")}/天`;
  return `¥${amount.toFixed(amount >= 10 ? 1 : 2)}/天`;
};

const ReviewMuseumEntryRow = ({
  colors,
  lineColor,
  icon,
  title,
  subtitle,
  onPress,
  isLast = false,
}) => (
  <Bounceable scaleTo={0.98} onPress={onPress} style={localStyles.reviewMuseumRow}>
    <View
      style={[
        localStyles.reviewMuseumText,
        !isLast && {
          borderBottomColor: lineColor,
          borderBottomWidth: StyleSheet.hairlineWidth,
        },
      ]}
    >
      <View style={localStyles.reviewMuseumTitleRow}>
        <Ionicons name={icon} size={18} color={colors.secondaryText} />
        <View style={localStyles.reviewMuseumTitleBlock}>
          <Text style={[localStyles.reviewMuseumTitle, { color: colors.primaryText }]}>{title}</Text>
          <Text style={[localStyles.reviewMuseumSubtitle, { color: colors.secondaryText }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={17} color={colors.secondaryText} />
    </View>
  </Bounceable>
);

const ReviewMuseumCard = ({
  colors,
  lineColor,
  navigation,
  iteratedThoughtCount,
  thoughtIterationCount,
  overduePlanningCount,
  museumCount,
  valueMuseumCount,
  valueMuseumDailyTotal,
}) => (
  <View
    style={[
      localStyles.reviewMuseumCard,
      { backgroundColor: colors.card, shadowColor: colors.primaryText },
    ]}
  >
    <View style={localStyles.reviewMuseumHeader}>
      <Text style={[localStyles.reviewMuseumHeaderTitle, { color: colors.primaryText }]}>回望馆</Text>
    </View>
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="bulb-outline"
      title="想法馆"
      subtitle={
        iteratedThoughtCount > 0
          ? `${iteratedThoughtCount} 条想法 · ${thoughtIterationCount || 0} 次迭代`
          : "迭代档案"
      }
      onPress={() => navigation?.navigate("ReviewThoughtMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="flag-outline"
      title="规划馆"
      subtitle={overduePlanningCount > 0 ? `${overduePlanningCount} 个逾期规划` : "时间档案"}
      onPress={() => navigation?.navigate("ReviewPlanningMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="pricetag-outline"
      title="实体价值馆"
      subtitle={
        valueMuseumCount > 0
          ? `${valueMuseumCount} 件记录 · ${formatDailyCurrency(valueMuseumDailyTotal)}`
          : "价值档案"
      }
      onPress={() => navigation?.navigate("EntityValueMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="archive-outline"
      title="旧物博物馆"
      subtitle={museumCount > 0 ? `${museumCount} 件馆藏` : "告别档案"}
      onPress={() => navigation?.navigate("Museum")}
      isLast
    />
  </View>
);

export default function ReviewTimeline({
  styles,
  colors,
  navigation,
  focusReview,
  reviewTimeline,
  entityReview,
  reviewMuseumStats,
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
  const trend = focusReview?.dailyTrend || [];
  const hasTimeLens = trend.length > 0 || Boolean(rangeOptions?.length);
  const arrivals = useMemo(
    () =>
      buildReviewNewArrivals({
        createdThoughts: reviewTimeline?.createdThoughts || [],
        createdPiles: reviewTimeline?.createdPiles || [],
        entityReview,
      }),
    [entityReview, reviewTimeline?.createdPiles, reviewTimeline?.createdThoughts],
  );

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={localStyles.pageStack}>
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
          </View>
        ) : null}

        <NewArrivalsCard
          arrivals={arrivals}
          colors={colors}
          lineColor={lineColor}
        />

        <ReviewMuseumCard
          colors={colors}
          lineColor={lineColor}
          navigation={navigation}
          iteratedThoughtCount={reviewMuseumStats?.iteratedThoughtCount || 0}
          thoughtIterationCount={reviewMuseumStats?.thoughtIterationCount || 0}
          overduePlanningCount={reviewMuseumStats?.overduePlanningCount || 0}
          museumCount={entityReview?.museumCount || 0}
          valueMuseumCount={entityReview?.valueMuseumCount || 0}
          valueMuseumDailyTotal={entityReview?.valueMuseumDailyTotal || 0}
        />
      </View>

      <View style={localStyles.footerSpace} />
    </ScrollView>
  );
}

const localStyles = StyleSheet.create({
  pageStack: {
    gap: 14,
    marginBottom: 16,
  },
  softPanel: {
    borderRadius: 20,
    padding: 14,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  arrivalsCard: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  arrivalsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  arrivalsTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  arrivalBody: {
    marginTop: 8,
  },
  arrivalGroup: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 11,
    gap: 10,
  },
  arrivalGroupLabel: {
    width: 74,
    flexShrink: 0,
    gap: 6,
  },
  arrivalGroupTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  arrivalCountPill: {
    alignSelf: "flex-start",
    minWidth: 28,
    height: 22,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  arrivalGroupCount: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
  },
  arrivalChipWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  arrivalChip: {
    maxWidth: "100%",
    minHeight: 28,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  arrivalChipEmphasized: {
    minHeight: 28,
    paddingHorizontal: 10,
  },
  arrivalChipText: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  arrivalChipTextEmphasized: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  reviewMuseumCard: {
    borderRadius: 20,
    overflow: "hidden",
    paddingTop: 16,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  reviewMuseumHeader: {
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  reviewMuseumHeaderTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  reviewMuseumRow: {
    minHeight: 62,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  reviewMuseumText: {
    flex: 1,
    minHeight: 62,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  reviewMuseumTitleRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  reviewMuseumTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  reviewMuseumTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  reviewMuseumSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  footerSpace: {
    height: 28,
  },
});
