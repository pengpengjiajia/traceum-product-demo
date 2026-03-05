/**
 * WheelPicker - 滚动选择器
 *
 * 统一了 ActionDetailModal 和 ActionCalendarView 中两个版本的差异：
 * - visibleItems: 可见行数（默认 5）
 * - 样式全部内聚，不依赖外部 styles
 *
 * 使用方：ActionDetailModal, ActionCalendarView
 */

import React, { useRef, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';

const ITEM_HEIGHT = 40;

// 预生成数据
export const HOURS = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
export const MINUTES = Array.from({ length: 12 }, (_, i) => (i * 5).toString().padStart(2, '0'));

const WheelPicker = ({ data, selectedValue, onValueChange, visible, visibleItems = 5 }) => {
    const scrollViewRef = useRef(null);
    const selectedIndex = data.indexOf(selectedValue) >= 0 ? data.indexOf(selectedValue) : 0;
    const paddingItems = Math.floor(visibleItems / 2);

    useEffect(() => {
        // When visible changes to true (modal opening) or selectedValue changes, scroll to position
        const shouldScroll = visible !== undefined ? visible : true;
        if (shouldScroll) {
            setTimeout(() => {
                scrollViewRef.current?.scrollTo({
                    y: selectedIndex * ITEM_HEIGHT,
                    animated: false,
                });
            }, 50);
        }
    }, [visible, selectedValue]);

    const handleMomentumScrollEnd = (event) => {
        const offsetY = event.nativeEvent.contentOffset.y;
        const index = Math.round(offsetY / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
        if (data[clampedIndex] !== selectedValue) {
            onValueChange(data[clampedIndex]);
        }
    };

    return (
        <View style={[wpStyles.container, { height: ITEM_HEIGHT * visibleItems }]}>
            <View style={[wpStyles.highlight, { top: ITEM_HEIGHT * paddingItems, height: ITEM_HEIGHT }]} />
            <ScrollView
                ref={scrollViewRef}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumScrollEnd}
                contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * paddingItems }}
            >
                {data.map((item, index) => (
                    <View key={index} style={[wpStyles.item, { height: ITEM_HEIGHT }]}>
                        <Text style={[
                            wpStyles.itemText,
                            item === selectedValue && wpStyles.itemTextSelected,
                        ]}>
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
        overflow: 'hidden',
        width: 70,
    },
    highlight: {
        position: 'absolute',
        width: '100%',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#eee',
        backgroundColor: '#fafafa',
    },
    item: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemText: {
        fontSize: 18,
        color: '#ccc',
        fontWeight: '400',
    },
    itemTextSelected: {
        color: '#007AFF',
        fontWeight: '600',
    },
});

export default WheelPicker;
