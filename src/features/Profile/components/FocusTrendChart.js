import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";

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
}) {
  const trend = data || [];
  const selected = trend.find((day) => day.date === selectedDate) || trend[trend.length - 1];
  const selectedMinutes = formatMinutes(selected?.minutes);
  const maxMinutes = Math.max(...trend.map((day) => day.minutes || 0), 1);
  const activeDays = trend.filter((day) => (day.minutes || 0) > 0).length;
  const lastSeven = trend.slice(-7);
  const lastSevenAverage = useMemo(() => {
    if (!lastSeven.length) return 0;
    const total = lastSeven.reduce((sum, day) => sum + (day.minutes || 0), 0);
    return Math.round(total / lastSeven.length);
  }, [lastSeven]);

  if (!trend.length || activeDays === 0) return null;

  return (
    <View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.primaryText }]}>专注变化</Text>
        <Text style={[styles.selectedValue, { color: accentColor }]}>
          {formatSelectedDate(selected?.date)}
          {selectedMinutes ? ` · ${selectedMinutes}` : ""}
        </Text>
      </View>

      <View style={styles.chartRow}>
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
                  {
                    height,
                    backgroundColor: hasValue ? accentColor : lineColor,
                    opacity: isSelected ? 1 : hasValue ? 0.5 : 0.35,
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
          {lastSevenAverage > 0 ? `近7日平均 ${formatMinutes(lastSevenAverage)}` : ""}
        </Text>
        <Text style={[styles.axisText, { color: colors.secondaryText }]}>
          {formatShortDate(trend[trend.length - 1]?.date)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 14,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
  },
  selectedValue: {
    fontSize: 12,
    fontWeight: "600",
  },
  chartRow: {
    height: 92,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
  },
  barTouch: {
    flex: 1,
    height: 92,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  bar: {
    width: "70%",
    borderRadius: 999,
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
