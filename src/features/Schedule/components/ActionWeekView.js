/**
 * ActionWeekView.js
 * 
 * 行动周视图 - 仿苹果日历风格的周时间表视图
 * 与 ActionCalendarView（日视图）保持一致的设计语言
 * 
 * ⚠️ 事件拖动架构说明（与日视图一致，勿误改）：
 * WeekEventBlock 使用 View + PanResponder（非 Pressable / TouchableOpacity）
 * - 同一触摸序列完成：长按检测 → 拖动追踪 → 保存
 * - onPanResponderTerminationRequest 与 ScrollView 协商
 * - 长按前允许 ScrollView 接管（滚动），长按后拒绝（拖动）
 */

import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, ScrollView, PanResponder, StyleSheet, Dimensions, Animated } from 'react-native';
import { format, addDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import * as Haptics from 'expo-haptics';
import { shouldShowActionOnDate } from '../utils/actionDateFilter';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// 布局常量
const HOUR_HEIGHT = 50;                    // 每小时高度（与日视图 DEFAULT_HOUR_HEIGHT 对齐）
const TIME_LABEL_WIDTH = 44;               // 时间标签宽度（精简版）
const HEADER_HEIGHT = 56;                  // 日期头部高度
const COLUMN_GAP = 1;                      // 列间距（使用分隔线）
const DAYS_TO_SHOW = 7;                    // 可视7天（完整一周）
const RENDER_DAYS = DAYS_TO_SHOW + 2;      // 渲染9天（左右各1天缓冲 → Apple Calendar 单天滑入效果）
const COLUMN_WIDTH = (SCREEN_WIDTH - TIME_LABEL_WIDTH - 16) / DAYS_TO_SHOW; // 每列宽度

// 颜色常量 - 与日视图统一
const COLORS = {
    gridLine: '#F0F0F5',
    gridLineHalf: '#F8F8FA',
    currentTimeLine: '#FF3B30',
    eventDefault: '#007AFF',
    text: '#1C1C1E',
    textSecondary: '#8E8E93',
    background: '#FFFFFF',
    todayBg: '#007AFF',
    headerBg: '#FAFAFA',
};

// 24小时固定数组（模块级，避免每次渲染重建）
const HOURS = Array.from({ length: 24 }, (_, i) => i);

// 工具函数
const timeToMinutes = (time) => {
    if (!time) return 0;
    const [h, m] = time.split(':').map(Number);
    return h * 60 + (m || 0);
};

const minutesToTimeStr = (totalMinutes) => {
    const clamped = Math.max(0, Math.min(1439, totalMinutes));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

const snapTo15 = (totalMinutes) => Math.round(totalMinutes / 15) * 15;

// 本地日期格式化（避免 toISOString 的 UTC 时区偏移问题）
const toLocalDateStr = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * 周视图事件块 - 使用 View + PanResponder
 * 
 * ⚠️ 关键交互逻辑（勿误改）：
 * 与 ActionCalendarView 的 EventBlock 完全一致的 PanResponder 架构：
 * - 触摸开始 → 声称响应者 → 启动 400ms 长按计时器
 * - 400ms 内移动 >10px → onPanResponderTerminationRequest: true → ScrollView 接管滚动
 * - 400ms 到 → haptic + 进入拖动 → onPanResponderTerminationRequest: false → 拒绝 ScrollView
 * - 快速释放无移动 → tap → onPress
 */
const WeekEventBlock = ({ action, onPress, onDragBegin, onDragMove, onDragEnd, isDragging }) => {
    const startMin = timeToMinutes(action.start_time);
    const endMin = timeToMinutes(action.end_time);
    const duration = endMin - startMin;

    const top = (startMin / 60) * HOUR_HEIGHT;
    const height = Math.max((duration / 60) * HOUR_HEIGHT, 28);
    const eventColor = action.custom_color || COLORS.eventDefault;
    const isCompact = height < 40;

    // 所有拖拽状态用 ref，避免闭包陷阱
    const isDraggingRef = useRef(false);
    const longPressTimerRef = useRef(null);
    const onPressRef = useRef(onPress);
    onPressRef.current = onPress;
    const onDragBeginRef = useRef(onDragBegin);
    onDragBeginRef.current = onDragBegin;
    const onDragMoveRef = useRef(onDragMove);
    onDragMoveRef.current = onDragMove;
    const onDragEndRef = useRef(onDragEnd);
    onDragEndRef.current = onDragEnd;
    const actionRef = useRef(action);
    actionRef.current = action;

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,

            onPanResponderGrant: () => {
                isDraggingRef.current = false;
                longPressTimerRef.current = setTimeout(() => {
                    isDraggingRef.current = true;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    if (onDragBeginRef.current) onDragBeginRef.current(actionRef.current);
                }, 400);
            },

            onPanResponderMove: (_, gs) => {
                if (!isDraggingRef.current) {
                    if (Math.abs(gs.dy) > 10 || Math.abs(gs.dx) > 10) {
                        clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = null;
                    }
                } else {
                    if (onDragMoveRef.current) onDragMoveRef.current(actionRef.current, gs.dy);
                }
            },

            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;

                if (isDraggingRef.current) {
                    isDraggingRef.current = false;
                    if (onDragEndRef.current) onDragEndRef.current();
                } else {
                    if (Math.abs(gs.dx) < 10 && Math.abs(gs.dy) < 10) {
                        if (onPressRef.current) onPressRef.current(actionRef.current);
                    }
                }
            },

            // 关键！长按前允许 ScrollView 接管（滚动），长按后拒绝（拖动中）
            onPanResponderTerminationRequest: () => !isDraggingRef.current,

            onPanResponderTerminate: () => {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
                if (isDraggingRef.current) {
                    isDraggingRef.current = false;
                    if (onDragEndRef.current) onDragEndRef.current();
                }
            },
        })
    ).current;

    // 并排布局参数
    const col = action._col || 0;
    const totalCols = action._totalCols || 1;
    const colWidth = COLUMN_WIDTH - 2; // 窄列减少外边距
    const eventWidth = colWidth / totalCols;
    const leftPos = 1 + col * eventWidth;

    return (
        <View
            {...panResponder.panHandlers}
            style={[
                styles.eventBlock,
                {
                    top,
                    height,
                    width: eventWidth - 1,
                    left: leftPos,
                    right: undefined,
                    backgroundColor: eventColor + '18',
                    borderLeftColor: eventColor,
                },
                isDragging && { opacity: 0.3 },
            ]}
        >
            <Text
                style={[styles.eventTitle, { color: eventColor }]}
                numberOfLines={isCompact ? 1 : 2}
            >
                {action.title}
            </Text>
            {!isCompact && (
                <Text style={[styles.eventTime, { color: eventColor + '99' }]}>
                    {action.start_time} - {action.end_time}
                </Text>
            )}
        </View>
    );
};

