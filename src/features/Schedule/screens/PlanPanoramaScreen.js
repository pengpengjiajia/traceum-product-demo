/**
 * PlanPanoramaScreen — 规划全景二级页面
 * 
 * 自包含：使用自己的 hooks 加载数据和导航，
 * 不依赖 route.params 传递函数（函数无法被序列化）。
 */

import React, { useCallback, useMemo, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import GoalHierarchyTabs from '../components/GoalHierarchyTabs';
import { useScheduleData } from '../hooks/useScheduleData';
import useDaseinData from '../hooks/useDaseinData';

const PlanPanoramaScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

    // ── Self-contained data hooks ──
    const scheduleData = useScheduleData(() => {});
    const { plans, habitLogs, loadPlans, loadHabitLogs } = scheduleData;

    const isCheckedToday = useCallback(
        (id) => habitLogs[id]?.has(todayStr) || false,
        [habitLogs, todayStr]
    );

    // Load data on mount
    useEffect(() => {
        const unsub = navigation.addListener('focus', () => {
            loadPlans();
            loadHabitLogs();
        });
        return unsub;
    }, [navigation, loadPlans, loadHabitLogs]);

    const daseinData = useDaseinData({
        plans,
        habitLogs,
        selectedDate: todayStr,
        todayStr,
        isCheckedToday,
        onRefresh: loadPlans,
    });

    const { allTabsMemo, getActiveActions } = daseinData;

    // ── Local navigation handler (self-contained, not from params) ──
    const onOpenPlanDetail = useCallback((plan, type) => {
        navigation.navigate('Main', {
            screen: 'Schedule',
            params: { openPlan: plan, openType: type },
        });
    }, [navigation]);

    // ── Stats ──
    const stats = useMemo(() => {
        if (!allTabsMemo) return { goals: 0, projects: 0, actions: 0, todayDone: 0 };
        let goals = allTabsMemo.length;
        let projects = 0;
        let actions = 0;
        let todayDone = 0;

        allTabsMemo.forEach(tab => {
            tab.children.forEach(child => {
                if (child.type === 'project') {
                    projects++;
                    const pActions = getActiveActions(child.item.id);
                    actions += pActions.length;
                    todayDone += pActions.filter(a => habitLogs[a.id]?.has(todayStr)).length;
                }
                if (child.type === 'action') {
                    actions++;
                    if (isCheckedToday(child.item.id)) todayDone++;
                }
            });
        });
        return { goals, projects, actions, todayDone };
    }, [allTabsMemo, getActiveActions, habitLogs, todayStr, isCheckedToday]);

    return (
        <View style={[styles.container, { paddingBottom: insets.bottom }]}>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Stats Header ── */}
                <View style={styles.statsRow}>
                    <StatPill icon="flag" color="#007AFF" label="目标" value={stats.goals} />
                    <StatPill icon="folder" color="#34C759" label="项目" value={stats.projects} />
                    <StatPill icon="flash" color="#FF9500" label="行动" value={stats.actions} />
                    <StatPill icon="checkmark-circle" color="#AF52DE" label="今日" value={stats.todayDone} />
                </View>

                {/* ── Goal Cards ── */}
                {allTabsMemo && allTabsMemo.length > 0 ? (
                    <GoalHierarchyTabs
                        allTabs={allTabsMemo}
                        onOpenPlanDetail={onOpenPlanDetail}
                        habitLogs={habitLogs}
                        todayStr={todayStr}
                        isCheckedToday={isCheckedToday}
                        getActiveActions={getActiveActions}
                    />
                ) : (
                    <View style={styles.emptyState}>
                        <Ionicons name="telescope-outline" size={48} color="#C7C7CC" />
                        <Text style={styles.emptyText}>方向会自然浮现</Text>
                        <Text style={styles.emptyHint}>点击右上角 + 创建你的第一个目标</Text>
                    </View>
                )}

                <View style={{ height: 60 }} />
            </ScrollView>
        </View>
    );
};

// ── Stat Pill ──
const StatPill = ({ icon, color, label, value }) => (
    <View style={styles.statPill}>
        <View style={[styles.statIcon, { backgroundColor: color + '14' }]}>
            <Ionicons name={icon} size={14} color={color} />
        </View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F2F2F7',
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    // ── Stats ──
    statsRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 16,
    },
    statPill: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        paddingVertical: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
    },
    statIcon: {
        width: 28,
        height: 28,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.5,
    },
    statLabel: {
        fontSize: 10,
        color: '#8E8E93',
        fontWeight: '600',
        marginTop: 2,
    },
    // ── Empty ──
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#8E8E93',
        marginTop: 12,
    },
    emptyHint: {
        fontSize: 13,
        color: '#C7C7CC',
        marginTop: 6,
    },
});

export default PlanPanoramaScreen;
