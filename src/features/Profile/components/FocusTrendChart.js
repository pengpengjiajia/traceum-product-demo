import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import ReviewRangeSelector from "./ReviewRangeSelector";

const MAX_VISIBLE_BARS = 90;

const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const [, month, day] = dateStr.split("-");
  return `${Number(month)}.${Number(day)}`;
};

const formatMinutes = (minutes) => {
  const safeMinutes = Math.max(Math.round(minutes || 0), 0);
  if (safeMinutes <= 0) return null;
  if (safeMinutes < 60) return `${safeMinutes}m`;
  const hours = Math.floor(safeMinutes / 60);
  const remain = safeMinutes % 60;
  return `${hours}h${remain > 0 ? ` ${remain}m` : ""}`;
};

export default function FocusTrendChart({
  data,
  selectedDate,
  onSelectDate,
  colors,
  accentColor,
  lineColor,
  rangeOptions,
  activeRangeId,
  onRangeChange,
}) {
  const { t } = useLanguage();
  const trend = data || [];
  const selected = selectedDate ? trend.find((day) => day.date === selectedDate) : null;
  const totalRawMinutes = trend.reduce((sum, day) => sum + (day.minutes || 0), 0);
  const totalMinutes = formatMinutes(totalRawMinutes);
  const activeDays = trend.filter((day) => (day.minutes || 0) > 0).length;
  const chartData = useMemo(() => {
    if (trend.length <= MAX_VISIBLE_BARS) {
      return trend.map((day) => ({
        key: day.date,
        date: day.date,
        minutes: day.minutes || 0,
        days: [day],
      }));
    }

    const bucketSize = Math.ceil(trend.length / MAX_VISIBLE_BARS);
    const buckets = [];
    for (let index = 0; index < trend.length; index += bucketSize) {
      const days = trend.slice(index, index + bucketSize);
      const minutes = days.reduce((sum, day) => sum + (day.minutes || 0), 0);
      const targetDay =
        [...days].reverse().find((day) => (day.minutes || 0) > 0) ||
        days[days.length - 1];
      buckets.push({
        key: `${days[0]?.date}-${days[days.length - 1]?.date}`,
        date: targetDay?.date,
        minutes,
        days,
      });
    }
    return buckets;
  }, [trend]);
  const maxMinutes = Math.max(...chartData.map((day) => day.minutes || 0), 1);
  const isDense = chartData.length > 32;
  const rangeAverage = useMemo(() => {
    if (!trend.length) return 0;
    const total = trend.reduce((sum, day) => sum + (day.minutes || 0), 0);
    return Math.round(total / trend.length);
  }, [trend]);
  const averageMinutes = formatMinutes(rangeAverage);
  const selectedMinutes = selected ? formatMinutes(selected.minutes || 0) : null;
  const primaryValue = selected ? selectedMinutes : averageMinutes;
  const primaryLabel = selected
    ? t("profile.focusTrend.selectedDayFocus", "当天专注")
    : t("profile.focusTrend.dailyFocus", "日均专注");

  if (!trend.length && !rangeOptions?.length) return null;

  return (
    <View style={styles.root}>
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

      {activeDays > 0 ? (
        <View style={styles.chartBlock}>
          <View style={styles.header}>
            <View style={styles.totalBlock}>
              {primaryValue ? (
                <Text style={[styles.totalValue, { color: colors.primaryText }]}>
                  {primaryValue}
                </Text>
              ) : null}
              <Text style={[styles.totalLabel, { color: colors.secondaryText }]}>
                {primaryLabel}
              </Text>
            </View>
          </View>

          <View style={[styles.chartRow, isDense && styles.chartRowDense]}>
            {chartData.map((day) => {
              const minutes = day.minutes || 0;
              const isSelected = selected ? day.days?.some((item) => item.date === selected.date) : false;
              const hasValue = minutes > 0;
              const height = hasValue ? Math.max((minutes / maxMinutes) * 72, 4) : 3;

              return (
                <View key={day.key} style={styles.barSlot}>
                  <Bounceable
                    onPress={() => onSelectDate?.(isSelected ? null : day.date)}
                    style={styles.barTouch}
                    hitSlop={{ top: 8, bottom: 8, left: 3, right: 3 }}
                    scaleTo={0.9}
                  >
                    <View
                      style={[
                        styles.bar,
                        isDense && styles.barDense,
                        {
                          height,
                          backgroundColor: isSelected ? accentColor : colors.secondaryText,
                          opacity: isSelected ? 1 : hasValue ? 0.34 : 0.16,
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.selectedTick,
                        {
                          backgroundColor: isSelected ? accentColor : "transparent",
                        },
                      ]}
                    />
                  </Bounceable>
                </View>
              );
            })}
          </View>

          <View style={styles.axisRow}>
            <Text style={[styles.axisText, { color: colors.secondaryText }]}>
              {formatShortDate(trend[0]?.date)}
            </Text>
            <Text style={[styles.axisText, { color: colors.secondaryText }]}>
              {totalMinutes
                ? t("profile.focusTrend.total", "总计 {{time}}", { time: totalMinutes })
                : ""}
            </Text>
            <Text style={[styles.axisText, { color: colors.secondaryText }]}>
              {formatShortDate(trend[trend.length - 1]?.date)}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    alignSelf: "stretch",
  },
  chartBlock: {
    width: "100%",
    alignSelf: "stretch",
    marginTop: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginBottom: 14,
  },
  totalBlock: {
    flexShrink: 0,
  },
  totalValue: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "600",
  },
  totalLabel: {
    marginTop: 2,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
  },
  chartRow: {
    width: "100%",
    alignSelf: "stretch",
    height: 84,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
  },
  chartRowDense: {
    gap: 1,
  },
  barSlot: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    height: 84,
    alignItems: "stretch",
  },
  barTouch: {
    width: "100%",
    height: 84,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bar: {
    width: 5,
    borderRadius: 999,
  },
  barDense: {
    width: 3,
  },
  selectedTick: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 6,
  },
  axisRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  axisText: {
    fontSize: 10,
  },
});