/**
 * 重叠事件并排布局算法（Apple Calendar 风格）
 * 检测时间重叠的事件组，为每个事件分配列索引 (_col) 和总列数 (_totalCols)
 */
const resolveOverlaps = (actions) => {
    if (!actions || actions.length === 0) return [];

    // 按开始时间排序
    const sorted = [...actions].sort((a, b) =>
        timeToMinutes(a.start_time) - timeToMinutes(b.start_time)
    );

    // 分组：找出所有互相重叠的事件簇
    const groups = [];
    let currentGroup = [sorted[0]];
    let groupEnd = timeToMinutes(sorted[0].end_time);

    for (let i = 1; i < sorted.length; i++) {
        const startMin = timeToMinutes(sorted[i].start_time);
        if (startMin < groupEnd) {
            // 重叠 → 加入当前组
            currentGroup.push(sorted[i]);
            groupEnd = Math.max(groupEnd, timeToMinutes(sorted[i].end_time));
        } else {
            // 不重叠 → 结束当前组，开始新组
            groups.push(currentGroup);
            currentGroup = [sorted[i]];
            groupEnd = timeToMinutes(sorted[i].end_time);
        }
    }
    groups.push(currentGroup);

    // 为每个组内的事件分配列
    const result = [];
    groups.forEach(group => {
        const totalCols = group.length;
        group.forEach((action, idx) => {
            result.push({
                ...action,
                _col: idx,
                _totalCols: totalCols,
            });
        });
    });

    return result;
};

// 当前时间线（外提 + memo，避免每次渲染重建函数）
const CurrentTimeLine = React.memo(() => {
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const top = (minutes / 60) * HOUR_HEIGHT;
    return (
        <View style={[styles.currentTimeLine, { top: top - 5 }]} pointerEvents="none">
            <View style={styles.currentTimeCircle} />
            <View style={styles.currentTimeBar} />
        </View>
    );
});

