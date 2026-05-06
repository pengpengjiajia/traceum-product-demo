import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import FocusTrendChart from "./FocusTrendChart";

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

const ReviewMuseumEntryRow = ({ colors, lineColor, icon, title, metric, caption, onPress, isLast = false }) => (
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
          <Text style={[localStyles.reviewMuseumCaption, { color: colors.secondaryText }]} numberOfLines={1}>
            {caption}
          </Text>
        </View>
      </View>
      <View style={localStyles.reviewMuseumAction}>
        <View
          style={[
            localStyles.reviewMuseumMetricPill,
            {
              backgroundColor: colors.backgroundSecondary || colors.background,
              borderColor: lineColor,
            },
          ]}
        >
          <Text style={[localStyles.reviewMuseumMetricText, { color: colors.secondaryText }]} numberOfLines={1}>
            {metric}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={17} color={colors.secondaryText} />
      </View>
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
      metric={
        iteratedThoughtCount > 0
          ? `${iteratedThoughtCount} 条想法 · ${thoughtIterationCount || 0} 次迭代`
          : "迭代档案"
      }
      caption="迭代沉淀"
      onPress={() => navigation?.navigate("ReviewThoughtMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="flag-outline"
      title="规划馆"
      metric={overduePlanningCount > 0 ? `${overduePlanningCount} 个逾期规划` : "时间档案"}
      caption="逾期未结"
      onPress={() => navigation?.navigate("ReviewPlanningMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="pricetag-outline"
      title="实体价值馆"
      metric={
        valueMuseumCount > 0
          ? `${valueMuseumCount} 件记录 · ${formatDailyCurrency(valueMuseumDailyTotal)}`
          : "价值档案"
      }
      caption="持有价值"
      onPress={() => navigation?.navigate("EntityValueMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="archive-outline"
      title="旧物博物馆"
      metric={museumCount > 0 ? `${museumCount} 件馆藏` : "告别档案"}
      caption="告别馆藏"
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
  entityMuseumStats,
  reviewMuseumStats,
  selectedDate,
  onSelectDate,
  rangeOptions,
  activeRangeId,
  onRangeChange,
  accentColor,
  lineColor,
}) {
  const trend = focusReview?.dailyTrend || [];
  const hasTimeLens = trend.length > 0 || Boolean(rangeOptions?.length);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={localStyles.pageStack}>
        {hasTimeLens ? (
          <View style={[localStyles.softPanel, { backgroundColor: colors.card, shadowColor: colors.primaryText }]}>
            <FocusTrendChart
              data={trend}
              selectedDate={selectedDate}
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

        <ReviewMuseumCard
          colors={colors}
          lineColor={lineColor}
          navigation={navigation}
          iteratedThoughtCount={reviewMuseumStats?.iteratedThoughtCount || 0}
          thoughtIterationCount={reviewMuseumStats?.thoughtIterationCount || 0}
          overduePlanningCount={reviewMuseumStats?.overduePlanningCount || 0}
          museumCount={entityMuseumStats?.museumCount || 0}
          valueMuseumCount={entityMuseumStats?.valueMuseumCount || 0}
          valueMuseumDailyTotal={entityMuseumStats?.valueMuseumDailyTotal || 0}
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
    paddingBottom: 6,
  },
  reviewMuseumHeaderTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
  },
  reviewMuseumRow: {
    minHeight: 64,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  reviewMuseumText: {
    flex: 1,
    minHeight: 64,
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
    gap: 2,
  },
  reviewMuseumTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  reviewMuseumAction: {
    maxWidth: 150,
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 5,
  },
  reviewMuseumMetricPill: {
    minHeight: 22,
    maxWidth: 126,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  reviewMuseumMetricText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "600",
  },
  reviewMuseumCaption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  footerSpace: {
    height: 28,
  },
});
