/**
 * RetroactiveForm.js
 *
 * 专注计时器 — 补录表单组件（双卡片式时间选择）
 */

import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { pad2 } from "./FocusWheelPicker";
import InlineIconButton from "@shared/components/ui/InlineIconButton";
import { COLOR, FONT, RADIUS, SPACE } from "@shared/theme";

const RetroactiveForm = ({
  retroStart,
  retroEnd,
  onChangeStart,
  onChangeEnd,
}) => {
  const diffMs = retroEnd.getTime() - retroStart.getTime();
  const diffMinutes = Math.max(0, Math.round(diffMs / 60000));

  const adjustTime = (target, field, delta) => {
    const setter = target === "start" ? onChangeStart : onChangeEnd;
    const d = new Date(target === "start" ? retroStart : retroEnd);
    if (field === "hour") d.setHours(d.getHours() + delta);
    else d.setMinutes(d.getMinutes() + delta * 5);
    setter(d);
  };

  const adjustDay = (delta) => {
    const ds = new Date(retroStart);
    ds.setDate(ds.getDate() + delta);
    onChangeStart(ds);
    const de = new Date(retroEnd);
    de.setDate(de.getDate() + delta);
    onChangeEnd(de);
  };

  const formatDateLabel = (d) => {
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();
    const month = d.getMonth() + 1;
    const day = d.getDate();
    if (isToday) return `今天 ${month}/${day}`;
    if (isYesterday) return `昨天 ${month}/${day}`;
    return `${month}月${day}日`;
  };

  const TimeCard = ({ label, date, target }) => (
    <View style={retroStyles.card}>
      <Text style={retroStyles.cardLabel}>{label}</Text>
      <View style={retroStyles.timeRow}>
        <View style={retroStyles.timeUnit}>
          <InlineIconButton
            onPress={() => adjustTime(target, "hour", 1)}
            icon="chevron-up"
            color={COLOR.textSecondary}
            size={28}
            iconSize={18}
          />
          <Text style={retroStyles.timeDigit}>{pad2(date.getHours())}</Text>
          <InlineIconButton
            onPress={() => adjustTime(target, "hour", -1)}
            icon="chevron-down"
            color={COLOR.textSecondary}
            size={28}
            iconSize={18}
          />
        </View>
        <Text style={retroStyles.colon}>:</Text>
        <View style={retroStyles.timeUnit}>
          <InlineIconButton
            onPress={() => adjustTime(target, "minute", 1)}
            icon="chevron-up"
            color={COLOR.textSecondary}
            size={28}
            iconSize={18}
          />
          <Text style={retroStyles.timeDigit}>
            {pad2(Math.round(date.getMinutes() / 5) * 5)}
          </Text>
          <InlineIconButton
            onPress={() => adjustTime(target, "minute", -1)}
            icon="chevron-down"
            color={COLOR.textSecondary}
            size={28}
            iconSize={18}
          />
        </View>
      </View>
    </View>
  );

  return (
    <View style={retroStyles.container}>
      {/* 日期切换 */}
      <View style={retroStyles.dateRow}>
        <InlineIconButton
          style={retroStyles.dateArrow}
          onPress={() => adjustDay(-1)}
          icon="chevron-back"
          color={COLOR.icon}
          size={32}
          iconSize={16}
          backgroundColor={COLOR.background}
        />
        <Text style={retroStyles.dateLabel}>{formatDateLabel(retroStart)}</Text>
        <InlineIconButton
          style={retroStyles.dateArrow}
          onPress={() => adjustDay(1)}
          icon="chevron-forward"
          color={COLOR.icon}
          size={32}
          iconSize={16}
          backgroundColor={COLOR.background}
        />
      </View>

      {/* 双卡片时间选择 */}
      <View style={retroStyles.cardsRow}>
        <TimeCard label="开始" date={retroStart} target="start" />
        <View style={retroStyles.arrowCenter}>
          <Ionicons name="arrow-forward" size={20} color={COLOR.textDisabled} />
        </View>
        <TimeCard label="结束" date={retroEnd} target="end" />
      </View>

      {/* 时长显示 */}
      <View style={retroStyles.durationRow}>
        <Text style={retroStyles.durationLabel}>专注时长</Text>
        <Text
          style={[
            retroStyles.durationValue,
            diffMinutes <= 0 && { color: COLOR.danger },
          ]}
        >
          {diffMinutes > 0 ? `${diffMinutes} 分钟` : "时间无效"}
        </Text>
      </View>
    </View>
  );
};

const retroStyles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: SPACE.xs,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACE.md,
  },
  dateArrow: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLOR.divider,
  },
  dateLabel: {
    fontSize: FONT.body,
    color: COLOR.textPrimary,
    fontWeight: FONT.semibold,
    marginHorizontal: SPACE.lg,
    minWidth: 100,
    textAlign: "center",
  },
  cardsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE.sm,
  },
  card: {
    flex: 1,
    backgroundColor: COLOR.background,
    borderRadius: RADIUS.standard,
    borderCurve: "continuous",
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  cardLabel: {
    fontSize: FONT.caption,
    color: COLOR.textSecondary,
    fontWeight: FONT.medium,
    marginBottom: 6,
    letterSpacing: 0,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeUnit: {
    alignItems: "center",
  },
  timeDigit: {
    fontSize: 32,
    fontWeight: FONT.regular,
    color: COLOR.textPrimary,
    fontVariant: ["tabular-nums"],
    minWidth: 48,
    textAlign: "center",
  },
  colon: {
    fontSize: 28,
    fontWeight: FONT.regular,
    color: COLOR.textDisabled,
    marginHorizontal: 2,
  },
  arrowCenter: {
    paddingHorizontal: 2,
    paddingTop: 18,
  },
  durationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLOR.divider,
    marginTop: 10,
  },
  durationLabel: {
    fontSize: FONT.caption,
    color: COLOR.textSecondary,
  },
  durationValue: {
    fontSize: FONT.h3,
    fontWeight: FONT.semibold,
    color: COLOR.textPrimary,
  },
});

export default RetroactiveForm;
