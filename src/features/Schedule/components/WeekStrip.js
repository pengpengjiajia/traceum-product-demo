/**
 * WeekStrip - 迷你周历条组件（支持左右滑动切换周）
 * 从 DaseinView 中提取的独立组件
 */

import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity,
    Dimensions, PanResponder, Animated, Easing,
} from 'react-native';

const STRIP_WIDTH = Dimensions.get('window').width - 32;

const WeekStrip = ({ selectedDate, onSelectDate, weekOffset, onWeekChange, onScrollLock }) => {
    const getWeekDays = useCallback((offset) => {
        const today = new Date();
        const dayOfWeek = today.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const days = [];
        const labels = ['一', '二', '三', '四', '五', '六', '日'];

        for (let i = 0; i < 7; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() + mondayOffset + (offset * 7) + i);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            days.push({
                label: labels[i],
                date: d.getDate(),
                fullDate: `${y}-${m}-${dd}`,
                isToday: d.toDateString() === today.toDateString(),
            });
        }
        return days;
    }, []);

    const weekData = useMemo(() => getWeekDays(weekOffset), [weekOffset, getWeekDays]);

    const slideAnim = useRef(new Animated.Value(0)).current;
    const opacityAnim = useRef(new Animated.Value(1)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const isSwiping = useRef(false);
    const weekOffsetRef = useRef(weekOffset);
    weekOffsetRef.current = weekOffset;

    const onWeekChangeRef = useRef(onWeekChange);
    onWeekChangeRef.current = onWeekChange;

    const dragProgress = slideAnim.interpolate({
        inputRange: [-STRIP_WIDTH, 0, STRIP_WIDTH],
        outputRange: [0.3, 1, 0.3],
        extrapolate: 'clamp',
    });
    const dragScale = slideAnim.interpolate({
        inputRange: [-STRIP_WIDTH, 0, STRIP_WIDTH],
        outputRange: [0.92, 1, 0.92],
        extrapolate: 'clamp',
    });

    const animateOut = (toX, cb) => {
        Animated.parallel([
            Animated.timing(slideAnim, {
                toValue: toX,
                duration: 200,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 0.88,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start(cb);
    };

    const animateIn = (fromX) => {
        slideAnim.setValue(fromX);
        opacityAnim.setValue(0);
        scaleAnim.setValue(0.88);
        Animated.parallel([
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 250,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
                toValue: 1,
                duration: 250,
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 250,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => false,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: (_, gs) => Math.abs(gs.dx) > 5,
            onPanResponderTerminationRequest: () => false,
            onShouldBlockNativeResponder: () => true,
            onPanResponderGrant: () => {
                isSwiping.current = false;
                onScrollLock?.(true);
            },
            onPanResponderMove: (_, gs) => {
                if (!isSwiping.current && Math.abs(gs.dx) > 5) {
                    isSwiping.current = true;
                }
                if (isSwiping.current) {
                    slideAnim.setValue(gs.dx);
                    const progress = Math.min(Math.abs(gs.dx) / STRIP_WIDTH, 1);
                    opacityAnim.setValue(1 - progress * 0.7);
                    scaleAnim.setValue(1 - progress * 0.12);
                }
            },
            onPanResponderRelease: (_, gs) => {
                if (!isSwiping.current) return;
                isSwiping.current = false;

                const currentOffset = weekOffsetRef.current;
                const threshold = STRIP_WIDTH * 0.2;
                if (gs.dx > threshold || (gs.dx > 30 && gs.vx > 0.3)) {
                    animateOut(STRIP_WIDTH, () => {
                        onWeekChangeRef.current?.(currentOffset - 1);
                        animateIn(-STRIP_WIDTH * 0.4);
                    });
                } else if (gs.dx < -threshold || (gs.dx < -30 && gs.vx < -0.3)) {
                    animateOut(-STRIP_WIDTH, () => {
                        onWeekChangeRef.current?.(currentOffset + 1);
                        animateIn(STRIP_WIDTH * 0.4);
                    });
                } else {
                    Animated.parallel([
                        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, bounciness: 6 }),
                        Animated.timing(opacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
                        Animated.timing(scaleAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
                    ]).start();
                }
                onScrollLock?.(false);
            },
            onPanResponderTerminate: () => {
                isSwiping.current = false;
                onScrollLock?.(false);
                Animated.parallel([
                    Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true }),
                    Animated.timing(opacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
                    Animated.timing(scaleAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
                ]).start();
            },
        })
    ).current;

    const renderDay = useCallback((d, i) => {
        const isSelected = d.fullDate === selectedDate;
        return (
            <TouchableOpacity key={d.fullDate} style={wsStyles.weekDay} onPress={() => onSelectDate?.(d.fullDate)} activeOpacity={0.6}>
                <Text style={[wsStyles.weekLabel, (d.isToday || isSelected) && wsStyles.weekLabelToday]}>
                    {d.label}
                </Text>
                <View style={[
                    wsStyles.weekDateCircle,
                    d.isToday && wsStyles.weekDateCircleToday,
                    isSelected && !d.isToday && { backgroundColor: '#6366F120', borderWidth: 1.5, borderColor: '#6366F1' },
                ]}>
                    <Text style={[
                        wsStyles.weekDate,
                        d.isToday && wsStyles.weekDateToday,
                        isSelected && !d.isToday && { color: '#6366F1', fontWeight: '700' },
                    ]}>
                        {d.date}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    }, [selectedDate, onSelectDate]);

    return (
        <View style={{ overflow: 'hidden' }} {...panResponder.panHandlers}>
            <Animated.View style={[
                wsStyles.weekStrip,
                {
                    transform: [
                        { translateX: slideAnim },
                        { scale: scaleAnim },
                    ],
                    opacity: opacityAnim,
                },
            ]}>
                {weekData.map(renderDay)}
            </Animated.View>
        </View>
    );
};

const wsStyles = StyleSheet.create({
    weekStrip: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    weekDay: {
        alignItems: 'center',
        flex: 1,
    },
    weekLabel: {
        fontSize: 11,
        fontWeight: '500',
        color: '#9CA3AF',
        marginBottom: 4,
    },
    weekLabelToday: {
        color: '#6366F1',
        fontWeight: '600',
    },
    weekDateCircle: {
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    weekDateCircleToday: {
        backgroundColor: '#6366F1',
    },
    weekDate: {
        fontSize: 14,
        fontWeight: '500',
        color: '#6B7280',
    },
    weekDateToday: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
});

export default WeekStrip;
export { STRIP_WIDTH };
