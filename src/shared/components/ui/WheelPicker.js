/**
 * WheelPicker - 滚动选择器
 *
 * 统一了 ActionDetailModal 和 ActionCalendarView 中两个版本的差异：
 * - visibleItems: 可见行数（默认 5）
 * - 样式全部内聚，不依赖外部 styles
 *
 * 使用方：ActionDetailModal, ActionCalendarView
 */

import React, { useRef, useEffect, useCallback } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import {
  WHEEL_PICKER_COLUMN_WIDTH,
  WHEEL_PICKER_ITEM_HEIGHT,
  WHEEL_PICKER_VISIBLE_ITEMS,
  getWheelPickerHighlightColors,
  getWheelPickerTextState,
} from "./wheelPickerTokens";

// 预生成数据
export const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, "0"));
export const MINUTES = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, "0"));

const WheelPicker = ({
  data,
  selectedValue,
  onValueChange,
  visible,
  visibleItems = WHEEL_PICKER_VISIBLE_ITEMS,
  width = WHEEL_PICKER_COLUMN_WIDTH,
  ac: providedColors,
}) => {
  const adaptiveColors = useAdaptiveColors("schedule");
  const ac = providedColors || adaptiveColors;
  const scrollViewRef = useRef(null);
  const selectedIndex = data.indexOf(selectedValue) >= 0 ? data.indexOf(selectedValue) : 0;
  const paddingItems = Math.floor(visibleItems / 2);

  useEffect(() => {
    const shouldScroll = visible !== undefined ? visible : true;
    if (shouldScroll) {
      const timer = setTimeout(() => {
        scrollViewRef.current?.scrollTo({
          y: selectedIndex * WHEEL_PICKER_ITEM_HEIGHT,
          animated: false,
        });
      }, 50);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [selectedIndex, visible]);

  const commitOffset = useCallback((offsetY) => {
    const index = Math.round(offsetY / WHEEL_PICKER_ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
    if (data[clampedIndex] !== selectedValue) {
      onValueChange(data[clampedIndex]);
    }
  }, [data, onValueChange, selectedValue]);

  const handleMomentumScrollEnd = (event) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    commitOffset(offsetY);
  };

  const handleScrollEndDrag = (event) => {
    commitOffset(event.nativeEvent.contentOffset.y);
  };

  return (
    <View
      style={[
        wpStyles.container,
        {
          height: WHEEL_PICKER_ITEM_HEIGHT * visibleItems,
          width,
        },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          wpStyles.highlight,
          {
            top: WHEEL_PICKER_ITEM_HEIGHT * paddingItems,
            height: WHEEL_PICKER_ITEM_HEIGHT,
          },
          getWheelPickerHighlightColors(ac),
        ]}
      />
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_PICKER_ITEM_HEIGHT}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        onScrollEndDrag={handleScrollEndDrag}
        contentContainerStyle={{
          paddingVertical: WHEEL_PICKER_ITEM_HEIGHT * paddingItems,
        }}
      >
        {data.map((item, index) => (
          <View key={index} style={wpStyles.item}>
            <Text
              style={[
                wpStyles.itemText,
                getWheelPickerTextState(ac, item === selectedValue),
              ]}
            >
              {item}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const wpStyles = StyleSheet.create({
  container: {
    overflow: "hidden",
    position: "relative",
  },
  highlight: {
    position: "absolute",
    left: 4,
    right: 4,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    zIndex: 1,
  },
  item: {
    height: WHEEL_PICKER_ITEM_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
  },
  itemText: {
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.1,
    fontVariant: ["tabular-nums"],
  },
});

export default WheelPicker;