const ActionWeekView = ({ actions, habitLogs, onActionPress, onEventTimeUpdate, currentDate, selectedDate, onDateChange }) => {
    const bodyScrollRef = useRef(null);
    // 7天视图：以本周一为起点（getDay: 0=周日, 1=周一...）
    const getMonday = (d) => {
        const day = d.getDay();
        const diff = day === 0 ? -6 : 1 - day; // 周日→退6天到上周一，其余→退到本周一
        return addDays(d, diff);
    };
    const [weekStart, setWeekStart] = useState(getMonday(currentDate || new Date()));

    // 周视图滑动时同步更新外层 selectedDate（header 联动）
    const onDateChangeRef = useRef(onDateChange);
    onDateChangeRef.current = onDateChange;

    // ===================== 拖动状态 =====================
    const [draggingEvent, setDraggingEvent] = useState(null);
    const draggingEventRef = useRef(null);
    const [verticalScrollEnabled, setVerticalScrollEnabled] = useState(true);

    // onEventTimeUpdate 的 ref 镜像
    const onEventTimeUpdateRef = useRef(onEventTimeUpdate);
    onEventTimeUpdateRef.current = onEventTimeUpdate;

    // ===================== 水平滑动导航（跟手 + 弹性滑出） =====================
    const slideX = useRef(new Animated.Value(0)).current;
    const isSwipingRef = useRef(false);
    const weekStartRef = useRef(weekStart);
    weekStartRef.current = weekStart;

    const horizontalPan = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gs) => {
                // 水平位移明显 > 垂直，才拦截（避免干扰上下滚动）
                return Math.abs(gs.dx) > 15 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.8;
            },
            onPanResponderGrant: () => {
                isSwipingRef.current = true;
                slideX.stopAnimation();
                slideX.setValue(0);
            },
            onPanResponderMove: (_, gs) => {
                // 跟手：直接设值（带阻尼：边缘 rubber band 效果）
                slideX.setValue(gs.dx * 0.6);
            },
            onPanResponderRelease: (_, gs) => {
                isSwipingRef.current = false;
                const dx = gs.dx;
                const vx = gs.vx;
                const shouldSwipe = Math.abs(dx) > 60 || Math.abs(vx) > 0.5;
                const direction = dx < 0 ? 1 : -1; // 1 = 向左滑看后面，-1 = 向右滑看前面

                if (shouldSwipe) {
                    // Apple Calendar 风格：滑出一列宽度，新的一天从边缘推入
                    Animated.timing(slideX, {
                        toValue: -direction * COLUMN_WIDTH,
                        duration: 180,
                        useNativeDriver: true,
                    }).start(() => {
                        // 更新数据（新的渲染天数已包含缓冲列）
                        let newCenter;
                        setWeekStart(prev => {
                            const newStart = addDays(prev, direction);
                            // 7天视图：中心日 = newStart + 3
                            newCenter = addDays(newStart, 3);
                            return newStart;
                        });
                        // ⚠️ 修复：将 onDateChange 调用移到 setWeekStart 外部
                        // 避免 "Cannot update a component while rendering a different component" 错误
                        queueMicrotask(() => {
                            if (newCenter && onDateChangeRef.current) {
                                onDateChangeRef.current(toLocalDateStr(newCenter));
                            }
                        });
                        // 重置位移
                        slideX.setValue(0);
                    });
                } else {
                    // 不够远，弹回原位
                    Animated.spring(slideX, {
                        toValue: 0,
                        damping: 20,
                        stiffness: 300,
                        useNativeDriver: true,
                    }).start();
                }
            },
            onPanResponderTerminate: () => {
                isSwipingRef.current = false;
                Animated.spring(slideX, {
                    toValue: 0,
                    damping: 20,
                    stiffness: 300,
                    useNativeDriver: true,
                }).start();
            },
        })
    ).current;

    // 是否包含今天
    const isTodayVisible = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        for (let i = 0; i < DAYS_TO_SHOW; i++) {
            const d = addDays(weekStart, i);
            if (d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear()) {
                return true;
            }
        }
        return false;
    }, [weekStart]);

    const goToToday = useCallback(() => {
        setWeekStart(getMonday(new Date()));
    }, []);

    // 生成3天日期
    const weekDays = useMemo(() =>
        Array.from({ length: DAYS_TO_SHOW }, (_, i) => addDays(weekStart, i)),
        [weekStart]
    );

    // 渲染5天（含左右缓冲），实现 Apple Calendar 单天滑入效果
    const renderDays = useMemo(() =>
        Array.from({ length: RENDER_DAYS }, (_, i) => addDays(weekStart, i - 1)),
        [weekStart]
    );

    // 合并偏移：baseOffset = -COLUMN_WIDTH 隐藏左缓冲列
    const combinedSlideX = useMemo(
        () => Animated.add(slideX, new Animated.Value(-COLUMN_WIDTH)),
        [] // slideX 是 ref，稳定不变
    );

    // 自动滚动到当前时间
    useEffect(() => {
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const currentY = (currentMinutes / 60) * HOUR_HEIGHT;
        const VISIBLE_HEIGHT = 400;
        const scrollTo = Math.max(0, currentY - (VISIBLE_HEIGHT / 2));
        setTimeout(() => {
            bodyScrollRef.current?.scrollTo({ y: scrollTo, animated: false });
        }, 100);
    }, []);

    // 过滤指定日期的行动（使用共享过滤函数）— 结果 useMemo 缓存
    const dayActionsMap = useMemo(() => {
        if (!actions) return {};
        const map = {};
        renderDays.forEach(day => {
            const dateStr = toLocalDateStr(day);
            map[dateStr] = actions.filter(p => {
                if (!p.start_time || !p.end_time) return false;
                return shouldShowActionOnDate(p, dateStr);
            });
        });
        return map;
    }, [actions, renderDays]);

    // 判断是否是今天
    const isSameDay = useCallback((d1, d2) => {
        return d1.getDate() === d2.getDate() &&
            d1.getMonth() === d2.getMonth() &&
            d1.getFullYear() === d2.getFullYear();
    }, []);

    // ===================== 事件拖动系统 =====================
    const handleEventDragBegin = useCallback((action) => {
        const startMin = timeToMinutes(action.start_time);
        const endMin = timeToMinutes(action.end_time);
        const dragData = {
            action,
            startMinutes: startMin,
            endMinutes: endMin,
            duration: endMin - startMin,
        };
        draggingEventRef.current = dragData;
        setDraggingEvent(dragData);
        setVerticalScrollEnabled(false);
    }, []);

    const handleEventDragMove = useCallback((action, dy) => {
        if (!draggingEventRef.current) return;
        const deltaMinutes = (dy / HOUR_HEIGHT) * 60;
        const originalStart = timeToMinutes(draggingEventRef.current.action.start_time);
        const newStart = snapTo15(originalStart + deltaMinutes);
        const dur = draggingEventRef.current.duration;
        const clampedStart = Math.max(0, Math.min(1440 - dur, newStart));
        const newData = {
            ...draggingEventRef.current,
            startMinutes: clampedStart,
            endMinutes: clampedStart + dur,
        };
        draggingEventRef.current = newData;
        setDraggingEvent({ ...newData });
    }, []);

    const handleEventDragEnd = useCallback(() => {
        if (!draggingEventRef.current) {
            setVerticalScrollEnabled(true);
            return;
        }
        const evData = draggingEventRef.current;
        const action = evData.action;
        const oldStartStr = action.start_time;
        const newStartStr = minutesToTimeStr(evData.startMinutes);
        const newEndStr = minutesToTimeStr(evData.endMinutes);
        draggingEventRef.current = null;
        setDraggingEvent(null);
        setVerticalScrollEnabled(true);
        if (oldStartStr !== newStartStr && onEventTimeUpdateRef.current) {
            onEventTimeUpdateRef.current(action, newStartStr, newEndStr);
        }
    }, []);

    return (
        <View style={styles.container} {...horizontalPan.panHandlers}>
            {/* 日期头部 */}
            <View style={styles.headerContainer}>
                {/* 左侧占位 — 包含"今天"按钮 */}
                <View style={styles.headerTimeSlot}>
                    {!isTodayVisible && (
                        <Text
                            onPress={goToToday}
                            style={{ fontSize: 10, fontWeight: '600', color: '#007AFF', textAlign: 'center' }}
                        >
                            今天
                        </Text>
                    )}
                </View>
                {/* 日期列头 — 9天渲染 + overflow clip → 可视7天 */}
                <View style={{ flex: 1, overflow: 'hidden' }}>
                    <Animated.View style={{
                        flexDirection: 'row',
                        width: RENDER_DAYS * COLUMN_WIDTH,
                        transform: [{ translateX: combinedSlideX }],
                    }}>
                        {renderDays.map((day, i) => {
                            const isToday = isSameDay(day, new Date());
                            return (
                                <View key={i} style={[styles.headerCell, { width: COLUMN_WIDTH }]}>
                                    <Text style={[
                                        styles.headerDayText,
                                        isToday && { color: COLORS.todayBg }
                                    ]}>
                                        {format(day, 'EEE', { locale: zhCN })}
                                    </Text>
                                    <View style={[
                                        styles.headerDateCircle,
                                        isToday && styles.headerDateCircleActive
                                    ]}>
                                        <Text style={[
                                            styles.headerDateText,
                                            isToday && styles.headerDateTextActive
                                        ]}>
                                            {format(day, 'd')}
                                        </Text>
                                    </View>
                                </View>
                            );
                        })}
                    </Animated.View>
                </View>
            </View>

            {/* 分隔线 */}
            <View style={styles.headerDivider} />

            {/* 时间网格主体 */}
            <ScrollView
                ref={bodyScrollRef}
                style={styles.bodyScrollView}
                showsVerticalScrollIndicator={false}
                scrollEnabled={verticalScrollEnabled}
            >
                <View style={styles.bodyContainer}>
                    {/* 时间标签列（固定，不随横滑移动） */}
                    <View style={styles.timeLabelColumn}>
                        {HOURS.map(h => (
                            <View key={h} style={[styles.timeLabelCell, { height: HOUR_HEIGHT }]}>
                                <Text style={styles.timeLabelText}>
                                    {h.toString().padStart(2, '0')}:00
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* 日列网格 — 9天渲染 + overflow clip → Apple Calendar 单天滑入 */}
                    <View style={{ flex: 1, overflow: 'hidden' }}>
                        <Animated.View style={{
                            flexDirection: 'row',
                            width: RENDER_DAYS * COLUMN_WIDTH,
                            transform: [{ translateX: combinedSlideX }],
                        }}>
                            {renderDays.map((day, dayIdx) => {
                                const dayActions = dayActionsMap[toLocalDateStr(day)] || [];
                                const isToday = isSameDay(day, new Date());
                                return (
                                    <View key={dayIdx} style={[styles.dayColumn, { width: COLUMN_WIDTH }]}>
                                        {/* 整点网格线 */}
                                        {HOURS.map(h => (
                                            <View key={h} style={[styles.gridLine, { top: h * HOUR_HEIGHT }]} />
                                        ))}
                                        {/* 半点网格线 */}
                                        {HOURS.map(h => (
                                            <View key={`half-${h}`} style={[styles.gridLineHalf, { top: h * HOUR_HEIGHT + HOUR_HEIGHT / 2 }]} />
                                        ))}

                                        {/* 今日列高亮背景 */}
                                        {isToday && <View style={styles.todayColumnBg} />}

                                        {/* 事件块（支持重叠并排） */}
                                        {resolveOverlaps(dayActions).map(action => (
                                            <WeekEventBlock
                                                key={action.id}
                                                action={action}
                                                onPress={onActionPress}
                                                onDragBegin={handleEventDragBegin}
                                                onDragMove={handleEventDragMove}
                                                onDragEnd={handleEventDragEnd}
                                                isDragging={draggingEvent && draggingEvent.action.id === action.id}
                                            />
                                        ))}

                                        {/* 正在拖动的事件投影 */}
                                        {draggingEvent && dayActions.some(a => a.id === draggingEvent.action.id) && (
                                            <View
                                                style={{
                                                    position: 'absolute',
                                                    top: (draggingEvent.startMinutes / 60) * HOUR_HEIGHT,
                                                    height: Math.max((draggingEvent.duration / 60) * HOUR_HEIGHT, 20),
                                                    left: 1, right: 1,
                                                    backgroundColor: (draggingEvent.action.custom_color || COLORS.eventDefault) + '40',
                                                    borderLeftWidth: 2,
                                                    borderLeftColor: draggingEvent.action.custom_color || COLORS.eventDefault,
                                                    borderRadius: 4,
                                                    paddingHorizontal: 2, paddingVertical: 1,
                                                    zIndex: 200,
                                                    shadowColor: '#000',
                                                    shadowOffset: { width: 0, height: 2 },
                                                    shadowOpacity: 0.1,
                                                    shadowRadius: 3,
                                                    elevation: 3,
                                                }}
                                                pointerEvents="none"
                                            >
                                                <Text style={{ fontSize: 7, fontWeight: '600', color: draggingEvent.action.custom_color || COLORS.eventDefault }}>
                                                    {draggingEvent.action.title}
                                                </Text>
                                                <Text style={{ fontSize: 6, color: draggingEvent.action.custom_color || COLORS.eventDefault, marginTop: 1 }}>
                                                    {minutesToTimeStr(draggingEvent.startMinutes)} - {minutesToTimeStr(draggingEvent.endMinutes)}
                                                </Text>
                                            </View>
                                        )}

                                        {/* 当前时间线（仅今天列） */}
                                        {isToday && <CurrentTimeLine />}
                                    </View>
                                );
                            })}
                        </Animated.View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },

    // ---- 日期头部 ----
    headerContainer: {
        flexDirection: 'row',
        height: HEADER_HEIGHT,
        backgroundColor: COLORS.background,
        alignItems: 'center',
    },
    headerTimeSlot: {
        width: TIME_LABEL_WIDTH,
    },
    headerDaysRow: {
        flexDirection: 'row',
        flex: 1,
    },
    headerCell: {
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 4,
    },
    headerDayText: {
        fontSize: 10,
        fontWeight: '500',
        color: COLORS.textSecondary,
        marginBottom: 2,
        letterSpacing: 0,
    },
    headerDateCircle: {
        width: 22,
        height: 22,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerDateCircleActive: {
        backgroundColor: COLORS.todayBg,
    },
    headerDateText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.text,
    },
    headerDateTextActive: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    headerDivider: {
        height: 0.5,
        backgroundColor: COLORS.gridLine,
        marginLeft: TIME_LABEL_WIDTH,
    },

    // ---- 主体 ----
    bodyScrollView: {
        flex: 1,
    },
    bodyContainer: {
        flexDirection: 'row',
    },
    daysGridRow: {
        flexDirection: 'row',
        flex: 1,
    },

    // ---- 时间标签列 ----
    timeLabelColumn: {
        width: TIME_LABEL_WIDTH,
        backgroundColor: COLORS.background,
    },
    timeLabelCell: {
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingRight: 8,
    },
    timeLabelText: {
        fontSize: 10,
        fontWeight: '500',
        color: COLORS.textSecondary,
        marginTop: -6, // 对齐到网格线
        // system font
    },

    // ---- 日列 ----
    dayColumn: {
        position: 'relative',
        height: 24 * HOUR_HEIGHT,
        borderRightWidth: 0.5,
        borderRightColor: COLORS.gridLine,
    },
    gridLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 0.5,
        backgroundColor: COLORS.gridLine,
    },
    gridLineHalf: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 0.5,
        backgroundColor: COLORS.gridLineHalf,
    },
    todayColumnBg: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: 'rgba(0, 122, 255, 0.03)',
    },

    // ---- 事件块（7天窄列优化） ----
    eventBlock: {
        position: 'absolute',
        left: 1,
        right: 1,
        borderRadius: 4,
        borderLeftWidth: 2,
        paddingHorizontal: 2,
        paddingVertical: 2,
        overflow: 'hidden',
        zIndex: 10,
    },
    eventTitle: {
        fontSize: 8,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    eventTime: {
        fontSize: 7,
        marginTop: 1,
        // system font
    },

    // ---- 当前时间线（与日视图一致） ----
    currentTimeLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 12,
        flexDirection: 'row',
        alignItems: 'center',
        zIndex: 100,
    },
    currentTimeCircle: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: COLORS.currentTimeLine,
        marginLeft: -5,
        shadowColor: COLORS.currentTimeLine,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 3,
        elevation: 3,
    },
    currentTimeBar: {
        flex: 1,
        height: 2,
        backgroundColor: COLORS.currentTimeLine,
    },
});

export default ActionWeekView;
