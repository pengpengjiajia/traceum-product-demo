import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, Text, View, StyleSheet } from "react-native";
import * as Haptics from "expo-haptics";

import Bounceable from "@shared/components/ui/Bounceable";
import { useLanguage } from "@shared/i18n";
import { COLOR, FONT, getFlatPillChrome } from "@shared/theme";
import { formatLocalDate } from "@shared/utils/date";

const WEEKDAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_PLATE_W = 38;
const DAY_PLATE_H = 42;
const DAY_PLATE_RADIUS = 16;
const SELECT_IN_MS = 150;
const SELECT_OUT_MS = 130;
const WEEK_SWIPE_ACTIVATE_DX = 14;
const WEEK_SWIPE_COMMIT_RATIO = 0.68;
const WEEK_SWIPE_FALLBACK_WIDTH = 320;
const WEEK_SWIPE_EXIT_MS = 140;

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

function addDays(dateStr, days) {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

function shouldClaimWeekSwipe(_, gestureState) {
  const { dx, dy } = gestureState;
  return (
    Math.abs(dx) > WEEK_SWIPE_ACTIVATE_DX &&
    Math.abs(dx) > Math.abs(dy) * 1.35
  );
}

const WeekDateCell = React.memo(function WeekDateCell({
  day,
  isSelected,
  isToday,
  onSelectDate,
  primaryText,
  secondaryText,
  isDark,
}) {
  const selectedProgress = useRef(new Animated.Value(isSelected ? 1 : 0)).current;
  const [shouldRenderSelectedLayer, setShouldRenderSelectedLayer] = useState(isSelected);

  const selectedChrome = useMemo(
    () => getFlatPillChrome({ isDark, state: "selected", tintColor: primaryText }),
    [isDark, primaryText],
  );

  useLayoutEffect(() => {
    selectedProgress.stopAnimation();

    if (isSelected) {
      setShouldRenderSelectedLayer(true);
      Animated.timing(selectedProgress, {
        toValue: 1,
        duration: SELECT_IN_MS,
        useNativeDriver: false,
      }).start();
      return;
    }

    Animated.timing(selectedProgress, {
      toValue: 0,
      duration: SELECT_OUT_MS,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) setShouldRenderSelectedLayer(false);
    });
  }, [isSelected, selectedProgress]);

  const selectedShadowLayers = selectedChrome.shadowLayers || [];

  const renderSelectedPlateLayer = () => {
    if (!shouldRenderSelectedLayer) return null;

    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.selectedPlateLayer,
          selectedShadowLayers[0],
          {
            shadowOpacity: selectedProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, selectedShadowLayers[0]?.shadowOpacity || 0],
            }),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.selectedPlateShadowNode,
            selectedShadowLayers[1],
            {
              shadowOpacity: selectedProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, selectedShadowLayers[1]?.shadowOpacity || 0],
              }),
            },
          ]}
        >
          <Animated.View
            style={[
              styles.selectedPlateShadowNode,
              selectedShadowLayers[2],
              {
                shadowOpacity: selectedProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, selectedShadowLayers[2]?.shadowOpacity || 0],
                }),
              },
            ]}
          >
            <Animated.View
              style={[
                styles.selectedPlateSurface,
                {
                  opacity: selectedProgress,
                  backgroundColor: selectedChrome.backgroundColor,
                  borderColor: selectedChrome.borderColor,
                  borderTopColor: selectedChrome.borderTopColor,
                  borderBottomColor: selectedChrome.borderBottomColor,
                },
              ]}
            />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    );
  };

  return (
    <Bounceable
      key={day.dateStr}
      onPress={() => onSelectDate?.(day.dateStr)}
      scaleTo={0.94}
      style={styles.dayHit}
    >
      <Text style={[styles.weekday, { color: secondaryText }]}>
        {day.weekday}
      </Text>
      <View style={styles.dayPlateSlot}>
        {renderSelectedPlateLayer()}
        <View
          style={[
            styles.dayPlate,
            isToday && !isSelected && styles.dayPlateToday,
          ]}
        >
          <Text style={[styles.dayText, { color: primaryText }]}>
            {day.dayOfMonth}
          </Text>
        </View>
      </View>
    </Bounceable>
  );
});

