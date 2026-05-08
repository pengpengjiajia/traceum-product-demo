import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { SCHEDULE_DETAIL_TEXT } from "./scheduleDetailTypography";
import { SCHEDULE_DETAIL_CARD_SPACING } from "./scheduleDetailSpacing";

const pad2 = (value) => String(value).padStart(2, "0");

const formatDateObject = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

export const normalizePlanPeriodDate = (value) => {
  if (value instanceof Date) {
    return formatDateObject(value);
  }

  if (typeof value === "number") {
    return formatDateObject(new Date(value));
  }

  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  const dateMatch = trimmed.match(/^(\d{4})[-.](\d{2})[-.](\d{2})$/);
  if (dateMatch) {
    return `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
  }

  const isoDateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})T/);
  if (isoDateMatch) {
    return `${isoDateMatch[1]}-${isoDateMatch[2]}-${isoDateMatch[3]}`;
  }

  if (/^\d{10,13}$/.test(trimmed)) {
    const numericValue = Number(trimmed);
    const timestamp = trimmed.length === 10 ? numericValue * 1000 : numericValue;
    return formatDateObject(new Date(timestamp));
  }

  return "";
};

export const formatPlanPeriodDate = (value) => {
  const normalized = normalizePlanPeriodDate(value);

  if (!normalized) {
    return "";
  }

  const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return `${match[1]}.${match[2]}.${match[3]}`;
};

export const getPlanPeriodText = ({
  startDate,
  endDate,
  emptyText = "设定周期",
  openEndedText = "长期",
  startFallbackText = "开始日期",
}) => {
  const normalizedStart = normalizePlanPeriodDate(startDate);
  const normalizedEnd = normalizePlanPeriodDate(endDate);
  const hasStart = normalizedStart.length > 0;
  const hasEnd = normalizedEnd.length > 0;

  if (!hasStart && !hasEnd) {
    return emptyText;
  }

  const formattedStart = hasStart ? formatPlanPeriodDate(normalizedStart) : startFallbackText;
  const formattedEnd = hasEnd ? formatPlanPeriodDate(normalizedEnd) : openEndedText;

  if (hasStart && hasEnd && normalizedStart === normalizedEnd) {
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
  emptyText,
  openEndedText,
  withBottomBorder = true,
}) => {
  const { t } = useLanguage();
  const resolvedEmptyText = emptyText ?? t("planning.detail.periodUnset", "设定周期");
  const resolvedOpenEndedText =
    openEndedText ?? t("planning.detail.longTerm", "长期");
  const startFallbackText = t("planning.detail.startDate", "开始日期");
  const endDateLabel = t("planning.detail.endDate", "截止日期");
  const summary = getPlanPeriodText({
    startDate,
    endDate,
    emptyText: resolvedEmptyText,
    openEndedText: resolvedOpenEndedText,
    startFallbackText,
  });
  const canExpand = typeof onToggle === "function";
  const startLabel = normalizePlanPeriodDate(startDate)
    ? formatPlanPeriodDate(startDate)
    : startFallbackText;
  const endLabel = normalizePlanPeriodDate(endDate)
    ? formatPlanPeriodDate(endDate)
    : resolvedOpenEndedText;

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
          size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
          color={ac.text3}
          style={styles.icon}
        />
        <Text style={[styles.label, { color: ac.text2 }]}>
          {t("planning.detail.date", "日期")}
        </Text>
        <Text
          style={[
            styles.value,
            { color: summary === resolvedEmptyText ? ac.text3 : ac.text1 },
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
            size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
            color={expanded ? ac.text1 : ac.text3}
            style={styles.chevron}
          />
        )}
      </PressableOrView>

      {expanded && (
        <View style={[styles.subSection, subSectionStyle]}>
          <Bounceable style={styles.subRow} onPress={onPressStart}>
            <Text style={[styles.subLabel, { color: ac.text2 }]}>
              {startFallbackText}
            </Text>
            <Text style={[styles.subValue, { color: ac.text1 }]}>
              {startLabel}
            </Text>
          </Bounceable>
          <Bounceable style={styles.subRow} onPress={onPressEnd}>
            <Text style={[styles.subLabel, { color: ac.text2 }]}>
              {endDateLabel}
            </Text>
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
    minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
    paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
  },
  icon: {
    width: SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot,
    marginRight: SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
    textAlign: "center",
  },
  label: {
    ...SCHEDULE_DETAIL_TEXT.body,
    width: SCHEDULE_DETAIL_CARD_SPACING.rowLabelWidth,
  },
  value: {
    ...SCHEDULE_DETAIL_TEXT.body,
    flex: 1,
    textAlign: "right",
  },
  chevron: {
    marginLeft: SCHEDULE_DETAIL_CARD_SPACING.rowChevronGap,
  },
  subSection: {
    paddingLeft:
      SCHEDULE_DETAIL_CARD_SPACING.rowIconSlot +
      SCHEDULE_DETAIL_CARD_SPACING.rowIconGap,
    paddingRight: 4,
    paddingBottom: 4,
  },
  subRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: SCHEDULE_DETAIL_CARD_SPACING.rowMinHeight,
    paddingVertical: SCHEDULE_DETAIL_CARD_SPACING.rowPaddingY,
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
