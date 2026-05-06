import React from "react";
import {
  LayoutAnimation,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import SelectionPill from "@shared/components/ui/SelectionPill";
import { prompt } from "@shared/services/platformDialogs";
import {
  updatePlanFrequency,
  updatePlanLocation,
} from "@shared/database";
import SchedulePlanPeriodSection from "../SchedulePlanPeriodSection";
import { SCHEDULE_DETAIL_CARD_SPACING } from "../scheduleDetailSpacing";

const FREQ_OPTIONS = [
  { label: "每日", value: "daily" },
  { label: "每周", value: "weekly" },
  { label: "间隔", value: "interval" },
];

const WEEK_OPTIONS = [
  { label: "日", value: "0" },
  { label: "一", value: "1" },
  { label: "二", value: "2" },
  { label: "三", value: "3" },
  { label: "四", value: "4" },
  { label: "五", value: "5" },
  { label: "六", value: "6" },
];

const configureLinearExpansion = () => {
  LayoutAnimation.configureNext({
    duration: 170,
    create: {
      type: LayoutAnimation.Types.linear,
      property: LayoutAnimation.Properties.opacity,
    },
    update: {
      type: LayoutAnimation.Types.linear,
    },
    delete: {
      type: LayoutAnimation.Types.linear,
      property: LayoutAnimation.Properties.opacity,
    },
  });
};

const ActionDetailScheduleSection = ({ detail }) => {
  const {
    ac,
    styles,
    habit,
    onUpdate,
    isCreateMode,
    tempFreqType,
    setTempFreqType,
    tempFreqValue,
    setTempFreqValue,
    tempStartHour,
    tempStartMinute,
    tempEndHour,
    tempEndMinute,
    isEditingFreq,
    setIsEditingFreq,
    showDateSection,
    setShowDateSection,
    locationText,
    setLocationText,
    localHabit,
    setLocalHabit,
    timeEnabled,
    freqEnabled,
    setFreqEnabled,
    getDetailedFreqText,
    openTimePicker,
    createStartDate,
    createEndDate,
    setShowStartDatePicker,
    setShowEndDatePicker,
  } = detail;

  const startDateLabel = isCreateMode
    ? createStartDate
    : localHabit?.start_date || habit?.start_date || null;
  const endDateLabel = isCreateMode
    ? createEndDate
    : localHabit?.end_date || habit?.end_date;
  const currentStartTime = localHabit?.start_time || habit?.start_time;
  const currentEndTime = localHabit?.end_time || habit?.end_time;
  const fallbackStartTime = `${tempStartHour}:${tempStartMinute}`;
  const fallbackEndTime = `${tempEndHour}:${tempEndMinute}`;
  const timeSummary = timeEnabled
    ? `${
        isCreateMode ? fallbackStartTime : currentStartTime || fallbackStartTime
      } - ${isCreateMode ? fallbackEndTime : currentEndTime || fallbackEndTime}`
    : "未设定";
  const toggleDateSection = () => {
    configureLinearExpansion();
    setShowDateSection(!showDateSection);
  };
  const toggleFrequencySection = () => {
    configureLinearExpansion();
    setIsEditingFreq(!isEditingFreq);
  };
  const handleSelectFrequencyType = (option) => {
    configureLinearExpansion();
    const nextFrequencyType = tempFreqType === option.value ? "none" : option.value;
    const nextFrequencyEnabled = nextFrequencyType !== "none";

    setTempFreqType(nextFrequencyType);
    setTempFreqValue("");
    setFreqEnabled(nextFrequencyEnabled);
    setIsEditingFreq(true);
    setLocalHabit((previous) =>
      previous
        ? { ...previous, frequency_type: nextFrequencyType, frequency_value: "" }
        : previous,
    );
    if (!isCreateMode && habit?.id) {
      void updatePlanFrequency(habit.id, nextFrequencyType, "").then(() => {
        onUpdate?.();
      });
    }
  };

  return (
    <>
      <View style={styles.detailBlock}>
        <SchedulePlanPeriodSection
          ac={ac}
          startDate={startDateLabel}
          endDate={endDateLabel}
          expanded={showDateSection}
          onToggle={toggleDateSection}
          onPressStart={() => setShowStartDatePicker(true)}
          onPressEnd={() => setShowEndDatePicker(true)}
          emptyText="未设置"
        />

        <Bounceable
          contentStyle={styles.detailRow}
          onPress={() => openTimePicker("start")}
        >
          <Ionicons
            name="time-outline"
            size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
            color={ac.text2}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>时间</Text>
          <Text
            style={[styles.detailValue, { color: timeEnabled ? ac.text1 : ac.text3 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.86}
          >
            {timeSummary}
          </Text>
          <Ionicons
            name="chevron-forward"
            size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
            color={ac.text3}
            style={styles.detailChevron}
          />
        </Bounceable>

        <Bounceable
          contentStyle={styles.detailRow}
          onPress={toggleFrequencySection}
        >
          <Ionicons
            name="repeat-outline"
            size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
            color={ac.text2}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>频率</Text>
          <Text
            style={[
              styles.detailValue,
              { color: freqEnabled ? ac.text1 : ac.text3 },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.86}
          >
            {freqEnabled ? getDetailedFreqText() : "未设定"}
          </Text>
          <Ionicons
            name={isEditingFreq ? "chevron-up" : "chevron-forward"}
            size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
            color={isEditingFreq ? ac.text1 : ac.text3}
            style={styles.detailChevron}
          />
        </Bounceable>

        {isEditingFreq && (
          <View style={styles.frequencySubSection}>
            <View style={styles.frequencyTypeRow}>
              <View style={styles.frequencyChoiceRow}>
                {FREQ_OPTIONS.map((option) => (
                  <SelectionPill
                    key={option.value}
                    label={option.label}
                    selected={tempFreqType === option.value}
                    isDark={ac.isDark}
                    onPress={() => handleSelectFrequencyType(option)}
                    surfaceStyle={styles.frequencyChoicePillSurface}
                  />
                ))}
              </View>
            </View>

            {tempFreqType === "weekly" && (
              <View style={styles.frequencySubRow}>
                <Text style={[styles.frequencySubLabel, { color: ac.text2 }]}>星期</Text>
                <View style={styles.weekRow}>
                  {WEEK_OPTIONS.map((day) => {
                    const selected = tempFreqValue
                      .split(",")
                      .filter(Boolean)
                      .includes(day.value);

                    return (
                      <SelectionPill
                        key={day.value}
                        label={day.label}
                        selected={selected}
                        isDark={ac.isDark}
                        onPress={() => {
                          const current = tempFreqValue.split(",").filter(Boolean);
                          const updated = selected
                            ? current.filter((value) => value !== day.value)
                            : [...current, day.value].sort();
                          const nextValue = updated.join(",");
                          setTempFreqValue(nextValue);
                          setLocalHabit((previous) =>
                            previous
                              ? {
                                  ...previous,
                                  frequency_type: "weekly",
                                  frequency_value: nextValue,
                                }
                              : previous,
                          );
                          if (!isCreateMode && habit?.id) {
                            void updatePlanFrequency(habit.id, "weekly", nextValue).then(() => {
                              onUpdate?.();
                            });
                          }
                        }}
                        surfaceStyle={styles.weekPillSurface}
                        textStyle={styles.weekPillText}
                      />
                    );
                  })}
                </View>
              </View>
            )}

            {tempFreqType === "interval" && (
              <View style={styles.frequencySubRow}>
                <Text style={[styles.frequencySubLabel, { color: ac.text2 }]}>间隔</Text>
                <View style={styles.intervalRow}>
                  <Text style={[styles.intervalText, { color: ac.text1 }]}>每</Text>
                  <TextInput
                    style={styles.intervalInput}
                    value={tempFreqValue}
                    onChangeText={(text) => {
                      const number = text.replace(/[^0-9]/g, "");
                      setTempFreqValue(number);
                      setLocalHabit((previous) =>
                        previous
                          ? {
                              ...previous,
                              frequency_type: "interval",
                              frequency_value: number,
                            }
                          : previous,
                      );
                    }}
                    onBlur={() => {
                      if (!isCreateMode && habit?.id && tempFreqValue) {
                        void updatePlanFrequency(habit.id, "interval", tempFreqValue).then(() => {
                          onUpdate?.();
                        });
                      }
                    }}
                    keyboardType="number-pad"
                    placeholder="2"
                    placeholderTextColor={ac.text3}
                    maxLength={3}
                  />
                  <Text style={[styles.intervalText, { color: ac.text1 }]}>天</Text>
                </View>
              </View>
            )}
          </View>
        )}

        <Bounceable
          contentStyle={styles.detailRowNoBorder}
          onPress={() => {
            prompt(
              "设置地点",
              "请输入行动地点",
              [
                {
                  text: "取消",
                  style: "cancel",
                },
                {
                  text: "确定",
                  onPress: async (text) => {
                    const nextLocation = typeof text === "string" ? text.trim() : "";
                    setLocationText(nextLocation);
                    if (!isCreateMode && habit?.id) {
                      await updatePlanLocation(habit.id, nextLocation || null);
                      onUpdate?.();
                    }
                  },
                },
              ],
              "plain-text",
              locationText,
            );
          }}
        >
          <Ionicons
            name="location-outline"
            size={SCHEDULE_DETAIL_CARD_SPACING.rowIconSize}
            color={ac.text3}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>地点</Text>
          <Text style={styles.detailValue}>{locationText || "未设置"}</Text>
          <Ionicons
            name="chevron-forward"
            size={SCHEDULE_DETAIL_CARD_SPACING.rowChevronSize}
            color={ac.text3}
            style={styles.detailChevron}
          />
        </Bounceable>
      </View>
    </>
  );
};

export default React.memo(ActionDetailScheduleSection);
