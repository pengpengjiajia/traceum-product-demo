/**
 * PlanPanoramaScreen — 规划全景
 *
 * 【操作流】
 *   进入 → 展示长期目标层级树
 *   目标卡片：左色条 + 标题 + 状态徽章
 *   阶段：可折叠/展开，带 chevron
 *   项目：显示完成百分比
 *   行动：勾选圆圈 + 标题
 *   点击任意节点 → 跳转对应详情
 *
 * 【视觉规范】
 *   灰底 #F2F2F7 + 白卡片 + 圆角 16
 *   目标左侧 4px 彩色竖条
 *   阶段可展开/折叠
 */

import React, { useCallback, useMemo, useEffect, useState } from 'react';
import {
    View, ScrollView, StyleSheet, Text,
    TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useScheduleData } from '../hooks/useScheduleData';
import useDaseinData from '../hooks/useDaseinData';
import Bounceable from '@shared/components/ui/Bounceable';

const PlanPanoramaScreen = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

    const scheduleData = useScheduleData(() => {});
    const { plans, habitLogs, loadPlans, loadHabitLogs } = scheduleData;

    const isCheckedToday = useCallback(
        (id) => habitLogs[id]?.has(todayStr) || false,
        [habitLogs, todayStr]
    );

    useEffect(() => {
        const unsub = navigation.addListener('focus', () => {
            loadPlans();
            loadHabitLogs();
        });
        return unsub;
    }, [navigation, loadPlans, loadHabitLogs]);

    const daseinData = useDaseinData({
        plans, habitLogs,
        selectedDate: todayStr, todayStr, isCheckedToday,
        onRefresh: loadPlans,
    });
    const { allTabsMemo, getActiveActions } = daseinData;

    // ── 阶段折叠状态 ──
    const [collapsedStages, setCollapsedStages] = useState({});
    const toggleStage = useCallback((stageId) => {
        setCollapsedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
    }, []);

    const onOpenPlanDetail = useCallback((plan, type) => {
        navigation.navigate('Main', {
            screen: 'Schedule',
            params: { openPlan: plan, openType: type },
        });
    }, [navigation]);

    // ── 计算目标状态 ──
    const getGoalStatus = useCallback((tab) => {
        let hasActive = false;
        tab.children.forEach(c => {
            if (c.type === 'stage' && c.item.status === 'active') hasActive = true;
        });
        return hasActive ? '执行中' : '计划中';
    }, []);

    // ── 计算项目进度 ──
    const getProjectProgress = useCallback((projectId) => {
        const actions = getActiveActions(projectId);
        if (actions.length === 0) return 0;
        const done = actions.filter(a => habitLogs[a.id]?.has(todayStr)).length;
        return Math.round((done / actions.length) * 100);
    }, [getActiveActions, habitLogs, todayStr]);

    // ── 按目标分组：目标 → 阶段 → 项目/行动 ──
    const goalGroups = useMemo(() => {
        if (!allTabsMemo) return [];
        return allTabsMemo.map(tab => {
            const goal = tab.goalData;
            const color = tab.color || '#34C759';
            const status = getGoalStatus(tab);

            // 解析层级：阶段内含项目和行动
            let currentStage = null;
            const stages = [];
            const looseChildren = []; // 非阶段内的直属子节点

            tab.children.forEach(child => {
                if (child.type === 'stage') {
                    currentStage = {
                        ...child.item,
                        color,
                        projects: [],
                        actions: [],
                    };
                    stages.push(currentStage);
                } else if (child.type === 'project') {
                    if (currentStage) {
                        currentStage.projects.push(child.item);
                    } else {
                        looseChildren.push({ type: 'project', item: child.item });
                    }
                } else if (child.type === 'action') {
                    if (currentStage) {
                        currentStage.actions.push(child.item);
                    } else {
                        looseChildren.push({ type: 'action', item: child.item });
                    }
                }
            });

            return { goal, color, status, stages, looseChildren, id: tab.id };
        });
    }, [allTabsMemo, getGoalStatus]);

    return (
        <View style={[s.container, { paddingBottom: insets.bottom }]}>
            <ScrollView
                contentContainerStyle={[s.scrollContent, { paddingTop: insets.top + 12 }]}
                showsVerticalScrollIndicator={false}
            >
                {/* ── 大标题 ── */}
                <Text style={s.pageTitle}>长期目标</Text>

                {goalGroups.length > 0 ? (
                    goalGroups.map(({ goal, color, status, stages, looseChildren, id }) => (
                        <View key={id} style={s.goalCard}>
                            {/* 左色条 */}
                            <View style={[s.goalColorBar, { backgroundColor: color }]} />

                            <View style={s.goalContent}>
                                {/* 目标标题行 */}
                                <Bounceable
                                    onPress={() => onOpenPlanDetail(goal, 'goal')}
                                    scaleTo={0.98}
                                    contentStyle={s.goalHeader}
                                >
                                    <Text style={s.goalTitle}>{goal.title}</Text>
                                    <View style={[s.statusBadge, {
                                        backgroundColor: status === '执行中' ? color + '18' : '#F2F2F7',
                                    }]}>
                                        <Text style={[s.statusText, {
                                            color: status === '执行中' ? color : '#8E8E93',
                                        }]}>{status}</Text>
                                    </View>
                                </Bounceable>

                                {/* 阶段列表 */}
                                {stages.map((stage, si) => {
                                    const isCollapsed = collapsedStages[stage.id];
                                    const isLast = si === stages.length - 1 && looseChildren.length === 0;
                                    return (
                                        <View key={stage.id} style={[s.stageBlock, !isLast && s.stageBottomBorder]}>
                                            <TouchableOpacity
                                                style={s.stageHeader}
                                                onPress={() => toggleStage(stage.id)}
                                                activeOpacity={0.7}
                                            >
                                                <Text style={s.stageTitle}>
                                                    阶段 {String(si + 1).padStart(2, '0')}: {stage.title}
                                                </Text>
                                                <Ionicons
                                                    name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                                                    size={18}
                                                    color="#C7C7CC"
                                                />
                                            </TouchableOpacity>

                                            {!isCollapsed && (
                                                <View style={s.stageContent}>
                                                    {/* 项目 */}
                                                    {stage.projects.map(proj => {
                                                        const progress = getProjectProgress(proj.id);
                                                        const isDone = proj.status === 'done' || proj.status === 'farewell';
                                                        return (
                                                            <Bounceable
                                                                key={proj.id}
                                                                onPress={() => onOpenPlanDetail(proj, 'project')}
                                                                scaleTo={0.98}
                                                                contentStyle={s.projectRow}
                                                            >
                                                                <Text style={[s.projectTitle, isDone && s.doneText]}>
                                                                    项目: {proj.title}
                                                                </Text>
                                                                <Text style={s.projectProgress}>
                                                                    {isDone ? '✓' : `${progress}%`}
                                                                </Text>
                                                            </Bounceable>
                                                        );
                                                    })}
                                                    {/* 行动 */}
                                                    {stage.actions.map(action => {
                                                        const checked = isCheckedToday(action.id);
                                                        return (
                                                            <Bounceable
                                                                key={action.id}
                                                                onPress={() => onOpenPlanDetail(action, 'habit')}
                                                                scaleTo={0.98}
                                                                contentStyle={s.actionRow}
                                                            >
                                                                <Ionicons
                                                                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                                                                    size={20}
                                                                    color={checked ? '#34C759' : '#D1D1D6'}
                                                                    style={s.actionCheck}
                                                                />
                                                                <Text style={[s.actionTitle, checked && s.doneText]}>
                                                                    行动: {action.title}
                                                                </Text>
                                                            </Bounceable>
                                                        );
                                                    })}
                                                    {/* 阶段内的项目下的行动（排除已在 stage.actions 中显示的） */}
                                                    {stage.projects.map(proj => {
                                                        const stageActionIds = new Set(stage.actions.map(a => a.id));
                                                        const projActions = getActiveActions(proj.id).filter(a => !stageActionIds.has(a.id));
                                                        return projActions.map(action => {
                                                            const checked = isCheckedToday(action.id);
                                                            return (
                                                                <Bounceable
                                                                    key={action.id}
                                                                    onPress={() => onOpenPlanDetail(action, 'habit')}
                                                                    scaleTo={0.98}
                                                                    contentStyle={s.actionRow}
                                                                >
                                                                    <Ionicons
                                                                        name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                                                                        size={20}
                                                                        color={checked ? '#34C759' : '#D1D1D6'}
                                                                        style={s.actionCheck}
                                                                    />
                                                                    <Text style={[s.actionTitle, checked && s.doneText]}>
                                                                        行动: {action.title}
                                                                    </Text>
                                                                </Bounceable>
                                                            );
                                                        });
                                                    })}
                                                </View>
                                            )}
                                        </View>
                                    );
                                })}

                                {/* 直属子节点（无阶段） */}
                                {looseChildren.map(child => {
                                    if (child.type === 'project') {
                                        const progress = getProjectProgress(child.item.id);
                                        return (
                                            <Bounceable
                                                key={child.item.id}
                                                onPress={() => onOpenPlanDetail(child.item, 'project')}
                                                scaleTo={0.98}
                                                contentStyle={s.projectRow}
                                            >
                                                <Text style={s.projectTitle}>项目: {child.item.title}</Text>
                                                <Text style={s.projectProgress}>{progress}%</Text>
                                            </Bounceable>
                                        );
                                    }
                                    const checked = isCheckedToday(child.item.id);
                                    return (
                                        <Bounceable
                                            key={child.item.id}
                                            onPress={() => onOpenPlanDetail(child.item, 'habit')}
                                            scaleTo={0.98}
                                            contentStyle={s.actionRow}
                                        >
                                            <Ionicons
                                                name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                                                size={20}
                                                color={checked ? '#34C759' : '#D1D1D6'}
                                                style={s.actionCheck}
                                            />
                                            <Text style={[s.actionTitle, checked && s.doneText]}>
                                                行动: {child.item.title}
                                            </Text>
                                        </Bounceable>
                                    );
                                })}
                            </View>
                        </View>
                    ))
                ) : (
                    <View style={s.emptyState}>
                        <Ionicons name="telescope-outline" size={48} color="#C7C7CC" />
                        <Text style={s.emptyText}>方向会自然浮现</Text>
                        <Text style={s.emptyHint}>点击右上角 + 创建你的第一个目标</Text>
                    </View>
                )}

                <View style={{ height: 60 }} />
            </ScrollView>
        </View>
    );
};

