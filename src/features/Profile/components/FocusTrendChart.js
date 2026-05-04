import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import ReviewRangeSelector from "./ReviewRangeSelector";

const WEEK_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

const formatShortDate = (dateStr) => {
  if (!dateStr) return "";
  const [, month, day] = dateStr.split("-");
  return `${Number(month)}.${Number(day)}`;
};

const formatSelectedDate = (dateStr) => {
  if (!dateStr) return "";
  const date = new Date(`${dateStr}T00:00:00`);
  return `${formatShortDate(dateStr)} 周${WEEK_LABELS[date.getDay()]}`;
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
  const trend = data || [];
  const selected = trend.find((day) => day.date === selectedDate) || trend[trend.length - 1];
  const selectedMinutes = formatMinutes(selected?.minutes);
  const totalMinutes = formatMinutes(
    trend.reduce((sum, day) => sum + (day.minutes || 0), 0),
  );
  const maxMinutes = Math.max(...trend.map((day) => day.minutes || 0), 1);
  const activeDays = trend.filter((day) => (day.minutes || 0) > 0).length;
  const isDense = trend.length > 45;
  const rangeAverage = useMemo(() => {
    if (!trend.length) return 0;
    const total = trend.reduce((sum, day) => sum + (day.minutes || 0), 0);
    return Math.round(total / trend.length);
  }, [trend]);

  if (!trend.length && !rangeOptions?.length) return null;

  return (
    <View>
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
              {totalMinutes ? (
                <Text style={[styles.totalValue, { color: colors.primaryText }]}>
                  {totalMinutes}
                </Text>
              ) : null}
              <Text style={[styles.totalLabel, { color: colors.secondaryText }]}>
                本段专注
              </Text>
            </View>
            <View style={[styles.selectedChip, { backgroundColor: colors.background, borderColor: lineColor }]}>
              <Text style={[styles.selectedValue, { color: colors.secondaryText }]} numberOfLines={1}>
                {formatSelectedDate(selected?.date)}
                {selectedMinutes ? ` · ${selectedMinutes}` : ""}
              </Text>
            </View>
          </View>

          <View style={[styles.chartRow, isDense && styles.chartRowDense]}>
            {trend.map((day) => {
              const minutes = day.minutes || 0;
              const isSelected = day.date === selected?.date;
              const hasValue = minutes > 0;
              const height = hasValue ? Math.max((minutes / maxMinutes) * 72, 4) : 2;

              return (
                <Bounceable
                  key={day.date}
                  onPress={() => onSelectDate?.(day.date)}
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
                        backgroundColor: isSelected ? accentColor : hasValue ? colors.secondaryText : lineColor,
                        opacity: isSelected ? 1 : hasValue ? 0.34 : 0.3,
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
              );
            })}
          </View>

          <View style={styles.axisRow}>
            <Text style={[styles.axisText, { color: colors.secondaryText }]}>
              {formatShortDate(trend[0]?.date)}
            </Text>
            <Text style={[styles.axisText, { color: colors.secondaryText }]}>
              {rangeAverage > 0 ? `日均 ${formatMinutes(rangeAverage)}` : ""}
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
  chartBlock: {
    marginTop: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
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
  selectedChip: {
    flexShrink: 1,
    maxWidth: "58%",
    minHeight: 28,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedValue: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    textAlign: "right",
  },
  chartRow: {
    height: 84,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
  },
  chartRowDense: {
    gap: 1,
  },
  barTouch: {
    flex: 1,
    height: 84,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bar: {
    width: "70%",
    borderRadius: 999,
  },
  barDense: {
    width: "82%",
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
