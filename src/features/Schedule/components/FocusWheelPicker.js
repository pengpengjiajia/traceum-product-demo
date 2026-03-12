/**
 * FocusWheelPicker.js
 * 
 * 专注计时器滚轮选择组件
 * - WheelPicker: 分钟数选择器 (1, 5, 10, 15 ... 120)
 * - GenericWheelPicker: 通用滚轮 (小时/分钟等)
 */

import React, { useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';

const ITEM_HEIGHT = 50;
const VISIBLE_ITEMS = 3;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

// 时间选项（分钟）：1, 5, 10, 15, 20 ... 120
const MINUTE_OPTIONS = [1];
for (let i = 5; i <= 120; i += 5) MINUTE_OPTIONS.push(i);

// 通用数据
export const HOURS = Array.from({ length: 24 }, (_, i) => i);
export const MINUTES_FULL = Array.from({ length: 12 }, (_, i) => i * 5);

// =============================================
// 分钟滚轮选择器
// =============================================
export const WheelPicker = ({ selectedValue, onValueChange }) => {
    const scrollRef = useRef(null);
    const initialIndex = MINUTE_OPTIONS.indexOf(selectedValue);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        if (scrollRef.current && !hasScrolledRef.current) {
            const offset = Math.max(0, initialIndex) * ITEM_HEIGHT;
            setTimeout(() => {
                scrollRef.current?.scrollTo({ y: offset, animated: false });
                hasScrolledRef.current = true;
            }, 50);
        }
    }, [initialIndex]);

    const handleMomentumEnd = useCallback((e) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, MINUTE_OPTIONS.length - 1));
        if (MINUTE_OPTIONS[clampedIndex] !== selectedValue) {
            onValueChange(MINUTE_OPTIONS[clampedIndex]);
        }
    }, [selectedValue, onValueChange]);

    // 每格振动
    const lastSnapRef = useRef(Math.max(0, initialIndex));
    const handleScroll = useCallback((e) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        if (index !== lastSnapRef.current && index >= 0 && index < MINUTE_OPTIONS.length) {
            lastSnapRef.current = index;
            Haptics.selectionAsync();
        }
    }, []);

    return (
        <View style={wheelStyles.container}>
            <View style={wheelStyles.highlight} pointerEvents="none" />
            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumEnd}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                contentContainerStyle={{
                    paddingVertical: ITEM_HEIGHT * 1,
                }}
            >
                {MINUTE_OPTIONS.map((min) => {
                    const isSelected = min === selectedValue;
                    return (
                        <View key={min} style={wheelStyles.item}>
                            <Text style={[
                                wheelStyles.itemText,
                                isSelected && wheelStyles.itemTextSelected,
                                !isSelected && wheelStyles.itemTextDim,
                            ]}>
                                {min}
                            </Text>
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
};

// =============================================
// 通用滚轮选择器（支持任意数据）
// =============================================
export const GenericWheelPicker = ({ data, selectedValue, onValueChange, formatLabel }) => {
    const scrollRef = useRef(null);
    const initialIndex = data.indexOf(selectedValue);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        if (scrollRef.current && !hasScrolledRef.current) {
            const offset = Math.max(0, initialIndex) * ITEM_HEIGHT;
            setTimeout(() => {
                scrollRef.current?.scrollTo({ y: offset, animated: false });
                hasScrolledRef.current = true;
            }, 50);
        }
    }, [initialIndex]);

    useEffect(() => {
        if (scrollRef.current && hasScrolledRef.current) {
            const idx = data.indexOf(selectedValue);
            if (idx >= 0) {
                scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: true });
            }
        }
    }, [selectedValue]);

    const handleMomentumEnd = useCallback((e) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
        if (data[clampedIndex] !== selectedValue) {
            onValueChange(data[clampedIndex]);
        }
    }, [selectedValue, onValueChange, data]);

    // 每格振动
    const lastSnapRef = useRef(Math.max(0, initialIndex));
    const handleScroll = useCallback((e) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        if (index !== lastSnapRef.current && index >= 0 && index < data.length) {
            lastSnapRef.current = index;
            Haptics.selectionAsync();
        }
    }, [data.length]);

    return (
        <View style={wheelStyles.container}>
            <View style={wheelStyles.highlight} pointerEvents="none" />
            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumEnd}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 1 }}
            >
                {data.map((val) => {
                    const isSelected = val === selectedValue;
                    const label = formatLabel ? formatLabel(val) : String(val);
                    return (
                        <View key={val} style={wheelStyles.item}>
                            <Text style={[
                                wheelStyles.itemText,
                                isSelected && wheelStyles.itemTextSelected,
                                !isSelected && wheelStyles.itemTextDim,
                            ]}>
                                {label}
                            </Text>
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
};

export const pad2 = (n) => String(n).padStart(2, '0');

const wheelStyles = StyleSheet.create({
    container: {
        height: WHEEL_HEIGHT,
        width: 140,
        alignSelf: 'center',
        position: 'relative',
    },
    highlight: {
        position: 'absolute',
        top: ITEM_HEIGHT * 1,
        left: 0,
        right: 0,
        height: ITEM_HEIGHT,
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 12,
        zIndex: 1,
    },
    item: {
        height: ITEM_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemText: {
        fontSize: 32,
        fontWeight: '300',
        color: 'rgba(0,0,0,0.18)',
        fontVariant: ['tabular-nums'],
    },
    itemTextSelected: {
        color: '#1C1C1E',
        fontWeight: '400',
        fontSize: 36,
    },
    itemTextDim: {
        fontSize: 28,
    },
});
