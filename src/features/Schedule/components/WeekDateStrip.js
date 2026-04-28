import React, { useMemo } from "react";
import { Text, View, StyleSheet } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import { COLOR, FONT, RADIUS } from "@shared/theme";
import { formatLocalDate } from "@shared/utils/date";

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"];
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(dateStr) {
  const date = new Date(`${dateStr}T00:00:00`);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function startOfWeekMonday(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  return start;
}

export default function WeekDateStrip({
  selectedDate,
  todayStr,
  onSelectDate,
  ac,
}) {
  const days = useMemo(() => {
    const weekStart = startOfWeekMonday(parseDate(selectedDate || todayStr));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart.getTime() + index * DAY_MS);
      const dateStr = formatLocalDate(date);
      return {
        date,
        dateStr,
        weekday: WEEKDAY_LABELS[index],
        dayOfMonth: date.getDate(),
      };
    });
  }, [selectedDate, todayStr]);

  const accent = ac?.accent || "#0A84FF";
  const primaryText = ac?.text1 || COLOR.textPrimary;
  const secondaryText = ac?.text2 || COLOR.textSecondary;

  return (
    <View style={styles.wrap}>
      {days.map((day) => {
        const isSelected = day.dateStr === selectedDate;
        const isToday = day.dateStr === todayStr;
        const textColor = isSelected ? "#FFFFFF" : isToday ? accent : primaryText;
        const weekdayColor = isSelected ? "rgba(255,255,255,0.86)" : secondaryText;

        return (
          <Bounceable
            key={day.dateStr}
            onPress={() => onSelectDate?.(day.dateStr)}
            scaleTo={0.94}
            style={styles.dayHit}
          >
            <Text style={[styles.weekday, { color: weekdayColor }]}>
              {day.weekday}
            </Text>
            <View
              style={[
                styles.dayPlate,
                isToday && !isSelected && styles.dayPlateToday,
                isSelected && {
                  backgroundColor: accent,
                  shadowColor: accent,
                  shadowOpacity: 0.18,
                  shadowRadius: 12,
                },
              ]}
            >
              <Text style={[styles.dayText, { color: textColor }]}>
                {day.dayOfMonth}
              </Text>
            </View>
            <View
              style={[
                styles.todayDot,
                {
                  backgroundColor: isToday
                    ? isSelected
                      ? "#FFFFFF"
                      : accent
                    : "transparent",
                  opacity: isSelected ? 0.86 : 0.7,
                },
              ]}
            />
          </Bounceable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    paddingHorizontal: 0,
    paddingTop: 8,
    paddingBottom: 14,
  },
  dayHit: {
    flex: 1,
    minWidth: 0,
    alignItems: "center",
  },
  weekday: {
    fontSize: FONT.caption,
    lineHeight: 18,
    fontWeight: FONT.semibold,
    letterSpacing: 0,
    marginBottom: 5,
  },
  dayPlate: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.standard,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 0 },
  },
  dayPlateToday: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(10,132,255,0.20)",
  },
  dayText: {
    fontSize: FONT.h3,
    lineHeight: 24,
    fontWeight: FONT.semibold,
    letterSpacing: 0,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 5,
  },
});
