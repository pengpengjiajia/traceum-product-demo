import React, { useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, PanResponder, Animated } from 'react-native';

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
    onDragStart,
    onDragEnd,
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

    // 持久化值，防止拖拽跳动
    const lastLeft = useRef(initialLayout.left);
    const lastWidth = useRef(initialLayout.width);
    const isDragging = useRef(false);

    // 拖拽开始时的快照
    const dragStartLeft = useRef(0);
    const dragStartWidth = useRef(0);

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
        if (!isDragging.current) {
            const layout = getLayout();
            Animated.parallel([
                Animated.spring(animLeft, { toValue: layout.left, useNativeDriver: false, damping: 20, stiffness: 200 }),
                Animated.spring(animWidth, { toValue: layout.width, useNativeDriver: false, damping: 20, stiffness: 200 }),
            ]).start();
            lastLeft.current = layout.left;
            lastWidth.current = layout.width;
        }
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

    // ===== 左侧拖拽 PanResponder =====
    const panResponderLeft = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onShouldBlockNativeResponder: () => true,
            onPanResponderGrant: () => {
                isDragging.current = true;
                if (onDragStart) onDragStart();
                dragStartLeft.current = lastLeft.current;
                dragStartWidth.current = lastWidth.current;
                animLeft.setOffset(dragStartLeft.current);
                animWidth.setOffset(dragStartWidth.current);
                animLeft.setValue(0);
                animWidth.setValue(0);
            },
            onPanResponderMove: (evt, gestureState) => {
                const dw = currentDayWidthRef.current;
                let dx = gestureState.dx;
                let newWidth = dragStartWidth.current - dx;
                if (newWidth < dw) {
                    newWidth = dw;
                    dx = dragStartWidth.current - dw;
                }
                animLeft.setValue(dx);
                animWidth.setValue(-dx);
            },
            onPanResponderRelease: (evt, gestureState) => {
                animLeft.flattenOffset();
                animWidth.flattenOffset();
                if (onDragEnd) onDragEnd();

                // 微小移动视为点击
                if (Math.abs(gestureState.dx) < 5 && Math.abs(gestureState.dy) < 5) {
                    isDragging.current = false;
                    if (onPress) onPress();
                    return;
                }

                const dw = currentDayWidthRef.current;
                const currentEndDate = currentEndDateRef.current;
                const currentTimelineStart = currentTimelineStartRef.current;
                const currentItem = currentItemRef.current;

                // Snap to Grid
                const daysShift = Math.round(animLeft._value / dw);
                const snappedLeft = daysShift * dw;

                // 计算新开始日期
                const newStartDate = new Date(currentTimelineStart);
                newStartDate.setDate(currentTimelineStart.getDate() + daysShift);

                // 验证
                if (newStartDate > currentEndDate) {
                    isDragging.current = false;
                    animLeft.setValue(lastLeft.current);
                    animWidth.setValue(lastWidth.current);
                    return;
                }

                const newDuration = getDaysDiff(currentEndDate, newStartDate) + 1;
                const snappedWidth = newDuration * dw;

                Animated.parallel([
                    Animated.spring(animLeft, { toValue: snappedLeft, useNativeDriver: false, damping: 20, stiffness: 200 }),
                    Animated.spring(animWidth, { toValue: snappedWidth, useNativeDriver: false, damping: 20, stiffness: 200 }),
                ]).start();

                lastLeft.current = snappedLeft;
                lastWidth.current = snappedWidth;
                isDragging.current = false;

                const newStartStr = newStartDate.toISOString().split('T')[0];
                if (newStartStr !== currentItem.start_date) {
                    onUpdate(currentItem.id, currentItem.title, currentItem.content, newStartStr, currentItem.end_date);
                }
            },
            onPanResponderTerminate: () => {
                if (onDragEnd) onDragEnd();
                isDragging.current = false;
            },
        })
    ).current;

    // ===== 右侧拖拽 PanResponder =====
    const panResponderRight = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => false,
            onShouldBlockNativeResponder: () => true,
            onPanResponderGrant: () => {
                isDragging.current = true;
                if (onDragStart) onDragStart();
                dragStartWidth.current = lastWidth.current;
                animWidth.setOffset(dragStartWidth.current);
                animWidth.setValue(0);
            },
            onPanResponderMove: (evt, gestureState) => {
                const dw = currentDayWidthRef.current;
                let dx = gestureState.dx;
                if (dragStartWidth.current + dx < dw) {
                    return;
                }
                animWidth.setValue(dx);
            },
            onPanResponderRelease: (evt, gestureState) => {
                animWidth.flattenOffset();
                if (onDragEnd) onDragEnd();

                if (Math.abs(gestureState.dx) < 5 && Math.abs(gestureState.dy) < 5) {
                    isDragging.current = false;
                    if (onPress) onPress();
                    return;
                }

                const dw = currentDayWidthRef.current;
                const currentStartDate = currentStartDateRef.current;
                const currentItem = currentItemRef.current;

                const durationDays = Math.round(animWidth._value / dw);
                const safeDuration = durationDays < 1 ? 1 : durationDays;
                const snappedWidth = safeDuration * dw;

                Animated.spring(animWidth, { toValue: snappedWidth, useNativeDriver: false, damping: 20, stiffness: 200 }).start();

                lastWidth.current = snappedWidth;
                isDragging.current = false;

                const newEndDate = new Date(currentStartDate);
                newEndDate.setDate(currentStartDate.getDate() + safeDuration - 1);
                const newEndStr = newEndDate.toISOString().split('T')[0];

                if (newEndStr !== currentItem.end_date) {
                    onUpdate(currentItem.id, currentItem.title, currentItem.content, currentItem.start_date, newEndStr);
                }
            },
            onPanResponderTerminate: () => {
                if (onDragEnd) onDragEnd();
                isDragging.current = false;
            },
        })
    ).current;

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
                            borderColor: item.status === 'done' ? '#E0E0E0' : (COLORS?.accent || '#9AADBC'), // Stronger border
                            borderWidth: 1, // Refined width
                            overflow: 'hidden', // IMPORTANT: Clip the sticky text when it reaches end of bar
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

                {/* 左侧拖拽柄 */}
                <View
                    {...panResponderLeft.panHandlers}
                    style={styles.handleLeft}
                >
                    <View style={styles.handleIndicator} />
                </View>

                {/* 右侧拖拽柄 */}
                <View
                    {...panResponderRight.panHandlers}
                    style={styles.handleRight}
                >
                    <View style={styles.handleIndicator} />
                </View>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    bar: {
        flex: 1,
        height: 40,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 8,
        borderWidth: 1.5,
        paddingHorizontal: 12,
    },
    title: {
        flex: 1,
        fontSize: 13,
        fontWeight: '600',
    },
    handleLeft: {
        position: 'absolute',
        left: -10,
        top: 0,
        bottom: 0,
        width: 28,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 30,
    },
    handleRight: {
        position: 'absolute',
        right: -10,
        top: 0,
        bottom: 0,
        width: 28,
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 30,
    },
    handleIndicator: {
        width: 5,
        height: 22,
        backgroundColor: '#4285F4',
        borderRadius: 3,
        opacity: 0.7,
    },
});

export default TimelineItem;