const s = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F2F2F7',
    },
    scrollContent: {
        paddingHorizontal: 20,
    },

    // ── 页面大标题 ──
    pageTitle: {
        fontSize: 34,
        fontWeight: '800',
        color: '#1C1C1E',
        letterSpacing: -0.5,
        marginBottom: 24,
        marginTop: 8,
    },

    // ── 目标卡片 ──
    goalCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        marginBottom: 20,
        flexDirection: 'row',
        overflow: 'hidden',
        // 阴影
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    goalColorBar: {
        width: 4,
    },
    goalContent: {
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 16,
    },

    // ── 目标标题行 ──
    goalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    goalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        marginLeft: 10,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },

    // ── 阶段 ──
    stageBlock: {
        paddingTop: 4,
    },
    stageBottomBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.06)',
        paddingBottom: 12,
        marginBottom: 8,
    },
    stageHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
        backgroundColor: '#F9F9FB',
        borderRadius: 10,
        paddingLeft: 12,
        paddingRight: 12,
    },
    stageTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#3C3C43',
        flex: 1,
    },
    stageContent: {
        paddingLeft: 12,
        paddingTop: 8,
    },

    // ── 项目 ──
    projectRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 8,
    },
    projectTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1C1C1E',
        flex: 1,
    },
    projectProgress: {
        fontSize: 14,
        fontWeight: '500',
        color: '#8E8E93',
        marginLeft: 8,
    },

    // ── 行动 ──
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 8,
    },
    actionCheck: {
        marginRight: 10,
    },
    actionTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1C1C1E',
        flex: 1,
    },
    doneText: {
        textDecorationLine: 'line-through',
        color: '#B0B0B0',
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
