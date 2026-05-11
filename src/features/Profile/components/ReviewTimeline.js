import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { getSoulAttribute } from "@shared/theme/constants";
import FocusTrendChart from "./FocusTrendChart";

const formatCurrency = (value, t) => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    return t("profile.reviewMuseumCard.valueArchive", "价值档案");
  }
  if (amount >= 10000) {
    return t("profile.reviewMuseumCard.approxCurrency", "约 ¥{{value}}", {
      value: Math.round(amount).toLocaleString("zh-CN"),
    });
  }
  return t("profile.reviewMuseumCard.approxCurrency", "约 ¥{{value}}", {
    value: Math.round(amount).toLocaleString("zh-CN"),
  });
};

const formatDailyCurrency = (value, t) => {
  const amount = Number(value || 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    return t("profile.reviewMuseumCard.valueArchive", "价值档案");
  }
  const daySuffix = t("profile.valueMuseum.perDay", "/天");
  if (amount >= 10000) {
    return `${formatCurrency(amount, t).replace(t("profile.reviewMuseumCard.approxPrefix", "约 "), "")}${daySuffix}`;
  }
  if (amount >= 100) return `¥${Math.round(amount).toLocaleString("zh-CN")}${daySuffix}`;
  return `¥${amount.toFixed(amount >= 10 ? 1 : 2)}${daySuffix}`;
};

const formatMinutes = (minutes) => {
  const safeMinutes = Math.max(Math.round(minutes || 0), 0);
  if (safeMinutes <= 0) return null;
  if (safeMinutes < 60) return `${safeMinutes}m`;
  const hours = Math.floor(safeMinutes / 60);
  const remain = safeMinutes % 60;
  return `${hours}h${remain > 0 ? ` ${remain}m` : ""}`;
};

const WEEKDAY_KEYS = [
  ["profile.weekdays.sun", "周日"],
  ["profile.weekdays.mon", "周一"],
  ["profile.weekdays.tue", "周二"],
  ["profile.weekdays.wed", "周三"],
  ["profile.weekdays.thu", "周四"],
  ["profile.weekdays.fri", "周五"],
  ["profile.weekdays.sat", "周六"],
];

const formatDayLabel = (dateStr, t) => {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  const [, month, day] = dateStr.split("-");
  const [weekdayKey, weekdayFallback] = WEEKDAY_KEYS[date.getDay()] || WEEKDAY_KEYS[0];
  return `${Number(month)}.${Number(day)} ${t(weekdayKey, weekdayFallback)}`;
};

const buildActionSummaries = (sessions = [], t) => {
  const byAction = new Map();

  sessions.forEach((session) => {
    const minutes = Math.max(Math.round(session.minutes || 0), 0);
    if (minutes <= 0) return;

    const key = session.actionId || "pure-focus";
    const existing = byAction.get(key) || {
      id: session.actionId || key,
      title: session.actionId
        ? session.actionTitle || t("profile.focusDay.unnamedAction", "未命名行动")
        : t("profile.focusDay.pureFocus", "纯专注"),
      minutes: 0,
      projectTitle: session.project?.title || null,
      goalTitle: session.goal?.title || null,
      count: 0,
    };

    existing.minutes += minutes;
    existing.count += 1;
    byAction.set(key, existing);
  });

  return [...byAction.values()].sort((a, b) => b.minutes - a.minutes).slice(0, 5);
};

const TraceChip = ({ title, colors, lineColor }) => (
  <View
    style={[
      localStyles.traceChip,
      {
        backgroundColor: colors.backgroundSecondary || colors.background,
        borderColor: lineColor,
      },
    ]}
  >
    <Text style={[localStyles.traceChipText, { color: colors.secondaryText }]} numberOfLines={1}>
      {title}
    </Text>
  </View>
);

const TraceChipGroup = ({ items, colors, lineColor }) => {
  const visibleItems = (items || []).slice(0, 5);
  const hiddenCount = Math.max((items || []).length - visibleItems.length, 0);

  if (!visibleItems.length) return null;

  return (
    <View style={localStyles.traceChipGroup}>
      {visibleItems.map((item) => (
        <TraceChip key={item.id || item.title} title={item.title} colors={colors} lineColor={lineColor} />
      ))}
      {hiddenCount > 0 ? (
        <TraceChip title={`+${hiddenCount}`} colors={colors} lineColor={lineColor} />
      ) : null}
    </View>
  );
};

const DayTraceSection = ({ title, count, children, colors }) => {
  if (!count) return null;

  return (
    <View style={localStyles.dayTraceSection}>
      <View style={localStyles.dayTraceSectionHeader}>
        <Text style={[localStyles.dayTraceSectionTitle, { color: colors.primaryText }]}>{title}</Text>
        <Text style={[localStyles.dayTraceCount, { color: colors.secondaryText }]}>{count}</Text>
      </View>
      {children}
    </View>
  );
};

