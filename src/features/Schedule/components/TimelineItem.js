import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';

/**
 * TimelineItem 组件 - 甘特图拖拽条
 * 使用 React Native 原生 Animated API（避免 Reanimated 版本冲突）
 */
const TimelineItem = ({
    item,
    timelineStart,
    dayWidth,
    onUpdate,
    onPress,

    milestones = [], // NEW: Array of milestones with target_date/end_date
    scrollX, // NEW: Horizontal scroll position
    COLORS, // NEW: Theme Colors
}) => {
    // ... (Existing Date Parsing and Layout Logic)

    // ===== 日期解析工具 =====
    const parseDate = useCallback((dateStr) => {
        if (!dateStr) return new Date();
        if (dateStr instanceof Date) {
            const d = new Date(dateStr);
            d.setHours(0, 0, 0, 0);
            return d;
        }
        if (typeof dateStr === 'string' && dateStr.includes('-')) {
            const [y, m, d] = dateStr.split('-').map(Number);
            return new Date(y, m - 1, d);
        }
        return new Date();
    }, []);

    const getDaysDiff = useCallback((d1, d2) => Math.round((d1 - d2) / (1000 * 60 * 60 * 24)), []);

    // Memoize parsed dates
    const startDate = useMemo(() => parseDate(item.start_date), [item.start_date, parseDate]);
    const endDate = useMemo(() => parseDate(item.end_date), [item.end_date, parseDate]);
    const timelineStartNorm = useMemo(() => parseDate(
        timelineStart instanceof Date ? timelineStart.toISOString().split('T')[0] : timelineStart
    ), [timelineStart, parseDate]);

    // ===== 计算初始布局 =====
    const getLayout = useCallback(() => {
        const diffDaysStart = getDaysDiff(startDate, timelineStartNorm);
        let durationDays = getDaysDiff(endDate, startDate) + 1;
        if (durationDays < 1) durationDays = 1;
        return {
            left: diffDaysStart * dayWidth,
            width: durationDays * dayWidth,
        };
    }, [startDate, endDate, timelineStartNorm, dayWidth, getDaysDiff]);

    const initialLayout = useMemo(() => getLayout(), [getLayout]);

    // ===== Animated Values =====
    const animLeft = useRef(new Animated.Value(initialLayout.left)).current;
    const animWidth = useRef(new Animated.Value(initialLayout.width)).current;

    // 持久化值
    const lastLeft = useRef(initialLayout.left);
    const lastWidth = useRef(initialLayout.width);

    // Refs for current values (avoid stale closures)
    const currentDayWidthRef = useRef(dayWidth);
    const currentEndDateRef = useRef(endDate);
    const currentStartDateRef = useRef(startDate);
    const currentTimelineStartRef = useRef(timelineStartNorm);
    const currentItemRef = useRef(item);

    useEffect(() => {
        currentDayWidthRef.current = dayWidth;
        currentEndDateRef.current = endDate;
        currentStartDateRef.current = startDate;
        currentTimelineStartRef.current = timelineStartNorm;
        currentItemRef.current = item;
    }, [dayWidth, endDate, startDate, timelineStartNorm, item]);

    // 同步 props 变化
    useEffect(() => {
        const layout = getLayout();
        Animated.parallel([
            Animated.spring(animLeft, { toValue: layout.left, useNativeDriver: false, damping: 20, stiffness: 200 }),
            Animated.spring(animWidth, { toValue: layout.width, useNativeDriver: false, damping: 20, stiffness: 200 }),
        ]).start();
        lastLeft.current = layout.left;
        lastWidth.current = layout.width;
    }, [item.start_date, item.end_date, timelineStart, dayWidth]);

    // ===== STICKY LABEL LOGIC =====
    // Calculate difference between Scroll Position and Item Left Position
    // diff < 0: Item is to the right of screen edge (normal)
    // diff > 0: Item has scrolled partially off-screen to the left (sticky needed)
    const stickyTranslateX = scrollX ? Animated.subtract(scrollX, animLeft).interpolate({
        inputRange: [-99999, 0, 99999], // Standard clamp logic
        outputRange: [0, 0, 99999],     // Only positive values
        extrapolate: 'clamp'
    }) : 0;

    // Safety padding for sticky text so it doesn't hit the left edge immediately
    const textPaddingLeft = 12;



    return (
        <View style={{ flexDirection: 'row', height: 48, alignItems: 'center', marginBottom: 8 }}>
            <Animated.View
                style={{
                    position: 'absolute',
                    left: animLeft,
                    width: animWidth,
                    height: 40,
                }}
            >
                {/* 主体条 */}
                <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={onPress}
                    style={[
                        styles.bar,
                        {
                            backgroundColor: item.status === 'done' ? '#F5F5F5' : '#E8F4FD',
                            // Removed border for cleaner look
                            overflow: 'hidden',
                        },
                    ]}
                >
                    <Animated.Text
                        style={[
                            styles.title,
                            {
                                color: item.status === 'done' ? '#999' : '#333',
                                transform: [{ translateX: stickyTranslateX }] // Apply Sticky Translation
                            },
                        ]}
                        numberOfLines={1}
                    >
                        {item.title}
                    </Animated.Text>

                    {/* Milestone Diamond Markers (Remain absolute, no sticky needed normally) */}
                    {milestones.map((m) => {
                        const milestoneDate = m.target_date || m.end_date;
                        if (!milestoneDate) return null;

                        const mDate = parseDate(milestoneDate);
                        const itemStart = parseDate(item.start_date);
                        const itemEnd = parseDate(item.end_date);

                        // Only show if milestone is within project range
                        if (mDate < itemStart || mDate > itemEnd) return null;

                        const daysFromStart = getDaysDiff(mDate, itemStart);
                        const totalDays = getDaysDiff(itemEnd, itemStart) + 1;
                        const positionPercent = totalDays > 0 ? (daysFromStart / totalDays) * 100 : 0;

                        return (
                            <View
                                key={m.id}
                                style={{
                                    position: 'absolute',
                                    left: `${positionPercent}%`,
                                    top: -6,
                                    width: 12,
                                    height: 12,
                                    transform: [{ rotate: '45deg' }],
                                    backgroundColor: m.is_completed ? '#34C759' : '#FF9500',
                                    borderWidth: 2,
                                    borderColor: '#FFF',
                                }}
                            />
                        );
                    })}
                </TouchableOpacity>


            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    bar: {
        flex: 1,
        height: 36, // Slightly reduced height from 40
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 18, // Pill shape
        borderWidth: 0, // Remove thick border
        paddingHorizontal: 16,

        // Shadow for depth
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },
    title: {
        flex: 1,
        fontSize: 13,
        fontWeight: '700', // Bolder font
        letterSpacing: 0.5,
    },

});

export default TimelineItem;
