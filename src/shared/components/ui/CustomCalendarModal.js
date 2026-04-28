import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import Bounceable from "./Bounceable";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const PADDING_ITEMS = Math.floor(VISIBLE_ITEMS / 2);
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
        y: selectedIndex * ITEM_HEIGHT,
        animated: false,
      });
      lastIndexRef.current = selectedIndex;
    }, 40);
    return () => clearTimeout(timer);
  }, [selectedIndex, visible]);

  const commitOffset = useCallback(
    (offsetY) => {
      const index = Math.round(offsetY / ITEM_HEIGHT);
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
          {
            backgroundColor: ac.isDark
              ? "rgba(255,255,255,0.09)"
              : "rgba(60,60,67,0.055)",
            borderColor: ac.isDark
              ? "rgba(255,255,255,0.16)"
              : "rgba(60,60,67,0.08)",
          },
        ]}
      />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollEndDrag={handleScrollEndDrag}
        contentContainerStyle={{
          paddingVertical: ITEM_HEIGHT * PADDING_ITEMS,
        }}
      >
        {data.map((value) => {
          const isSelected = value === selectedValue;
          return (
            <View key={value} style={styles.wheelItem}>
              <Text
                style={[
                  styles.wheelText,
                  {
                    color: isSelected ? ac.text1 : ac.text3,
                    fontWeight: isSelected ? "600" : "500",
                    opacity: isSelected ? 1 : 0.58,
                  },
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
  const overlayBackground = ac.isDark ? "rgba(0,0,0,0.42)" : "rgba(0,0,0,0.26)";
  const accentColor = ac.isDark ? "#FF6B6B" : "#FF3B30";

  const [isRendered, setIsRendered] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [draftDate, setDraftDate] = useState(() => toDateParts(selectedDate));

  const animProgress = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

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

  const closeWithAnimation = useCallback((notifyParent = true) => {
    if (isClosingRef.current) {
      return;
    }
    isClosingRef.current = true;
    Animated.timing(animProgress, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => {
      isClosingRef.current = false;
      setIsRendered(false);
      setIsConfirming(false);
      if (notifyParent) {
        onClose?.();
      }
    });
  }, [animProgress, onClose]);

  useEffect(() => {
    if (visible) {
      if (!isRendered) {
        isClosingRef.current = false;
        setIsRendered(true);
        setIsConfirming(false);
        setDraftDate(toDateParts(selectedDate));
        animProgress.setValue(0);
        Animated.spring(animProgress, {
          toValue: 1,
          friction: 7,
          tension: 80,
          useNativeDriver: true,
        }).start();
      }
      return;
    }

    if (isRendered) {
      closeWithAnimation(false);
    }
  }, [animProgress, closeWithAnimation, isRendered, selectedDate, visible]);

  const handleClose = useCallback(() => {
    closeWithAnimation(true);
  }, [closeWithAnimation]);

  const handleConfirm = useCallback(async () => {
    if (isConfirming) {
      return;
    }

    const nextDate = buildDateString(draftDate);
    setIsConfirming(true);
    try {
      const result = await onDateSelect?.(nextDate);
      if (result === false) {
        setIsConfirming(false);
        return;
      }
      closeWithAnimation(true);
    } catch (error) {
      console.error("[CustomCalendarModal] confirm failed:", error);
      setIsConfirming(false);
    }
  }, [closeWithAnimation, draftDate, isConfirming, onDateSelect]);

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

  if (!isRendered) return null;

  const modalScale = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });
  const modalOpacity = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Modal
      visible={isRendered}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Animated.View
        style={[
          styles.overlay,
          { opacity: modalOpacity, backgroundColor: overlayBackground },
        ]}
      >
        <Bounceable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <Animated.View
          style={[
            styles.container,
            {
              backgroundColor: ac.cardBg,
              shadowColor: ac.shadow,
              shadowOpacity: ac.shadowOpacity,
              transform: [{ scale: modalScale }],
            },
          ]}
        >
          <Text style={[styles.title, { color: ac.text1 }]}>{title || "选择日期"}</Text>
          <Text style={[styles.datePreview, { color: ac.text2 }]}>
            {draftDate.year}年 {draftDate.month}月 {draftDate.day}日
          </Text>

          <View style={styles.wheelRow}>
            <DateWheelColumn
              data={years}
              selectedValue={draftDate.year}
              onValueChange={(year) => updateDraft({ year })}
              visible={visible}
              suffix="年"
              width={108}
              ac={ac}
            />
            <DateWheelColumn
              data={months}
              selectedValue={draftDate.month}
              onValueChange={(month) => updateDraft({ month })}
              visible={visible}
              suffix="月"
              width={84}
              ac={ac}
            />
            <DateWheelColumn
              data={days}
              selectedValue={draftDate.day}
              onValueChange={(day) => updateDraft({ day })}
              visible={visible}
              suffix="日"
              width={84}
              ac={ac}
            />
          </View>

          <View style={styles.actions}>
            <Bounceable
              onPress={handleClose}
              disabled={isConfirming}
              contentStyle={styles.cancelButton}
            >
              <Text style={[styles.cancelText, { color: ac.text2 }]}>取消</Text>
            </Bounceable>
            <Bounceable
              onPress={handleConfirm}
              disabled={isConfirming}
              contentStyle={[styles.confirmButton, { backgroundColor: accentColor }]}
            >
              <Text style={styles.confirmText}>{isConfirming ? "保存中" : "确定"}</Text>
            </Bounceable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    width: 326,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 16,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    textAlign: "center",
  },
  datePreview: {
    marginTop: 6,
    marginBottom: 14,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
    textAlign: "center",
  },
  wheelRow: {
    height: WHEEL_HEIGHT,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    overflow: "hidden",
  },
  wheelColumn: {
    height: WHEEL_HEIGHT,
    overflow: "hidden",
    position: "relative",
  },
  wheelHighlight: {
    position: "absolute",
    top: ITEM_HEIGHT * PADDING_ITEMS,
    left: 4,
    right: 4,
    height: ITEM_HEIGHT,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    zIndex: 1,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  wheelText: {
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.1,
    fontVariant: ["tabular-nums"],
  },
  wheelSuffix: {
    fontSize: 13,
    fontWeight: "500",
  },
  actions: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  cancelButton: {
    height: 38,
    minWidth: 92,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(60,60,67,0.06)",
  },
  confirmButton: {
    height: 38,
    minWidth: 112,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
  },
  confirmText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
});

export default CustomCalendarModal;