export default function WeekDateStrip({
  selectedDate,
  todayStr,
  onSelectDate,
  onScrollLock,
  ac,
  disabled = false,
}) {
  const { t } = useLanguage();
  const weekDragX = useRef(new Animated.Value(0)).current;
  const ignorePressUntilRef = useRef(0);
  const isWeekAnimatingRef = useRef(false);
  const [weekWidth, setWeekWidth] = useState(0);

  const weekdayLabels = useMemo(
    () => WEEKDAY_KEYS.map((key) => t(`schedule.weekdays.${key}`, key)),
    [t],
  );

  const days = useMemo(() => {
    const weekStart = startOfWeekMonday(parseDate(selectedDate || todayStr));
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart.getTime() + index * DAY_MS);
      const dateStr = formatLocalDate(date);
      return {
        date,
        dateStr,
        weekday: weekdayLabels[index],
        dayOfMonth: date.getDate(),
      };
    });
  }, [selectedDate, todayStr, weekdayLabels]);

  const primaryText = ac?.text1 || COLOR.textPrimary;
  const secondaryText = ac?.text2 || COLOR.textSecondary;

  const setWeekSwipeLocked = useCallback(
    (locked) => {
      onScrollLock?.(locked);
    },
    [onScrollLock],
  );

  const settleWeekDrag = useCallback(() => {
    Animated.spring(weekDragX, {
      toValue: 0,
      speed: 18,
      bounciness: 0,
      useNativeDriver: true,
    }).start(() => {
      isWeekAnimatingRef.current = false;
      setWeekSwipeLocked(false);
    });
  }, [setWeekSwipeLocked, weekDragX]);

  const handleWeekLayout = useCallback((event) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0) setWeekWidth(nextWidth);
  }, []);

  const shiftWeek = useCallback(
    (direction) => {
      const sourceDate = selectedDate || todayStr;
      const nextDate = addDays(sourceDate, direction * 7);
      ignorePressUntilRef.current = Date.now() + 260;
      void Haptics.selectionAsync().catch(() => {});
      onSelectDate?.(nextDate);
    },
    [onSelectDate, selectedDate, todayStr],
  );

  const completeWeekSwipe = useCallback(
    (dx) => {
      const width = weekWidth || WEEK_SWIPE_FALLBACK_WIDTH;
      const exitX = dx > 0 ? width : -width;
      const enterX = -exitX;

      isWeekAnimatingRef.current = true;
      ignorePressUntilRef.current = Date.now() + 360;

      Animated.timing(weekDragX, {
        toValue: exitX,
        duration: WEEK_SWIPE_EXIT_MS,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) {
          isWeekAnimatingRef.current = false;
          settleWeekDrag();
          return;
        }

        shiftWeek(dx > 0 ? -1 : 1);
        weekDragX.setValue(enterX);
        Animated.spring(weekDragX, {
          toValue: 0,
          speed: 18,
          bounciness: 0,
          useNativeDriver: true,
        }).start(() => {
          isWeekAnimatingRef.current = false;
          setWeekSwipeLocked(false);
        });
      });
    },
    [setWeekSwipeLocked, settleWeekDrag, shiftWeek, weekDragX, weekWidth],
  );

  const handleDatePress = useCallback(
    (dateStr) => {
      if (disabled) return;
      if (Date.now() < ignorePressUntilRef.current) return;
      onSelectDate?.(dateStr);
    },
    [disabled, onSelectDate],
  );

  const weekPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          !disabled && !isWeekAnimatingRef.current && shouldClaimWeekSwipe(_, gestureState),
        onMoveShouldSetPanResponderCapture: (_, gestureState) =>
          !disabled && !isWeekAnimatingRef.current && shouldClaimWeekSwipe(_, gestureState),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          setWeekSwipeLocked(true);
          weekDragX.stopAnimation();
          weekDragX.setValue(0);
        },
        onPanResponderMove: (_, gestureState) => {
          const width = weekWidth || WEEK_SWIPE_FALLBACK_WIDTH;
          const clampedDx = Math.max(
            -width,
            Math.min(width, gestureState.dx),
          );
          weekDragX.setValue(clampedDx);
        },
        onPanResponderRelease: (_, gestureState) => {
          const { dx } = gestureState;
          const width = weekWidth || WEEK_SWIPE_FALLBACK_WIDTH;
          const shouldCommit = Math.abs(dx) >= width * WEEK_SWIPE_COMMIT_RATIO;

          if (shouldCommit) {
            completeWeekSwipe(dx);
            return;
          }

          settleWeekDrag();
        },
        onPanResponderTerminate: settleWeekDrag,
      }),
    [completeWeekSwipe, setWeekSwipeLocked, settleWeekDrag, weekDragX, weekWidth],
  );

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          transform: [{ translateX: weekDragX }],
        },
      ]}
      onLayout={handleWeekLayout}
      {...weekPanResponder.panHandlers}
    >
      {days.map((day) => {
        const isSelected = day.dateStr === selectedDate;
        const isToday = day.dateStr === todayStr;

        return (
          <WeekDateCell
            key={day.dateStr}
            day={day}
            isSelected={isSelected}
            isToday={isToday}
            onSelectDate={handleDatePress}
            primaryText={primaryText}
            secondaryText={secondaryText}
            isDark={ac?.isDark}
          />
        );
      })}
    </Animated.View>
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
    paddingBottom: 2,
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
  dayPlateSlot: {
    width: DAY_PLATE_W,
    height: DAY_PLATE_H,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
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
  selectedPlateLayer: {
    position: "absolute",
    width: DAY_PLATE_W,
    height: DAY_PLATE_H,
    borderRadius: DAY_PLATE_RADIUS,
    borderCurve: "continuous",
  },
  selectedPlateShadowNode: {
    width: "100%",
    height: "100%",
    borderRadius: DAY_PLATE_RADIUS,
    borderCurve: "continuous",
  },
  selectedPlateSurface: {
    width: "100%",
    height: "100%",
    borderRadius: DAY_PLATE_RADIUS,
    borderWidth: 1,
    borderCurve: "continuous",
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
});
