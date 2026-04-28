import React, { useMemo } from "react";
import { Text, View, StyleSheet } from "react-native";

import Bounceable from "@shared/components/ui/Bounceable";
import { COLOR, FONT, getFlatPillChrome } from "@shared/theme";
import { formatLocalDate } from "@shared/utils/date";

const WEEKDAY_LABELS = ["一", "二", "三", "四", "五", "六", "日"];
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_PLATE_W = 38;
const DAY_PLATE_H = 42;
const DAY_PLATE_RADIUS = 16;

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

  const primaryText = ac?.text1 || COLOR.textPrimary;
  const secondaryText = ac?.text2 || COLOR.textSecondary;
  const selectedChrome = getFlatPillChrome({ state: "selected", tintColor: primaryText });

  return (
    <View style={styles.wrap}>
      {days.map((day) => {
        const isSelected = day.dateStr === selectedDate;
        const isToday = day.dateStr === todayStr;
        const textColor = primaryText;
        const weekdayColor = secondaryText;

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
                  backgroundColor: selectedChrome.backgroundColor,
                  borderColor: selectedChrome.borderColor,
                  borderTopColor: selectedChrome.borderTopColor,
                  borderBottomColor: selectedChrome.borderBottomColor,
                  ...selectedChrome.shadowStyle,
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
                      : "rgba(60,60,67,0.42)"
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
    width: DAY_PLATE_W,
    height: DAY_PLATE_H,
    borderRadius: DAY_PLATE_RADIUS,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "transparent",
    borderCurve: "continuous",
    shadowOffset: { width: 0, height: 0 },
  },
  dayPlateToday: {
    borderWidth: 1,
    borderColor: "rgba(60,60,67,0.16)",
    backgroundColor: "rgba(255,255,255,0.38)",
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
