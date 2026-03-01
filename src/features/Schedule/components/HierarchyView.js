/**
 * HierarchyView - 全局鸟瞰视图
 * 
 * 设计哲学：鸟瞰，不是操作台。
 * 用户在这里检阅自己的生命布局，不在这里频繁增删。
 * 
 * - 甘特图: 时间维度 — 展示目标→项目的时间线
 * - 目标卡片: 进度维度 — 展示今日行动完成度（进度环）
 * - 两者颜色同步，互不重复信息
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    RefreshControl, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { getStandaloneProjects, getUnlinkedHabits } from '@shared/database';
import { calculateStreak } from '../utils';
import { getSoulAttribute } from '@shared/theme/constants';
import ProjectGanttChart, { BAR_COLORS } from './ProjectGanttChart';

// =============================================
// 进度环组件
// =============================================
const ProgressRing = ({ size = 36, strokeWidth = 3.5, progress = 0, color = '#007AFF' }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference * (1 - Math.min(progress, 1));

    return (
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={color + '20'}
                strokeWidth={strokeWidth}
                fill="none"
            />
            <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
            />
        </Svg>
    );
};

const HierarchyView = ({
    plans,
    habitLogs,
    refreshing,
    onRefresh,
    onOpenPlanDetail,
    onOpenCreateHabit,
    onCheckIn,
    COLORS,
}) => {
    // --- 独立数据 ---
    const [standaloneProjects, setStandaloneProjects] = useState([]);
    const [standaloneHabits, setStandaloneHabits] = useState([]);

    // --- 从 plans 中提取各类型 ---
    const goals = useMemo(() =>
        plans.filter(p => p.type === 'goal').sort((a, b) => a.created_at - b.created_at),
        [plans]
    );

    // 目标下的项目
    const getGoalProjects = useCallback((goalId) => {
        return plans.filter(p => p.type === 'project' && p.parent_id === goalId);
    }, [plans]);

    // 目标下的直接行动
    const getGoalDirectActions = useCallback((goalId) => {
        return plans.filter(p =>
            p.type === 'habit' &&
            p.parent_id === goalId &&
            p.status !== 'done' && p.status !== 'farewell'
        );
    }, [plans]);

    // 项目下的行动
    const getProjectActions = useCallback((projectId) => {
        return plans.filter(p =>
            p.type === 'habit' &&
            p.parent_id === projectId &&
            p.status !== 'done' && p.status !== 'farewell'
        );
    }, [plans]);

    // 今日状态
    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
    const isCheckedToday = useCallback((id) => habitLogs[id]?.has(todayStr) || false, [habitLogs, todayStr]);

    // --- 独立项目/行动 ---
    const loadStandalone = useCallback(async () => {
        try {
            const sp = await getStandaloneProjects();
            setStandaloneProjects(sp);
            const uh = await getUnlinkedHabits();
            setStandaloneHabits(uh.filter(h => h.status !== 'done' && h.status !== 'farewell'));
        } catch (e) {
            console.error('加载独立数据失败:', e);
        }
    }, []);

    useEffect(() => { loadStandalone(); }, [plans]);

    const handleFullRefresh = useCallback(async () => {
        await onRefresh?.();
        await loadStandalone();
    }, [onRefresh, loadStandalone]);

    // =============================================
    // 颜色映射（与甘特图同步）
    // =============================================
    const goalColorMap = useMemo(() => {
        const projects = plans.filter(p => p.type === 'project' && p.start_date);
        const map = {};
        let colorIdx = 0;

        goals.forEach(goal => {
            const goalProjects = projects.filter(p => p.parent_id === goal.id);
            if (goalProjects.length === 0) return;
            map[goal.id] = BAR_COLORS[colorIdx % BAR_COLORS.length];
            colorIdx++;
        });

        // 没有出现在甘特图中的目标，也分配颜色
        goals.forEach(goal => {
            if (!map[goal.id]) {
                map[goal.id] = BAR_COLORS[colorIdx % BAR_COLORS.length];
                colorIdx++;
            }
        });

        return map;
    }, [plans, goals]);

    // =============================================
    // 统计助手
    // =============================================
    const getGoalStats = useCallback((goalId) => {
        const projects = getGoalProjects(goalId);
        const directActions = getGoalDirectActions(goalId);

        let totalActions = directActions.length;
        let checkedActions = directActions.filter(a => isCheckedToday(a.id)).length;

        projects.forEach(p => {
            const actions = getProjectActions(p.id);
            totalActions += actions.length;
            checkedActions += actions.filter(a => isCheckedToday(a.id)).length;
        });

        return { projects: projects.length, totalActions, checkedActions };
    }, [getGoalProjects, getGoalDirectActions, getProjectActions, isCheckedToday]);

    // =============================================
    // 渲染
    // =============================================

    // --- 独立行动行 ---
    const renderStandaloneAction = (habit) => {
        const checked = isCheckedToday(habit.id);
        const streak = calculateStreak(habit.id, habitLogs);
        const soul = getSoulAttribute(habit.color_type);

        return (
            <TouchableOpacity
                key={habit.id}
                style={styles.standaloneRow}
                onPress={() => onOpenPlanDetail(habit, 'habit')}
                activeOpacity={0.6}
            >
                <View style={[
                    styles.dot,
                    { backgroundColor: checked ? (soul?.color || '#34C759') : '#E5E5EA' }
                ]} />
                <Text style={[styles.standaloneTitle, checked && styles.titleDone]} numberOfLines={1}>
                    {habit.title}
                </Text>
                {streak > 0 && (
                    <Text style={styles.streakBadge}>🔥{streak}</Text>
                )}
                <Ionicons name="chevron-forward" size={14} color="#D1D1D6" style={{ marginLeft: 4 }} />
            </TouchableOpacity>
        );
    };

    // --- 目标卡片（进度环 + 今日行动状态） ---
    const renderGoal = (goal) => {
        const stats = getGoalStats(goal.id);
        const color = goalColorMap[goal.id] || '#007AFF';
        const progress = stats.totalActions > 0 ? stats.checkedActions / stats.totalActions : 0;
        const allDone = stats.totalActions > 0 && stats.checkedActions === stats.totalActions;

        return (
            <TouchableOpacity
                key={goal.id}
                style={[styles.goalCard, { borderLeftColor: color, borderLeftWidth: 3 }]}
                onPress={() => onOpenPlanDetail(goal, 'goal')}
                activeOpacity={0.7}
            >
                <View style={styles.goalRow}>
                    {/* 进度环 */}
                    <View style={styles.progressWrap}>
                        <ProgressRing
                            size={40}
                            strokeWidth={3.5}
                            progress={progress}
                            color={color}
                        />
                        {/* 环内中心文字 */}
                        <View style={styles.progressCenter}>
                            {stats.totalActions > 0 ? (
                                <Text style={[styles.progressNum, { color: allDone ? '#34C759' : color }]}>
                                    {stats.checkedActions}
                                </Text>
                            ) : (
                                <Ionicons name="compass" size={14} color={color} />
                            )}
                        </View>
                    </View>

                    {/* 目标信息 */}
                    <View style={styles.goalInfo}>
                        <Text style={styles.goalTitle} numberOfLines={1}>{goal.title}</Text>
                        <Text style={styles.goalMeta}>
                            {stats.projects > 0 ? `${stats.projects} 个项目` : ''}
                            {stats.projects > 0 && stats.totalActions > 0 ? ' · ' : ''}
                            {stats.totalActions > 0
                                ? `${stats.checkedActions}/${stats.totalActions} 行动`
                                : (stats.projects === 0 ? '点击查看详情' : '')}
                        </Text>
                    </View>

                    <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                </View>
            </TouchableOpacity>
        );
    };

    // =============================================
    // 主渲染
    // =============================================
    return (
        <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 8 }}>
            <View style={styles.container}>
                {/* 滚动区 */}
                <ScrollView
                    style={{ flex: 1 }}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 100 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleFullRefresh} />}
                    showsVerticalScrollIndicator={false}
                >
                    {/* 项目甘特图（时间维度） */}
                    <ProjectGanttChart
                        plans={plans}
                        onProjectPress={onOpenPlanDetail}
                        goalColorMap={goalColorMap}
                    />

                    {/* 目标列表（进度维度） */}
                    {goals.length > 0 ? (
                        goals.map(renderGoal)
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Ionicons name="compass-outline" size={48} color="#C7C7CC" />
                            <Text style={styles.emptyText}>还没有长期目标</Text>
                            <Text style={styles.emptySubtext}>点击右上角 + 创建你的第一个目标</Text>
                        </View>
                    )}

                    {/* 独立项目 */}
                    {standaloneProjects.length > 0 && (
                        <View style={styles.sectionGroup}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.sectionLine} />
                                <Text style={styles.sectionLabel}>独立项目</Text>
                                <View style={styles.sectionLine} />
                            </View>
                            {standaloneProjects.map(p => (
                                <TouchableOpacity
                                    key={p.id}
                                    style={styles.standaloneRow}
                                    onPress={() => onOpenPlanDetail(p, 'project')}
                                    activeOpacity={0.6}
                                >
                                    <Ionicons name="folder-outline" size={15} color="#34C759" />
                                    <Text style={styles.standaloneTitle} numberOfLines={1}>{p.title}</Text>
                                    <Ionicons name="chevron-forward" size={14} color="#D1D1D6" style={{ marginLeft: 4 }} />
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    {/* 独立行动 */}
                    {standaloneHabits.length > 0 && (
                        <View style={styles.sectionGroup}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.sectionLine} />
                                <Text style={styles.sectionLabel}>独立行动</Text>
                                <View style={styles.sectionLine} />
                            </View>
                            {standaloneHabits.map(renderStandaloneAction)}
                        </View>
                    )}
                </ScrollView>
            </View>
        </View>
    );
};

// =============================================
// 样式
// =============================================
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
        borderRadius: 36,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },

    // --- 目标卡片（紧凑单行 + 进度环） ---
    goalCard: {
        marginBottom: 8,
        backgroundColor: '#FAFBFC',
        borderRadius: 14,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    goalRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    progressWrap: {
        position: 'relative',
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressCenter: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressNum: {
        fontSize: 13,
        fontWeight: '700',
    },
    goalInfo: {
        flex: 1,
        marginLeft: 12,
    },
    goalTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1C1C1E',
    },
    goalMeta: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 2,
    },

    // --- 独立行/行动行 ---
    standaloneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        marginHorizontal: 16,
        marginBottom: 4,
        backgroundColor: '#FAFBFC',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F0F0F0',
    },
    standaloneTitle: {
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
        color: '#333',
        marginLeft: 10,
    },
    titleDone: {
        textDecorationLine: 'line-through',
        color: '#C7C7CC',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    streakBadge: {
        fontSize: 11,
        color: '#FF9500',
        fontWeight: '600',
        marginLeft: 4,
    },

    // --- 空状态 ---
    emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
    emptyText: { fontSize: 16, color: '#999', marginTop: 12 },
    emptySubtext: { fontSize: 13, color: '#C7C7CC', marginTop: 4 },

    // --- 分区 ---
    sectionGroup: { marginTop: 20 },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
        paddingVertical: 8,
    },
    sectionLine: { flex: 1, height: 1, backgroundColor: '#E5E5EA' },
    sectionLabel: { fontSize: 13, fontWeight: '600', color: '#999', marginHorizontal: 12 },
});

export default HierarchyView;
