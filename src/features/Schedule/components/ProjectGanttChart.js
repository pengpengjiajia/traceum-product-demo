/**
 * ProjectGanttChart - 目标导向的甘特图
 * 
 * 左侧显示「长期目标」名称，时间轴内展示关联的项目条。
 * 每个目标占一行（或多行，取决于项目数量）。
 * 独立项目归入"独立项目"组。
 */

import React, { useMemo, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DAY_WIDTH = 4;
const PROJECT_ROW_HEIGHT = 24; // 每个项目条的行高
const GOAL_PADDING_TOP = 4;   // 目标行内顶部间距
const GOAL_PADDING_BOTTOM = 4;
const LABEL_WIDTH = 100;
const TOTAL_DAYS = 365;

// 颜色调色板（导出供 HierarchyView 复用）
export const BAR_COLORS = [
    '#007AFF', '#34C759', '#FF9500', '#AF52DE',
    '#FF3B30', '#5AC8FA', '#FF2D55', '#FFCC00',
];

const ProjectGanttChart = ({ plans, onProjectPress, goalColorMap }) => {
    const scrollRef = useRef(null);

    // 按目标分组，每个 group = 一行（含 N 个项目）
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

        // 目标分组
        goals.forEach(goal => {
            const goalProjects = projects.filter(p => p.parent_id === goal.id && p.start_date);
            if (goalProjects.length === 0) return;

            const color = goalColorMap?.[goal.id] || BAR_COLORS[colorIdx % BAR_COLORS.length];
            colorIdx++;

            groups.push({
                id: goal.id,
                goalTitle: goal.title,
                goalData: goal,
                color,
                projects: goalProjects.map(p => ({ ...p, color })),
            });
        });

        // 独立项目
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

        // 计算总行数（用于高度）
        let totalRows = 0;
        groups.forEach(g => { totalRows += g.projects.length; });

        return { groups, timelineStart, totalRows };
    }, [plans]);

    // "今天"的位置
    const today = useMemo(() => new Date(), []);
    const todayX = useMemo(() => {
        const diffMs = today.getTime() - timelineStart.getTime();
        return Math.floor(diffMs / (1000 * 60 * 60 * 24)) * DAY_WIDTH;
    }, [today, timelineStart]);

    // 月份刻度
    const monthMarkers = useMemo(() => {
        const markers = [];
        const start = new Date(timelineStart);
        const firstMonth = new Date(start.getFullYear(), start.getMonth() + 1, 1);
        let d = new Date(firstMonth);
        while (true) {
            const diffMs = d.getTime() - timelineStart.getTime();
            const x = Math.floor(diffMs / (1000 * 60 * 60 * 24)) * DAY_WIDTH;
            if (x > TOTAL_DAYS * DAY_WIDTH) break;
            markers.push({ x, label: `${d.getMonth() + 1}月` });
            d.setMonth(d.getMonth() + 1);
        }
        return markers;
    }, [timelineStart]);

    // 计算每个 group 的行高和 y 偏移
    const groupLayout = useMemo(() => {
        const layout = [];
        let yOffset = 20; // 月份行高度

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
            const diffMs = today.getTime() - timelineStart.getTime();
            const todayOffset = Math.floor(diffMs / (1000 * 60 * 60 * 24)) * DAY_WIDTH;
            const scrollTo = Math.max(0, todayOffset - (SCREEN_WIDTH - LABEL_WIDTH) / 2);
            setTimeout(() => {
                scrollRef.current?.scrollTo({ x: scrollTo, animated: false });
            }, 100);
        }
    }, [totalRows]);

    // === Early return AFTER all hooks ===
    if (totalRows === 0) return null;

    const timelineWidth = TOTAL_DAYS * DAY_WIDTH;
    const totalHeight = groupLayout.length > 0
        ? groupLayout[groupLayout.length - 1].yOffset + groupLayout[groupLayout.length - 1].height + 8
        : 28;

    // 计算项目条的水平位置
    const getBarPosition = (project) => {
        const startDate = new Date(project.start_date);
        const startDiff = Math.floor((startDate.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24));
        const startX = startDiff * DAY_WIDTH;

        let barWidth;
        if (project.end_date) {
            const endDate = new Date(project.end_date);
            const endDiff = Math.floor((endDate.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24));
            barWidth = Math.max((endDiff - startDiff) * DAY_WIDTH, 8);
        } else {
            const todayDiff = Math.floor((today.getTime() - timelineStart.getTime()) / (1000 * 60 * 60 * 24));
            barWidth = Math.max((todayDiff - startDiff) * DAY_WIDTH, 30 * DAY_WIDTH);
        }

        return { left: startX, width: barWidth };
    };

    return (
        <View style={styles.container}>
            {/* 固定左侧标签：显示目标名 */}
            <View style={styles.labelColumn}>
                <View style={styles.monthRow} />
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

            {/* 可滚动时间轴区域 */}
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.scrollArea}
                contentContainerStyle={{ width: timelineWidth, height: totalHeight }}
            >
                {/* 月份标记 */}
                {monthMarkers.map((m, i) => (
                    <React.Fragment key={i}>
                        <Text style={[styles.monthLabel, { left: m.x + 4, top: 2 }]}>{m.label}</Text>
                        <View style={[styles.monthLine, { left: m.x, top: 18, height: totalHeight - 18 }]} />
                    </React.Fragment>
                ))}

                {/* 今天标线 */}
                <View style={[styles.todayLine, { left: todayX, top: 18, height: totalHeight - 18 }]} />
                <View style={[styles.todayDot, { left: todayX - 3, top: 14 }]} />

                {/* 目标行分隔线 + 项目条 */}
                {groups.map((group, gIdx) => {
                    const layout = groupLayout[gIdx];

                    return (
                        <React.Fragment key={group.id}>
                            {/* 行分隔线 */}
                            {gIdx > 0 && (
                                <View
                                    style={[
                                        styles.rowDivider,
                                        { top: layout.yOffset, width: timelineWidth },
                                    ]}
                                />
                            )}

                            {/* 该目标下的所有项目条 */}
                            {group.projects.map((project, pIdx) => {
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
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        marginBottom: 16,
        backgroundColor: '#FAFBFC',
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    labelColumn: {
        width: LABEL_WIDTH,
        borderRightWidth: StyleSheet.hairlineWidth,
        borderRightColor: '#E5E5EA',
        backgroundColor: '#FAFBFC',
        zIndex: 2,
    },
    monthRow: {
        height: 20,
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
});

export default ProjectGanttChart;