const SelectedDayTraces = ({
  selectedDate,
  selectedDay,
  selectedDayTraces,
  colors,
  lineColor,
  t,
}) => {
  if (!selectedDate) return null;

  const actions = buildActionSummaries(selectedDay?.sessions || [], t);
  const entities = selectedDayTraces?.date === selectedDate ? selectedDayTraces.entities || [] : [];
  const thoughts = selectedDayTraces?.date === selectedDate ? selectedDayTraces.thoughts || [] : [];
  const actionMoments = selectedDayTraces?.date === selectedDate ? selectedDayTraces.actionMoments || [] : [];
  const hasContent = actions.length > 0 || entities.length > 0 || thoughts.length > 0 || actionMoments.length > 0;

  if (!hasContent) return null;

  const getPreview = (content) => {
    if (!content) return "";
    return content.replace(/^#{1,6}\s+/gm, "").replace(/[*_~`]/g, "").replace(/\n+/g, " ").trim().substring(0, 40);
  };

  return (
    <View style={[localStyles.dayTraceRoot, { borderTopColor: lineColor }]}>
      <Text style={[localStyles.dayTraceTitle, { color: colors.primaryText }]}>
        {formatDayLabel(selectedDate, t)}
      </Text>

      <DayTraceSection
        title={t("profile.focusDay.actions", "行动")}
        count={actions.length}
        colors={colors}
      >
        <View style={localStyles.actionList}>
          {actions.map((action) => {
            const time = formatMinutes(action.minutes);
            const context = action.projectTitle || action.goalTitle;
            return (
              <View key={action.id} style={localStyles.actionRow}>
                <Text style={[localStyles.actionTitle, { color: colors.primaryText }]} numberOfLines={1}>
                  {action.title}
                </Text>
                <Text style={[localStyles.actionMeta, { color: colors.secondaryText }]} numberOfLines={1}>
                  {[time, context].filter(Boolean).join(" \u00b7 ")}
                </Text>
              </View>
            );
          })}
        </View>
      </DayTraceSection>

      {actionMoments.length > 0 ? (
        <DayTraceSection
          title={t("profile.focusDay.actionRecords", "行动记录")}
          count={actionMoments.length}
          colors={colors}
        >
          <View style={localStyles.actionList}>
            {actionMoments.map((m) => {
              const dotColor = m.action_color
                ? getSoulAttribute(m.action_color)?.color || colors.secondaryText
                : colors.secondaryText;
              return (
                <View key={m.id} style={localStyles.actionRow}>
                  <View style={[localStyles.momentDot, { backgroundColor: dotColor }]} />
                  <Text style={[localStyles.actionTitle, { color: colors.primaryText }]} numberOfLines={1}>
                    {m.action_title || t("profile.focusDay.deletedAction", "已删除的行动")}
                  </Text>
                  {getPreview(m.content) ? (
                    <Text style={[localStyles.actionMeta, { color: colors.secondaryText }]} numberOfLines={1}>
                      {getPreview(m.content)}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </DayTraceSection>
      ) : null}

      <DayTraceSection
        title={t("profile.focusDay.newEntities", "新实体")}
        count={entities.length}
        colors={colors}
      >
        <TraceChipGroup items={entities} colors={colors} lineColor={lineColor} />
      </DayTraceSection>

      <DayTraceSection
        title={t("profile.focusDay.newThoughts", "新想法")}
        count={thoughts.length}
        colors={colors}
      >
        <TraceChipGroup items={thoughts} colors={colors} lineColor={lineColor} />
      </DayTraceSection>
    </View>
  );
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
  albumPhotoCount,
  albumThoughtCount,
  iteratedThoughtCount,
  thoughtIterationCount,
  overduePlanningCount,
  museumCount,
  valueMuseumCount,
  valueMuseumDailyTotal,
  t,
}) => (
  <View
    style={[
      localStyles.reviewMuseumCard,
      { backgroundColor: colors.card, shadowColor: colors.primaryText },
    ]}
  >
    <View style={localStyles.reviewMuseumHeader}>
      <Text style={[localStyles.reviewMuseumHeaderTitle, { color: colors.primaryText }]}>
        {t("profile.reviewMuseumCard.title", "回望馆")}
      </Text>
    </View>
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="images-outline"
      title={t("settings.items.albumMuseum", "相册馆")}
      metric={
        albumPhotoCount > 0
          ? t("profile.reviewMuseumCard.albumMetric", "{{count}} 张照片 · {{thoughts}} 条想法", {
              count: albumPhotoCount,
              thoughts: albumThoughtCount || 0,
            })
          : t("profile.reviewMuseumCard.albumArchive", "照片档案")
      }
      caption={t("profile.reviewMuseumCard.albumCaption", "影像时间轴")}
      onPress={() => navigation?.navigate("ReviewAlbumMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="bulb-outline"
      title={t("settings.items.thoughtMuseum", "想法馆")}
      metric={
        iteratedThoughtCount > 0
          ? t("profile.reviewMuseumCard.thoughtMetric", "{{count}} 条想法 · {{iterations}} 次迭代", {
              count: iteratedThoughtCount,
              iterations: thoughtIterationCount || 0,
            })
          : t("profile.reviewMuseumCard.iterationArchive", "迭代档案")
      }
      caption={t("profile.reviewMuseumCard.thoughtCaption", "迭代沉淀")}
      onPress={() => navigation?.navigate("ReviewThoughtMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="flag-outline"
      title={t("settings.items.planningMuseum", "规划馆")}
      metric={
        overduePlanningCount > 0
          ? t("profile.reviewMuseumCard.planningMetric", "{{count}} 个逾期规划", {
              count: overduePlanningCount,
            })
          : t("profile.reviewMuseumCard.timeArchive", "时间档案")
      }
      caption={t("profile.reviewMuseumCard.planningCaption", "逾期未结")}
      onPress={() => navigation?.navigate("ReviewPlanningMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="pricetag-outline"
      title={t("settings.items.entityValueMuseum", "实体价值馆")}
      metric={
        valueMuseumCount > 0
          ? t("profile.reviewMuseumCard.valueMetric", "{{count}} 件记录 · {{dailyValue}}", {
              count: valueMuseumCount,
              dailyValue: formatDailyCurrency(valueMuseumDailyTotal, t),
            })
          : t("profile.reviewMuseumCard.valueArchive", "价值档案")
      }
      caption={t("profile.reviewMuseumCard.valueCaption", "持有价值")}
      onPress={() => navigation?.navigate("EntityValueMuseum")}
    />
    <ReviewMuseumEntryRow
      colors={colors}
      lineColor={lineColor}
      icon="archive-outline"
      title={t("settings.items.farewellMuseum", "旧物博物馆")}
      metric={
        museumCount > 0
          ? t("profile.reviewMuseumCard.farewellMetric", "{{count}} 件馆藏", {
              count: museumCount,
            })
          : t("profile.reviewMuseumCard.farewellArchive", "告别档案")
      }
      caption={t("profile.reviewMuseumCard.farewellCaption", "告别馆藏")}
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
  selectedDayTraces,
  onSelectDate,
  rangeOptions,
  activeRangeId,
  onRangeChange,
  accentColor,
  lineColor,
  showReviewMuseumCard = true,
}) {
  const { t } = useLanguage();
  const trend = focusReview?.dailyTrend || [];
  const hasTimeLens = trend.length > 0 || Boolean(rangeOptions?.length);
  const selectedDay = selectedDate ? focusReview?.daysByDate?.[selectedDate] : null;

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
            <SelectedDayTraces
              selectedDate={selectedDate}
              selectedDay={selectedDay}
              selectedDayTraces={selectedDayTraces}
              colors={colors}
              lineColor={lineColor}
              t={t}
            />
          </View>
        ) : null}

        {showReviewMuseumCard ? (
          <ReviewMuseumCard
            colors={colors}
            lineColor={lineColor}
            navigation={navigation}
            albumPhotoCount={reviewMuseumStats?.albumPhotoCount || 0}
            albumThoughtCount={reviewMuseumStats?.albumThoughtCount || 0}
            iteratedThoughtCount={reviewMuseumStats?.iteratedThoughtCount || 0}
            thoughtIterationCount={reviewMuseumStats?.thoughtIterationCount || 0}
            overduePlanningCount={reviewMuseumStats?.overduePlanningCount || 0}
            museumCount={entityMuseumStats?.museumCount || 0}
            valueMuseumCount={entityMuseumStats?.valueMuseumCount || 0}
            valueMuseumDailyTotal={entityMuseumStats?.valueMuseumDailyTotal || 0}
            t={t}
          />
        ) : null}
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
    elevation: 0,
  },
  dayTraceRoot: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  dayTraceTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  dayTraceSection: {
    gap: 7,
  },
  dayTraceSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  dayTraceSectionTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  dayTraceCount: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  actionList: {
    gap: 7,
  },
  actionRow: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  actionTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  actionMeta: {
    flexShrink: 0,
    maxWidth: 150,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  momentDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  traceChipGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  traceChip: {
    maxWidth: "100%",
    minHeight: 26,
    borderRadius: 13,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 9,
    justifyContent: "center",
  },
  traceChipText: {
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
    elevation: 0,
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
