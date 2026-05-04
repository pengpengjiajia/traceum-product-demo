import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { SCHEDULE_DETAIL_TEXT } from "./scheduleDetailTypography";

export const formatPlanPeriodDate = (value) => {
  if (typeof value !== "string") {
    return value;
  }

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return value;
  }

  return `${match[1]}.${match[2]}.${match[3]}`;
};

export const getPlanPeriodText = ({
  startDate,
  endDate,
  emptyText = "设定周期",
  openEndedText = "长期",
}) => {
  const hasStart = typeof startDate === "string" && startDate.trim().length > 0;
  const hasEnd = typeof endDate === "string" && endDate.trim().length > 0;

  if (!hasStart && !hasEnd) {
    return emptyText;
  }

  const formattedStart = hasStart ? formatPlanPeriodDate(startDate) : "开始日期";
  const formattedEnd = hasEnd ? formatPlanPeriodDate(endDate) : openEndedText;

  if (hasStart && hasEnd && startDate === endDate) {
    return formattedStart;
  }

  return `${formattedStart} - ${formattedEnd}`;
};

const PressableOrView = ({ onPress, style, children }) => {
  if (typeof onPress === "function") {
    return (
      <Bounceable onPress={onPress} contentStyle={style}>
        {children}
      </Bounceable>
    );
  }

  return <View style={style}>{children}</View>;
};

const SchedulePlanPeriodSection = ({
  ac,
  startDate,
  endDate,
  expanded = false,
  onToggle,
  onPressStart,
  onPressEnd,
  style,
  rowStyle,
  subSectionStyle,
  emptyText = "设定周期",
  openEndedText = "长期",
  withBottomBorder = true,
}) => {
  const summary = getPlanPeriodText({
    startDate,
    endDate,
    emptyText,
    openEndedText,
  });
  const canExpand = typeof onToggle === "function";
  const startLabel = startDate ? formatPlanPeriodDate(startDate) : "开始日期";
  const endLabel = endDate ? formatPlanPeriodDate(endDate) : openEndedText;

  return (
    <View style={style}>
      <PressableOrView
        onPress={onToggle}
        style={[
          styles.row,
          {
            borderBottomColor: ac.cardBorder,
            borderBottomWidth:
              withBottomBorder || expanded ? StyleSheet.hairlineWidth : 0,
          },
          rowStyle,
        ]}
      >
        <Ionicons
          name="calendar-clear-outline"
          size={18}
          color={ac.text3}
          style={styles.icon}
        />
        <Text style={[styles.label, { color: ac.text2 }]}>计划周期</Text>
        <Text
          style={[
            styles.value,
            { color: summary === emptyText ? ac.text3 : ac.text1 },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.86}
        >
          {summary}
        </Text>
        {canExpand && (
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-forward"}
            size={14}
            color={expanded ? ac.text1 : ac.text3}
            style={styles.chevron}
          />
        )}
      </PressableOrView>

      {expanded && (
        <View style={[styles.subSection, subSectionStyle]}>
          <Bounceable style={styles.subRow} onPress={onPressStart}>
            <Text style={[styles.subLabel, { color: ac.text2 }]}>开始日期</Text>
            <Text style={[styles.subValue, { color: ac.text1 }]}>
              {startLabel}
            </Text>
          </Bounceable>
          <Bounceable style={styles.subRow} onPress={onPressEnd}>
            <Text style={[styles.subLabel, { color: ac.text2 }]}>截止日期</Text>
            <Text style={[styles.subValue, { color: ac.text1 }]}>
              {endLabel}
            </Text>
          </Bounceable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  icon: { marginRight: 10 },
  label: {
    ...SCHEDULE_DETAIL_TEXT.body,
    width: 65,
  },
  value: {
    ...SCHEDULE_DETAIL_TEXT.body,
    flex: 1,
    textAlign: "right",
  },
  chevron: {
    marginLeft: 6,
  },
  subSection: {
    paddingLeft: 28,
    paddingRight: 4,
    paddingBottom: 4,
  },
  subRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  subLabel: {
    ...SCHEDULE_DETAIL_TEXT.body,
    flex: 1,
  },
  subValue: {
    ...SCHEDULE_DETAIL_TEXT.body,
  },
});

export default React.memo(SchedulePlanPeriodSection);
