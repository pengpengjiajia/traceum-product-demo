/**
 * ProjectGanttChart - 目标导向的甘特图（支持捏合缩放）
 * 
 * 左侧显示「长期目标」名称，时间轴内展示关联的项目条。
 * 支持三级缩放：
 *   - 月级（dayWidth < 8）：仅月份刻度
 *   - 周级（8 ≤ dayWidth < 20）：月份 + 周刻度
 *   - 日级（dayWidth ≥ 20）：月份 + 日刻度 + 周末背景
 * 
 * 使用 NativeViewGestureHandler + waitFor 在原生层协调手势，
 * 避免 ScrollView 的 pan 和 pinch 同时激活导致抖动。
 */

import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { PinchGestureHandler, NativeViewGestureHandler, State } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DEFAULT_DAY_WIDTH = 4;
const MIN_DAY_WIDTH = 2;
const MAX_DAY_WIDTH = 40;
const PROJECT_ROW_HEIGHT = 24;
const GOAL_PADDING_TOP = 4;
const GOAL_PADDING_BOTTOM = 4;
const LABEL_WIDTH = 100;
const TOTAL_DAYS = 365;

// 颜色调色板（导出供 HierarchyView 复用）
export const BAR_COLORS = [
    '#007AFF', '#34C759', '#FF9500', '#AF52DE',
    '#FF3B30', '#5AC8FA', '#FF2D55', '#FFCC00',
];

// 缩放等级判断
const getZoomLevel = (dw) => {
    if (dw < 8) return 'month';
    if (dw < 20) return 'week';
    return 'day';
};

const ZOOM_LABELS = { month: '月', week: '周', day: '日' };

