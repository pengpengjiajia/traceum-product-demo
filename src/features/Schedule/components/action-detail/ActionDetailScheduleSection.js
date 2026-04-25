import React from "react";
import {
  LayoutAnimation,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import Bounceable from "@shared/components/ui/Bounceable";
import { prompt } from "@shared/services/platformDialogs";
import {
  updatePlanFrequency,
  updatePlanLocation,
  updatePlanSchedule,
} from "@shared/database";

const FREQ_OPTIONS = [
  { label: "待办", value: "none" },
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
    setTimeEnabled,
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
    : localHabit?.start_date || habit?.start_date || "未设置";
  const endDateLabel = isCreateMode
    ? createEndDate
    : localHabit?.end_date || habit?.end_date;
  const dateSummary = (() => {
    if (!endDateLabel) {
      return `${startDateLabel} - 长期`;
    }
    if (startDateLabel === endDateLabel) {
      return `${startDateLabel} (当天)`;
    }
    return `${startDateLabel} - ${endDateLabel}`;
  })();
  const timeSummary = (isCreateMode ? tempStartHour : habit?.start_time)
    ? `${
        isCreateMode ? `${tempStartHour}:${tempStartMinute}` : habit?.start_time
      } - ${isCreateMode ? `${tempEndHour}:${tempEndMinute}` : habit?.end_time}`
    : "设定时间";

  return (
    <>
      <View style={styles.detailBlock}>
        <Bounceable
          contentStyle={styles.detailRow}
          onPress={() => setShowDateSection(!showDateSection)}
        >
          <Ionicons
            name="calendar-outline"
            size={18}
            color={ac.text3}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>日期</Text>
          <Text style={styles.detailValue}>{dateSummary}</Text>
          <Ionicons
            name={showDateSection ? "chevron-up" : "chevron-forward"}
            size={14}
            color={showDateSection ? ac.tint : ac.text3}
            style={styles.detailChevron}
          />
        </Bounceable>

        {showDateSection && (
          <View style={styles.dateSubSection}>
            <Bounceable style={styles.dateSubRow} onPress={() => setShowStartDatePicker(true)}>
              <Text style={styles.dateSubLabel}>开始日期</Text>
              <Text style={styles.dateSubValue}>{startDateLabel}</Text>
            </Bounceable>
            <Bounceable style={styles.dateSubRow} onPress={() => setShowEndDatePicker(true)}>
              <Text style={styles.dateSubLabel}>截止日期</Text>
              <Text style={styles.dateSubValue}>{endDateLabel || "长期"}</Text>
            </Bounceable>
          </View>
        )}

        <View style={styles.detailRow}>
          <Ionicons
            name="time-outline"
            size={18}
            color={ac.text2}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>时间</Text>
          <View style={styles.statBoxFlex} />
          {timeEnabled ? (
            <Bounceable onPress={() => openTimePicker("start")} style={{ marginRight: 8 }}>
              <Text style={[styles.detailValue, { color: ac.tint }]}>{timeSummary}</Text>
            </Bounceable>
          ) : (
            <Text style={[styles.detailValue, { color: ac.text3, marginRight: 8 }]}>
              未设定
            </Text>
          )}
          <Switch
            value={timeEnabled}
            onValueChange={async (value) => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setTimeEnabled(value);
              if (!value && !isCreateMode && habit?.id) {
                await updatePlanSchedule(habit.id, { start_time: null, end_time: null });
                setLocalHabit((previous) =>
                  previous ? { ...previous, start_time: null, end_time: null } : previous,
                );
                onUpdate?.();
              }
            }}
            trackColor={{ false: ac.divider, true: "#3C3C43" }}
            thumbColor="#FFF"
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
        </View>

        <View style={styles.detailRow}>
          <Ionicons
            name="repeat-outline"
            size={18}
            color={ac.text2}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>频率</Text>
          <View style={styles.statBoxFlex} />
          {freqEnabled ? (
            <Bounceable onPress={() => setIsEditingFreq(!isEditingFreq)} style={{ marginRight: 8 }}>
              <Text style={[styles.detailValue, { color: ac.tint }]}>
                {getDetailedFreqText()}
              </Text>
            </Bounceable>
          ) : (
            <Text style={[styles.detailValue, { color: ac.text3, marginRight: 8 }]}>
              未设定
            </Text>
          )}
          <Switch
            value={freqEnabled}
            onValueChange={async (value) => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setFreqEnabled(value);
              if (value) {
                setTempFreqType("daily");
                setIsEditingFreq(true);
                if (!isCreateMode && habit?.id) {
                  await updatePlanFrequency(habit.id, "daily", "");
                }
                return;
              }

              setTempFreqType("none");
              setTempFreqValue("");
              setIsEditingFreq(false);
              if (!isCreateMode && habit?.id) {
                await updatePlanFrequency(habit.id, "none", "");
                onUpdate?.();
              }
            }}
            trackColor={{ false: ac.divider, true: "#3C3C43" }}
            thumbColor="#FFF"
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
        </View>

        <Bounceable
          contentStyle={styles.detailRowNoBorder}
          onPress={() => {
            prompt(
              "设置地点",
              "请输入行动地点",
              [
                {
                  text: "清除",
                  style: "destructive",
                  onPress: async () => {
                    setLocationText("");
                    if (!isCreateMode && habit?.id) {
                      await updatePlanLocation(habit.id, null);
                      onUpdate?.();
                    }
                  },
                },
                { text: "取消", style: "cancel" },
                {
                  text: "确定",
                  onPress: async (text) => {
                    if (text && text.trim()) {
                      setLocationText(text.trim());
                      if (!isCreateMode && habit?.id) {
                        await updatePlanLocation(habit.id, text.trim());
                        onUpdate?.();
                      }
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
            size={18}
            color={ac.text3}
            style={styles.detailIcon}
          />
          <Text style={styles.detailLabel}>地点</Text>
          <Text style={styles.detailValue}>{locationText || "未设置"}</Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={ac.text3}
            style={styles.detailChevron}
          />
        </Bounceable>
      </View>

      {freqEnabled && isEditingFreq && (
        <View style={styles.freqEditContainer}>
          <View style={styles.freqTypeSegment}>
            {FREQ_OPTIONS.map((option) => (
              <Bounceable
                key={option.value}
                style={[
                  styles.freqTypeBtn,
                  tempFreqType === option.value && styles.freqTypeBtnActive,
                ]}
                onPress={() => {
                  setTempFreqType(option.value);
                  setTempFreqValue("");
                  if (!isCreateMode && (option.value === "daily" || option.value === "none")) {
                    void updatePlanFrequency(habit.id, option.value, "");
                  }
                }}
              >
                <Text
                  style={[
                    styles.freqTypeText,
                    tempFreqType === option.value && styles.freqTypeTextActive,
                  ]}
                >
                  {option.label}
                </Text>
              </Bounceable>
            ))}
          </View>

          {tempFreqType === "weekly" && (
            <View style={styles.weekContainer}>
              <Text style={styles.subLabel}>选择打卡的星期</Text>
              <View style={styles.weekRow}>
                {WEEK_OPTIONS.map((day) => {
                  const selected = tempFreqValue
                    .split(",")
                    .filter(Boolean)
                    .includes(day.value);

                  return (
                    <Bounceable
                      key={day.value}
                      style={[styles.weekBtn, selected && styles.weekBtnActive]}
                      onPress={() => {
                        const current = tempFreqValue.split(",").filter(Boolean);
                        const updated = selected
                          ? current.filter((value) => value !== day.value)
                          : [...current, day.value].sort();
                        const nextValue = updated.join(",");
                        setTempFreqValue(nextValue);
                        if (!isCreateMode) {
                          void updatePlanFrequency(habit.id, "weekly", nextValue);
                        }
                      }}
                    >
                      <Text
                        style={[styles.weekBtnText, selected && styles.weekBtnTextActive]}
                      >
                        {day.label}
                      </Text>
                    </Bounceable>
                  );
                })}
              </View>
            </View>
          )}

          {tempFreqType === "interval" && (
            <View style={styles.intervalRow}>
              <Text style={[styles.intervalText, { color: ac.text1, fontWeight: "600" }]}>
                每
              </Text>
              <TextInput
                style={styles.intervalInput}
                value={tempFreqValue}
                onChangeText={(text) => {
                  const number = text.replace(/[^0-9]/g, "");
                  setTempFreqValue(number);
                }}
                onBlur={() => {
                  if (!isCreateMode && tempFreqValue) {
                    void updatePlanFrequency(habit.id, "interval", tempFreqValue);
                  }
                }}
                keyboardType="number-pad"
                placeholder="2"
                placeholderTextColor={ac.text3}
                maxLength={3}
              />
              <Text style={[styles.intervalText, { color: ac.text1, fontWeight: "600" }]}>
                天一次
              </Text>
            </View>
          )}
        </View>
      )}
    </>
  );
};

export default React.memo(ActionDetailScheduleSection);
