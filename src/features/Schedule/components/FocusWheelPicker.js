/**
 * FocusWheelPicker.js
 * 
 * 专注计时器滚轮选择组件
 * - WheelPicker: 分钟数选择器 (1, 5, 10, 15 ... 120)
 */

import React, { useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';

import { COLOR, FONT, RADIUS, SHADOW } from "@shared/theme";

const ITEM_HEIGHT = 50;
const VISIBLE_ITEMS = 3;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

// 时间选项（分钟）：1, 5, 10, 15, 20 ... 120
const MINUTE_OPTIONS = [1];
for (let i = 5; i <= 120; i += 5) MINUTE_OPTIONS.push(i);

// 通用数据
export const HOURS = Array.from({ length: 24 }, (_, i) => i);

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
                style={wheelStyles.scroll}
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



export const pad2 = (n) => String(n).padStart(2, '0');

const wheelStyles = StyleSheet.create({
    container: {
        height: WHEEL_HEIGHT,
        width: 108,
        alignSelf: 'center',
        position: 'relative',
    },
    highlight: {
        position: 'absolute',
        top: ITEM_HEIGHT * 1,
        left: 6,
        right: 6,
        height: ITEM_HEIGHT,
        backgroundColor: COLOR.card,
        borderRadius: RADIUS.standard,
        borderCurve: "continuous",
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: COLOR.rimLight,
        zIndex: 0,
        ...SHADOW.light,
    },
    scroll: {
        position: 'relative',
        zIndex: 1,
    },
    item: {
        height: ITEM_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemText: {
        fontSize: 32,
        fontWeight: FONT.regular,
        color: COLOR.textDisabled,
        fontVariant: ['tabular-nums'],
    },
    itemTextSelected: {
        color: COLOR.textPrimary,
        fontWeight: FONT.regular,
        fontSize: 38,
    },
    itemTextDim: {
        fontSize: 28,
    },
});