const ProjectGanttChart = React.memo(({ plans, onProjectPress, goalColorMap }) => {
    const scrollRef = useRef(null);
    const pinchHandlerRef = useRef(null);
    const nativeScrollRef = useRef(null);

    const [dayWidth, setDayWidth] = useState(DEFAULT_DAY_WIDTH);

    // 捏合手势 refs（纯 ref，不触发 re-render）
    const baseScaleRef = useRef(DEFAULT_DAY_WIDTH);
    const baseFocalXRef = useRef(0);
    const baseScrollXRef = useRef(0);
    const scrollOffsetRef = useRef(0);
    const targetScrollXRef = useRef(null);

    const zoomLevel = getZoomLevel(dayWidth);

    // 按目标分组
    const { groups, timelineStart, totalRows } = useMemo(() => {
        const today = new Date();
        const start = new Date(today);
        start.setMonth(start.getMonth() - 3);
        start.setHours(0, 0, 0, 0);
        const timelineStart = start;

        const goals = plans.filter(p => p.type === 'goal');
        const projects = plans.filter(p => p.type === 'project' && p.start_date);

        const groups = [];
        let colorIdx = 0;

        goals.forEach(goal => {
            const goalProjects = projects.filter(p => p.parent_id === goal.id && p.start_date);
            if (!goal.title || !goal.title.trim()) return; // 跳过无标题的目标

            const color = goalColorMap?.[goal.id] || BAR_COLORS[colorIdx % BAR_COLORS.length];
            colorIdx++;

            groups.push({
                id: goal.id,
                goalTitle: goal.title,
                goalData: goal,
                color,
                projects: goalProjects.length > 0
                    ? goalProjects.map(p => ({ ...p, color }))
                    : [{ id: `__placeholder_${goal.id}`, title: '', start_date: null, end_date: null, color, _placeholder: true }],
            });
        });

        const standaloneProjects = projects.filter(
            p => !p.parent_id || !goals.find(g => g.id === p.parent_id)
        );
        if (standaloneProjects.length > 0) {
            const color = '#8E8E93';
            groups.push({
                id: '__standalone__',
                goalTitle: '独立项目',
                goalData: null,
                color,
                projects: standaloneProjects.map(p => ({ ...p, color })),
            });
        }

        let totalRows = 0;
        groups.forEach(g => { totalRows += g.projects.length; });

        return { groups, timelineStart, totalRows };
    }, [plans]);

    // "今天"的位置
    const today = useMemo(() => new Date(), []);
    const todayDayIdx = useMemo(() => {
        const diffMs = today.getTime() - timelineStart.getTime();
        return Math.floor(diffMs / (1000 * 60 * 60 * 24));
    }, [today, timelineStart]);

    // 月份刻度
    const monthMarkers = useMemo(() => {
        const markers = [];
        const start = new Date(timelineStart);
        const firstMonth = new Date(start.getFullYear(), start.getMonth() + 1, 1);
        let d = new Date(firstMonth);
        while (true) {
            const diffMs = d.getTime() - timelineStart.getTime();
            const dayIdx = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            if (dayIdx > TOTAL_DAYS) break;
            markers.push({ dayIdx, label: `${d.getMonth() + 1}月` });
            d.setMonth(d.getMonth() + 1);
        }
        return markers;
    }, [timelineStart]);

    // 周刻度
    const weekMarkers = useMemo(() => {
        const markers = [];
        const start = new Date(timelineStart);
        const startDay = start.getDay();
        let firstMonday = startDay === 1 ? 0 : (startDay === 0 ? 1 : (8 - startDay));
        for (let dayIdx = firstMonday; dayIdx < TOTAL_DAYS; dayIdx += 7) {
            const d = new Date(timelineStart);
            d.setDate(d.getDate() + dayIdx);
            const weekNum = Math.ceil(d.getDate() / 7);
            markers.push({ dayIdx, label: `W${weekNum}` });
        }
        return markers;
    }, [timelineStart]);

    // 日刻度
    const dayMarkers = useMemo(() => {
        const markers = [];
        for (let dayIdx = 0; dayIdx < TOTAL_DAYS; dayIdx++) {
            const d = new Date(timelineStart);
            d.setDate(d.getDate() + dayIdx);
            const dayOfWeek = d.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
            markers.push({
                dayIdx,
                label: `${d.getDate()}`,
                isWeekend,
                isFirstOfMonth: d.getDate() === 1,
            });
        }
        return markers;
    }, [timelineStart]);

    // group layout
    const groupLayout = useMemo(() => {
        const layout = [];
        let yOffset = 20;
        groups.forEach(group => {
            const rowCount = group.projects.length;
            const height = GOAL_PADDING_TOP + rowCount * PROJECT_ROW_HEIGHT + GOAL_PADDING_BOTTOM;
            layout.push({ yOffset, height, rowCount });
            yOffset += height;
        });
        return layout;
    }, [groups]);

    // 自动滚动到"今天"居中
    useEffect(() => {
        if (scrollRef.current && totalRows > 0) {
            const todayOffset = todayDayIdx * dayWidth;
            const target = Math.max(0, todayOffset - (SCREEN_WIDTH - LABEL_WIDTH) / 2);
            setTimeout(() => {
                scrollRef.current?.scrollTo({ x: target, animated: false });
                scrollOffsetRef.current = target;
            }, 100);
        }
    }, [totalRows]);

    // 缩放后同步滚动位置
    useEffect(() => {
        if (targetScrollXRef.current !== null && scrollRef.current) {
            const target = targetScrollXRef.current;
            scrollRef.current.scrollTo({ x: target, animated: false });
            scrollOffsetRef.current = target;
            targetScrollXRef.current = null;
        }
    }, [dayWidth]);

    // ---- 捏合手势 ----
    const onPinchHandlerStateChange = useCallback((event) => {
        const { state, oldState, focalX } = event.nativeEvent;
        if (state === State.BEGAN || (state === State.ACTIVE && baseScaleRef.current === DEFAULT_DAY_WIDTH && oldState === State.BEGAN)) {
            baseScaleRef.current = dayWidth;
            baseFocalXRef.current = focalX;
            baseScrollXRef.current = scrollOffsetRef.current;
        }
        if (oldState === State.ACTIVE) {
            // 捏合结束：同步最终 scroll 位置
            if (targetScrollXRef.current !== null) {
                scrollOffsetRef.current = targetScrollXRef.current;
            }
        }
    }, [dayWidth]);

    const onPinchGestureEvent = useCallback((event) => {
        const { state, scale } = event.nativeEvent;
        if (state !== State.ACTIVE) return;

        let newWidth = baseScaleRef.current * scale;
        if (newWidth < MIN_DAY_WIDTH) newWidth = MIN_DAY_WIDTH;
        if (newWidth > MAX_DAY_WIDTH) newWidth = MAX_DAY_WIDTH;

        // 保持焦点稳定：焦点处的日期在屏幕上不动
        const timePoint = (baseScrollXRef.current + baseFocalXRef.current) / baseScaleRef.current;
        const newScrollX = Math.max(0, timePoint * newWidth - baseFocalXRef.current);
        targetScrollXRef.current = newScrollX;

        setDayWidth(newWidth);
    }, []);

    const onScrollHandler = useCallback((e) => {
        scrollOffsetRef.current = e.nativeEvent.contentOffset.x;
    }, []);

    if (totalRows === 0) {
        return (
            <View style={styles.emptyState}>
                <View style={styles.emptyHeaderRow}>
                    <Ionicons name="git-network-outline" size={14} color="#007AFF" style={styles.emptyHeaderIcon} />
                    <Text style={styles.emptyHeaderLabel}>项目时间线</Text>
                </View>
                <View style={styles.emptyBodyWrap}>
                    <Ionicons name="calendar-outline" size={28} color="#D1D1D6" />
                    <Text style={styles.emptyBodyText}>
                        创建长期目标并添加项目后{'\n'}甘特图会在这里展开
                    </Text>
                </View>
            </View>
        );
    }

    const timelineWidth = TOTAL_DAYS * dayWidth;
    const totalHeight = groupLayout.length > 0
        ? groupLayout[groupLayout.length - 1].yOffset + groupLayout[groupLayout.length - 1].height + 8
        : 28;

    const todayX = todayDayIdx * dayWidth;

    // 计算项目条位置
    const getBarPosition = (project) => {
        const startDate = new Date(project.start_date);
        const startDiff = Math.floor((startDate.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24));
        const startX = startDiff * dayWidth;

        let barWidth;
        if (project.end_date) {
            const endDate = new Date(project.end_date);
            const endDiff = Math.floor((endDate.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24));
            barWidth = Math.max((endDiff - startDiff) * dayWidth, 8);
        } else {
            barWidth = Math.max((todayDayIdx - startDiff) * dayWidth, 30 * dayWidth);
        }

        return { left: startX, width: barWidth };
    };

    // ---- 渲染时间标记 ----
    const renderTimeMarkers = () => {
        const elements = [];

        monthMarkers.forEach((m, i) => {
            const x = m.dayIdx * dayWidth;
            elements.push(
                <React.Fragment key={`month-${i}`}>
                    <Text style={[styles.monthLabel, { left: x + 4, top: 2 }]}>{m.label}</Text>
                    <View style={[styles.monthLine, { left: x, top: 18, height: totalHeight - 18 }]} />
                </React.Fragment>
            );
        });

        if (zoomLevel === 'week') {
            weekMarkers.forEach((w, i) => {
                const x = w.dayIdx * dayWidth;
                const isMonthStart = monthMarkers.some(m => Math.abs(m.dayIdx - w.dayIdx) < 2);
                if (!isMonthStart) {
                    elements.push(
                        <View key={`week-line-${i}`}
                            style={[styles.weekLine, { left: x, top: 18, height: totalHeight - 18 }]}
                        />
                    );
                }
                elements.push(
                    <Text key={`week-label-${i}`}
                        style={[styles.weekLabel, { left: x + 2, top: 10 }]}
                    >{w.label}</Text>
                );
            });
        }

        if (zoomLevel === 'day') {
            dayMarkers.forEach((d, i) => {
                const x = d.dayIdx * dayWidth;
                if (d.isWeekend) {
                    elements.push(
                        <View key={`weekend-${i}`}
                            style={[styles.weekendBg, {
                                left: x, width: dayWidth,
                                top: 18, height: totalHeight - 18,
                            }]}
                        />
                    );
                }
                if (!d.isFirstOfMonth) {
                    elements.push(
                        <Text key={`day-label-${i}`}
                            style={[styles.dayLabel, {
                                left: x, width: dayWidth, top: 2,
                                color: d.isWeekend ? '#C7C7CC' : '#BCBCBC',
                            }]}
                        >{d.label}</Text>
                    );
                }
                if (dayWidth > 24) {
                    elements.push(
                        <View key={`day-line-${i}`}
                            style={[styles.dayLine, { left: x, top: 18, height: totalHeight - 18 }]}
                        />
                    );
                }
            });
        }

        return elements;
    };

    return (
        <View style={styles.container}>
            {/* 固定左侧标签 */}
            <View style={styles.labelColumn}>
                <View style={styles.monthRow}>
                    <View style={styles.zoomBadge}>
                        <Ionicons name="search" size={8} color="#999" />
                        <Text style={styles.zoomBadgeText}>{ZOOM_LABELS[zoomLevel]}</Text>
                    </View>
                </View>
                {groups.map((group, gIdx) => (
                    <TouchableOpacity
                        key={group.id}
                        style={[styles.labelRow, { height: groupLayout[gIdx].height }]}
                        onPress={() => {
                            if (group.goalData) {
                                onProjectPress?.(group.goalData, 'goal');
                            }
                        }}
                        activeOpacity={group.goalData ? 0.6 : 1}
                    >
                        <View style={[styles.labelDot, { backgroundColor: group.color }]} />
                        <Text style={styles.labelText} numberOfLines={2}>
                            {group.goalTitle}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/*
              * 手势协调：
              * PinchGestureHandler (外层) ← 捏合缩放
              * NativeViewGestureHandler (内层, waitFor=pinch) ← 包裹 ScrollView
              *
              * waitFor 让 ScrollView 的原生 pan 手势在 pinch 激活时不触发。
              * 单指滚动：pinch handler 立即 fail → scroll 正常工作。
              * 双指缩放：pinch handler active → scroll 被阻止，不再左右抖动。
              */}
            <PinchGestureHandler
                ref={pinchHandlerRef}
                onGestureEvent={onPinchGestureEvent}
                onHandlerStateChange={onPinchHandlerStateChange}
            >
                <View style={styles.scrollArea}>
                    <NativeViewGestureHandler
                        ref={nativeScrollRef}
                        simultaneousHandlers={pinchHandlerRef}
                        disallowInterruption
                    >
                        <ScrollView
                            ref={scrollRef}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            scrollEventThrottle={16}
                            onScroll={onScrollHandler}
                            contentContainerStyle={{ width: timelineWidth, height: totalHeight }}
                        >
                            {/* 时间标记 */}
                            {renderTimeMarkers()}

                            {/* 今天标线 */}
                            <View style={[styles.todayLine, { left: todayX, top: 18, height: totalHeight - 18 }]} />
                            <View style={[styles.todayDot, { left: todayX - 3, top: 14 }]} />

                            {/* 项目条 */}
                            {groups.map((group, gIdx) => {
                                const layout = groupLayout[gIdx];

                                return (
                                    <React.Fragment key={group.id}>
                                        {gIdx > 0 && (
                                            <View
                                                style={[
                                                    styles.rowDivider,
                                                    { top: layout.yOffset, width: timelineWidth },
                                                ]}
                                            />
                                        )}
                                        {group.projects.map((project, pIdx) => {
                                            if (project._placeholder || !project.start_date) return null;
                                            const pos = getBarPosition(project);
                                            const isOngoing = !project.end_date;
                                            const isDone = project.status === 'done';
                                            const barTop = layout.yOffset + GOAL_PADDING_TOP + pIdx * PROJECT_ROW_HEIGHT + 2;

                                            return (
                                                <TouchableOpacity
                                                    key={project.id}
                                                    style={[
                                                        styles.bar,
                                                        {
                                                            left: pos.left,
                                                            width: pos.width,
                                                            top: barTop,
                                                            height: PROJECT_ROW_HEIGHT - 4,
                                                            backgroundColor: isDone ? '#E5E5EA' : project.color + '30',
                                                            borderLeftColor: project.color,
                                                            borderLeftWidth: 3,
                                                        },
                                                    ]}
                                                    onPress={() => onProjectPress?.(project, 'project')}
                                                    activeOpacity={0.7}
                                                >
                                                    {pos.width > 40 && (
                                                        <Text
                                                            style={[styles.barText, { color: isDone ? '#999' : project.color }]}
                                                            numberOfLines={1}
                                                        >
                                                            {project.title}
                                                        </Text>
                                                    )}
                                                    {isOngoing && (
                                                        <View style={[styles.ongoingEdge, { backgroundColor: project.color + '15' }]} />
                                                    )}
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </React.Fragment>
                                );
                            })}
                        </ScrollView>
                    </NativeViewGestureHandler>
                </View>
            </PinchGestureHandler>
        </View>
    );
});
ProjectGanttChart.displayName = 'ProjectGanttChart';

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        marginBottom: 16,
        overflow: 'hidden',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#E5E5EA',
    },
    emptyState: {
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    labelColumn: {
        width: LABEL_WIDTH,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: '#E5E5EA',
        zIndex: 2,
    },
    monthRow: {
        height: 20,
        justifyContent: 'center',
    },
    zoomBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-end',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 6,
        backgroundColor: '#F2F2F7',
        marginRight: 4,
    },
    zoomBadgeText: {
        fontSize: 9,
        fontWeight: '600',
        color: '#999',
        marginLeft: 2,
    },
    labelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#F0F0F0',
    },
    labelDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
        flexShrink: 0,
    },
    labelText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#444',
        flex: 1,
        lineHeight: 14,
    },
    scrollArea: {
        flex: 1,
    },

    // ---- 月级 ----
    monthLabel: {
        position: 'absolute',
        fontSize: 10,
        color: '#999',
        fontWeight: '500',
    },
    monthLine: {
        position: 'absolute',
        width: StyleSheet.hairlineWidth,
        backgroundColor: '#E5E5EA',
    },

    // ---- 周级 ----
    weekLine: {
        position: 'absolute',
        width: StyleSheet.hairlineWidth,
        backgroundColor: '#F0F0F0',
    },
    weekLabel: {
        position: 'absolute',
        fontSize: 8,
        color: '#BCBCBC',
        fontWeight: '500',
    },

    // ---- 日级 ----
    dayLabel: {
        position: 'absolute',
        fontSize: 8,
        fontWeight: '400',
        textAlign: 'center',
    },
    dayLine: {
        position: 'absolute',
        width: StyleSheet.hairlineWidth,
        backgroundColor: '#F5F5F5',
    },
    weekendBg: {
        position: 'absolute',
        backgroundColor: 'rgba(0,0,0,0.015)',
    },

    // ---- Today ----
    todayLine: {
        position: 'absolute',
        width: 1.5,
        backgroundColor: '#FF3B30',
        zIndex: 3,
    },
    todayDot: {
        position: 'absolute',
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: '#FF3B30',
        zIndex: 3,
    },

    // ---- 行与条 ----
    rowDivider: {
        position: 'absolute',
        left: 0,
        height: StyleSheet.hairlineWidth,
        backgroundColor: '#E5E5EA',
    },
    bar: {
        position: 'absolute',
        borderRadius: 4,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
        overflow: 'hidden',
    },
    barText: {
        fontSize: 9,
        fontWeight: '600',
        flex: 1,
    },
    ongoingEdge: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: 12,
    },
    // Empty state
    emptyHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    emptyHeaderIcon: { marginRight: 5 },
    emptyHeaderLabel: { fontSize: 12, fontWeight: '700', color: '#666', letterSpacing: 0.3 },
    emptyBodyWrap: { alignItems: 'center', paddingVertical: 12 },
    emptyBodyText: { fontSize: 12, color: '#AEAEB2', marginTop: 6, textAlign: 'center', lineHeight: 17 },
});

export default ProjectGanttChart;
