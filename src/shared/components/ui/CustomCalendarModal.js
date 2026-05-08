import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { useLanguage } from "@shared/i18n";
import WheelPickerSheet from "./WheelPickerSheet";
import {
  WHEEL_PICKER_COLUMN_WIDTH,
  WHEEL_PICKER_HEIGHT,
  WHEEL_PICKER_ITEM_HEIGHT,
  WHEEL_PICKER_PADDING_ITEMS,
  WHEEL_PICKER_YEAR_COLUMN_WIDTH,
  getWheelPickerHighlightColors,
  getWheelPickerTextState,
} from "./wheelPickerTokens";

const YEAR_START = 1900;
const YEAR_END = 2100;

const pad2 = (value) => String(value).padStart(2, "0");

const toDateParts = (dateString) => {
  if (typeof dateString !== "string") {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }

  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
};

const getDaysInMonth = (year, month) => new Date(year, month, 0).getDate();

const buildDateString = ({ year, month, day }) =>
  `${year}-${pad2(month)}-${pad2(day)}`;

function DateWheelColumn({
  data,
  selectedValue,
  onValueChange,
  visible,
  suffix,
  width,
  ac,
}) {
  const scrollRef = useRef(null);
  const selectedIndex = Math.max(0, data.indexOf(selectedValue));
  const lastIndexRef = useRef(selectedIndex);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: selectedIndex * WHEEL_PICKER_ITEM_HEIGHT,
        animated: false,
      });
      lastIndexRef.current = selectedIndex;
    }, 40);
    return () => clearTimeout(timer);
  }, [selectedIndex, visible]);

  const commitOffset = useCallback(
    (offsetY) => {
      const index = Math.round(offsetY / WHEEL_PICKER_ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
      const nextValue = data[clampedIndex];

      if (clampedIndex !== lastIndexRef.current) {
        lastIndexRef.current = clampedIndex;
      }

      if (nextValue !== selectedValue) {
        onValueChange(nextValue);
      }
    },
    [data, onValueChange, selectedValue],
  );

  const handleMomentumEnd = useCallback(
    (event) => {
      commitOffset(event.nativeEvent.contentOffset.y);
    },
    [commitOffset],
  );

  const handleScrollEndDrag = useCallback(
    (event) => {
      commitOffset(event.nativeEvent.contentOffset.y);
    },
    [commitOffset],
  );

  return (
    <View style={[styles.wheelColumn, { width }]}>
      <View
        pointerEvents="none"
        style={[
          styles.wheelHighlight,
          getWheelPickerHighlightColors(ac),
        ]}
      />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_PICKER_ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollEndDrag={handleScrollEndDrag}
        contentContainerStyle={{
          paddingVertical: WHEEL_PICKER_ITEM_HEIGHT * WHEEL_PICKER_PADDING_ITEMS,
        }}
      >
        {data.map((value) => {
          const isSelected = value === selectedValue;
          return (
            <View key={value} style={styles.wheelItem}>
              <Text
                style={[
                  styles.wheelText,
                  getWheelPickerTextState(ac, isSelected),
                ]}
              >
                {value}
                <Text style={styles.wheelSuffix}>{suffix}</Text>
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const CustomCalendarModal = ({ visible, onClose, onDateSelect, selectedDate, title }) => {
  const ac = useAdaptiveColors("schedule");
  const { t } = useLanguage();
  const [draftDate, setDraftDate] = useState(() => toDateParts(selectedDate));

  const years = useMemo(
    () => Array.from({ length: YEAR_END - YEAR_START + 1 }, (_, index) => YEAR_START + index),
    [],
  );
  const months = useMemo(() => Array.from({ length: 12 }, (_, index) => index + 1), []);
  const days = useMemo(
    () =>
      Array.from(
        { length: getDaysInMonth(draftDate.year, draftDate.month) },
        (_, index) => index + 1,
      ),
    [draftDate.month, draftDate.year],
  );

  useEffect(() => {
    setDraftDate((prev) => {
      const maxDay = getDaysInMonth(prev.year, prev.month);
      if (prev.day <= maxDay) return prev;
      return { ...prev, day: maxDay };
    });
  }, [draftDate.month, draftDate.year]);

  useEffect(() => {
    if (visible) {
      setDraftDate(toDateParts(selectedDate));
    }
  }, [selectedDate, visible]);

  const handleConfirm = useCallback(async () => {
    const nextDate = buildDateString(draftDate);
    try {
      const result = await onDateSelect?.(nextDate);
      if (result === false) {
        return false;
      }
      return true;
    } catch (error) {
      console.error("[CustomCalendarModal] confirm failed:", error);
      return false;
    }
  }, [draftDate, onDateSelect]);

  const updateDraft = useCallback((patch) => {
    setDraftDate((prev) => {
      const next = { ...prev, ...patch };
      const maxDay = getDaysInMonth(next.year, next.month);
      return {
        ...next,
        day: Math.min(next.day, maxDay),
      };
    });
  }, []);

  const datePreview = t(
    "datePicker.preview",
    "{{year}}年 {{month}}月 {{day}}日",
    draftDate,
  );

  return (
    <WheelPickerSheet
      visible={visible}
      onClose={onClose}
      onConfirm={handleConfirm}
      title={title || t("common.selectDate", "选择日期")}
      subtitle={datePreview}
      contentStyle={styles.sheetContent}
    >
      <View style={styles.wheelRow}>
        <DateWheelColumn
          data={years}
          selectedValue={draftDate.year}
          onValueChange={(year) => updateDraft({ year })}
          visible={visible}
          suffix={t("datePicker.yearSuffix", "年")}
          width={WHEEL_PICKER_YEAR_COLUMN_WIDTH}
          ac={ac}
        />
        <DateWheelColumn
          data={months}
          selectedValue={draftDate.month}
          onValueChange={(month) => updateDraft({ month })}
          visible={visible}
          suffix={t("datePicker.monthSuffix", "月")}
          width={WHEEL_PICKER_COLUMN_WIDTH}
          ac={ac}
        />
        <DateWheelColumn
          data={days}
          selectedValue={draftDate.day}
          onValueChange={(day) => updateDraft({ day })}
          visible={visible}
          suffix={t("datePicker.daySuffix", "日")}
          width={WHEEL_PICKER_COLUMN_WIDTH}
          ac={ac}
        />
      </View>
    </WheelPickerSheet>
  );
};

const styles = StyleSheet.create({
  sheetContent: {
    paddingTop: 18,
    paddingBottom: 24,
  },
  wheelRow: {
    height: WHEEL_PICKER_HEIGHT,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    overflow: "hidden",
  },
  wheelColumn: {
    height: WHEEL_PICKER_HEIGHT,
    overflow: "hidden",
    position: "relative",
  },
  wheelHighlight: {
    position: "absolute",
    top: WHEEL_PICKER_ITEM_HEIGHT * WHEEL_PICKER_PADDING_ITEMS,
    left: 4,
    right: 4,
    height: WHEEL_PICKER_ITEM_HEIGHT,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    zIndex: 1,
  },
  wheelItem: {
    height: WHEEL_PICKER_ITEM_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  wheelText: {
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: 0,
    fontVariant: ["tabular-nums"],
  },
  wheelSuffix: {
    fontSize: 13,
    fontWeight: "500",
  },
});

export default CustomCalendarModal;
