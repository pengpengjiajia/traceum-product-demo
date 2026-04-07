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
    View, ScrollView, StyleSheet, Text, Alert,
    LayoutAnimation, UIManager, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useScheduleData } from '../hooks/useScheduleData';
import useDaseinData from '../hooks/useDaseinData';
import Bounceable from '@shared/components/ui/Bounceable';
import GanttChart from '../components/GanttChart';
import VisionDetailModal from '../components/VisionDetailModal';
import ProjectDetailModal from '../components/ProjectDetailModal';
import ActionDetailModal from '../components/ActionDetailModal';
import {
    linkHabitToItem, getHabitLinkedItems,
    updatePlanDetails, updatePlanStartDate, syncMentionLinks,
    insertPlan, getOrCreatePlanningBoard,
} from '@shared/database';

import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

if (Platform.OS === 'android') {
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const PlanPanoramaScreen = ({ navigation }) => {
    const ac = useAdaptiveColors('schedule');
    const s = useMemo(() => getStyles(ac), [ac]);
    const insets = useSafeAreaInsets();
    const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

    const scheduleData = useScheduleData(() => { });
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


    // ── 视图切换 ──
    const [viewMode, setViewMode] = useState('list'); // 'list' | 'gantt'
    const toggleViewMode = useCallback(() => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setViewMode(prev => prev === 'list' ? 'gantt' : 'list');
    }, []);

    // ── 新增目标 ──
    const handleAddGoal = useCallback(() => {
        Alert.prompt('新增长期目标', '输入目标名称：', [
            { text: '取消', style: 'cancel' },
            {
                text: '创建', onPress: async (name) => {
                    if (name && name.trim()) {
                        await insertPlan('goal', name.trim(), null, null, null);
                        loadPlans();
                    }
                }
            },
        ], 'plain-text', '');
    }, [loadPlans]);

    // ── 弹窗状态（在页面内展开） ──
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [selectedProject, setSelectedProject] = useState(null);
    const [isVisionDetailVisible, setIsVisionDetailVisible] = useState(false);
    const [isHabitDetailVisible, setIsHabitDetailVisible] = useState(false);
    const [selectedPlanItems, setSelectedPlanItems] = useState([]);

    const onOpenPlanDetail = useCallback((plan, type) => {
        setSelectedPlan(plan);
        if (type === 'goal') {
            setIsVisionDetailVisible(true);
        } else if (type === 'project') {
            setSelectedProject(plan);
        } else if (type === 'habit') {
            getHabitLinkedItems(plan.id).then(items => setSelectedPlanItems(items));
            setIsHabitDetailVisible(true);
        }
    }, []);

    // ── 打开统一规划白板 ──
    const handleOpenPlanningBoard = useCallback(async () => {
        const board = await getOrCreatePlanningBoard();
        if (board?.id) {
            navigation.navigate('Whiteboard', { board, boardType: 'panorama' });
        }
    }, [navigation]);

    // ── 计算目标状态 ──
    const getGoalStatus = useCallback((tab) => {
        let hasActive = false;
        tab.children.forEach(c => {
            if (c.type === 'stage' && c.item.status === 'active') hasActive = true;
        });
        return hasActive ? '执行中' : '计划中';
    }, []);


    // ── 按目标分组：目标 → 阶段 → 项目/行动 ──
    const goalGroups = useMemo(() => {
        if (!allTabsMemo) return [];
        return allTabsMemo.map(tab => {
            const goal = tab.goalData;
            const color = tab.color || '#3C3C43';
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
            {/* ── 标题行 + 视图切换 + 添加 ── */}
            <View style={[s.titleRow, { paddingTop: 12 }]}>
                <Text style={s.pageTitle}>长期目标</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Bounceable
                        onPress={handleOpenPlanningBoard}
                        scaleTo={0.9}
                        contentStyle={s.viewToggle}
                    >
                        <Ionicons name="map-outline" size={20} color={ac.text1} />
                    </Bounceable>
                    <Bounceable
                        onPress={toggleViewMode}
                        scaleTo={0.9}
                        contentStyle={s.viewToggle}
                    >
                        <Ionicons
                            name={viewMode === 'list' ? 'bar-chart-outline' : 'list-outline'}
                            size={20}
                            color={ac.text1}
                        />
                    </Bounceable>
                    <Bounceable
                        onPress={handleAddGoal}
                        scaleTo={0.9}
                        contentStyle={s.viewToggle}
                    >
                        <Ionicons name="add" size={22} color={ac.text1} />
                    </Bounceable>
                </View>
            </View>

            {viewMode === 'gantt' ? (
                /* ── 甘特图视角 ── */
                <GanttChart
                    goalGroups={goalGroups}
                    onOpenPlanDetail={onOpenPlanDetail}
                    getActiveActions={getActiveActions}
                />
            ) : (
                /* ── 列表视角 ── */
                <ScrollView
                    contentContainerStyle={s.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {goalGroups.length > 0 ? (
                        goalGroups.map(({ goal, color, status, stages, looseChildren, id }) => (
                            <View key={id} style={s.goalCard}>
                                {/* 左灵魂色竖条 */}
                                <View style={[s.goalColorBar, { backgroundColor: color }]} />

                                <View style={s.goalContent}>
                                    {/* 目标标题行 */}
                                    <Bounceable
                                        onPress={() => onOpenPlanDetail(goal, 'goal')}
                                        scaleTo={0.98}
                                        contentStyle={s.goalTitleRow}
                                    >
                                        <Text style={s.goalTitle} numberOfLines={2}>{goal.title}</Text>
                                        <View style={[s.statusBadge, {
                                            backgroundColor: status === '执行中' ? color + '20' : 'rgba(60,60,67,0.06)',
                                        }]}>
                                            <Text style={[s.statusText, {
                                                color: status === '执行中' ? color : ac.text2,
                                            }]}>{status}</Text>
                                        </View>
                                    </Bounceable>

                                    {/* ── 阶段框（时间容器）── */}
                                    {stages.map((stage, si) => {
                                        const stageProjects = stage.projects;
                                        return (
                                            <View
                                                key={stage.id}
                                                style={[
                                                    s.stageFrame,
                                                    { borderColor: color + '35' },
                                                    si < stages.length - 1 && { marginBottom: 8 },
                                                ]}
                                            >
                                                {/* 阶段标签 */}
                                                <Text style={[s.stageLabel, { color }]}>
                                                    {stage.title || `阶段 ${String(si + 1).padStart(2, '0')}`}
                                                </Text>

                                                {/* 项目卡片（每张卡片内嵌行动列表）*/}
                                                {stageProjects.map((proj, pi) => {
                                                    const projActions = getActiveActions(proj.id);
                                                    const isDone = proj.status === 'done' || proj.status === 'farewell';
                                                    const total = projActions.length;
                                                    const done = projActions.filter(a => isCheckedToday(a.id)).length;
                                                    const progress = total > 0 ? Math.round((done / total) * 100) : 0;
                                                    return (
                                                        <Bounceable
                                                            key={proj.id}
                                                            onPress={() => onOpenPlanDetail(proj, 'project')}
                                                            scaleTo={0.98}
                                                            contentStyle={[
                                                                s.projectCard,
                                                                pi < stageProjects.length - 1 && { marginBottom: 6 },
                                                            ]}
                                                        >
                                                            {/* 项目标题 + 进度 */}
                                                            <View style={s.projectHeader}>
                                                                <Text
                                                                    style={[s.projectTitle, isDone && s.doneText]}
                                                                    numberOfLines={1}
                                                                >
                                                                    {proj.title}
                                                                </Text>
                                                                <Text style={[s.projectProgress, isDone && { color: '#3C3C43' }]}>
                                                                    {isDone ? '✓' : `${progress}%`}
                                                                </Text>
                                                            </View>

                                                            {/* 行动内嵌列表（只读） */}
                                                            {projActions.length > 0 && (
                                                                <View style={s.actionList}>
                                                                    <View style={[s.actionDivider, { backgroundColor: color + '25' }]} />
                                                                    {projActions.map(action => (
                                                                        <View key={action.id} style={s.actionItem}>
                                                                            <View style={[s.actionDot, { backgroundColor: color + '60' }]} />
                                                                            <Text
                                                                                style={[s.actionText, isCheckedToday(action.id) && s.actionDone]}
                                                                                numberOfLines={1}
                                                                            >
                                                                                {action.title}
                                                                            </Text>
                                                                        </View>
                                                                    ))}
                                                                </View>
                                                            )}
                                                        </Bounceable>
                                                    );
                                                })}

                                                {stageProjects.length === 0 && (
                                                    <Text style={s.emptyStage}>暂无项目</Text>
                                                )}
                                            </View>
                                        );
                                    })}

                                    {/* 游离项目（无阶段）*/}
                                    {looseChildren.filter(c => c.type === 'project').map((child, ci) => {
                                        const proj = child.item;
                                        const projActions = getActiveActions(proj.id);
                                        const isDone = proj.status === 'done' || proj.status === 'farewell';
                                        const total = projActions.length;
                                        const done = projActions.filter(a => isCheckedToday(a.id)).length;
                                        const progress = total > 0 ? Math.round((done / total) * 100) : 0;
                                        return (
                                            <Bounceable
                                                key={proj.id}
                                                onPress={() => onOpenPlanDetail(proj, 'project')}
                                                scaleTo={0.98}
                                                contentStyle={[
                                                    s.projectCard,
                                                    s.looseProject,
                                                    ci < looseChildren.filter(c => c.type === 'project').length - 1 && { marginBottom: 6 },
                                                ]}
                                            >
                                                <View style={s.projectHeader}>
                                                    <Text
                                                        style={[s.projectTitle, isDone && s.doneText]}
                                                        numberOfLines={1}
                                                    >
                                                        {proj.title}
                                                    </Text>
                                                    <Text style={[s.projectProgress, isDone && { color: '#3C3C43' }]}>
                                                        {isDone ? '✓' : `${progress}%`}
                                                    </Text>
                                                </View>
                                                {projActions.length > 0 && (
                                                    <View style={s.actionList}>
                                                        <View style={[s.actionDivider, { backgroundColor: ac.cardBorder }]} />
                                                        {projActions.map(action => (
                                                            <View key={action.id} style={s.actionItem}>
                                                                <View style={[s.actionDot, { backgroundColor: ac.text3 }]} />
                                                                <Text
                                                                    style={[s.actionText, isCheckedToday(action.id) && s.actionDone]}
                                                                    numberOfLines={1}
                                                                >
                                                                    {action.title}
                                                                </Text>
                                                            </View>
                                                        ))}
                                                    </View>
                                                )}
                                            </Bounceable>
                                        );
                                    })}
                                </View>
                            </View>
                        ))
                    ) : (
                        <View style={s.emptyState}>
                            <Ionicons name="telescope-outline" size={48} color={ac.text3} />
                            <Text style={s.emptyText}>方向会自然浮现</Text>
                            <Text style={s.emptyHint}>点击右上角 + 创建你的第一个目标</Text>
                        </View>
                    )}

                    <View style={{ height: 60 }} />
                </ScrollView>
            )}

            {/* ── 在页面内展开的弹窗 ── */}
            <VisionDetailModal
                visible={isVisionDetailVisible}
                onClose={() => {
                    setIsVisionDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                plan={selectedPlan}
                onProjectPress={(proj) => {
                    setIsVisionDetailVisible(false);
                    setSelectedPlan(null);
                    setTimeout(() => setSelectedProject(proj), 100);
                }}
                onDelete={scheduleData.handleDeletePlan}
            />

            <ProjectDetailModal
                visible={!!selectedProject}
                onClose={() => {
                    setSelectedProject(null);
                    loadPlans();
                }}
                project={selectedProject}
                onUpdate={loadPlans}
                onEditProject={(project) => {
                    const bioItem = {
                        id: project.id,
                        title: project.title,
                        content: project.content,
                        date: project.start_date || new Date().toISOString().split('T')[0],
                        images: project.images
                            ? typeof project.images === 'string'
                                ? JSON.parse(project.images)
                                : project.images
                            : [],
                        type: 'project',
                    };
                    navigation.navigate('BioDetail', {
                        bioItem,
                        onSave: async (updatedItem) => {
                            await updatePlanDetails(project.id, updatedItem.title, updatedItem.content, updatedItem.date, updatedItem.images);
                            await updatePlanStartDate(project.id, updatedItem.date);
                            await syncMentionLinks(project.id, project.type || 'project', updatedItem.content || '');
                            loadPlans();
                            setSelectedProject(prev => ({
                                ...prev,
                                title: updatedItem.title,
                                content: updatedItem.content,
                                start_date: updatedItem.date,
                                images: updatedItem.images,
                            }));
                        },
                    });
                }}
                onOpenHabit={(habit) => {
                    setSelectedProject(null);
                    setTimeout(() => {
                        setSelectedPlan(habit);
                        getHabitLinkedItems(habit.id).then(items => setSelectedPlanItems(items));
                        setIsHabitDetailVisible(true);
                    }, 100);
                }}
                onAddHabit={() => { }}
            />

            <ActionDetailModal
                visible={isHabitDetailVisible}
                onClose={() => {
                    setIsHabitDetailVisible(false);
                    setSelectedPlan(null);
                    loadPlans();
                }}
                habit={selectedPlan}
                linkedItems={selectedPlanItems}
                onCheckIn={async (planId, date, value, unit) => {
                    await scheduleData.performCheckIn?.(planId, date, value, unit, selectedPlan);
                    scheduleData.loadHabitLogs();
                }}
                onUpdateItems={async (newItems) => {
                    setSelectedPlanItems(newItems);
                    if (selectedPlan) {
                        const currentIds = selectedPlanItems.map(i => i.id);
                        for (const item of newItems) {
                            if (!currentIds.includes(item.id)) {
                                await linkHabitToItem(selectedPlan.id, item.id);
                            }
                        }
                        const refreshed = await getHabitLinkedItems(selectedPlan.id);
                        setSelectedPlanItems(refreshed);
                    }
                }}
                onUpdate={() => {
                    loadPlans();
                    if (selectedPlan) {
                        getHabitLinkedItems(selectedPlan.id).then(items => setSelectedPlanItems(items));
                    }
                }}
                onDelete={scheduleData.handleDeletePlan}
            />
        </View>
    );
};

const getStyles = (ac) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: ac.pageBg,
    },
    scrollContent: {
        paddingHorizontal: 20,
    },

    // ── 标题行 ──
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        marginBottom: 16,
    },
    pageTitle: {
        fontSize: 25,
        fontWeight: '600',
        color: ac.text1,
        letterSpacing: 0,
    },
    viewToggle: {
        width: 36,
        height: 36,
        borderRadius: 20,
        backgroundColor: ac.cardBorder,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ── 目标卡片 ──
    goalCard: {
        backgroundColor: ac.cardBg,
        borderRadius: 20,
        marginBottom: 20,
        flexDirection: 'row',
        overflow: 'hidden',
        // 阴影
        shadowColor: ac.shadow,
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
    goalTitleRow: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    goalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: ac.text1,
        letterSpacing: -0.3,
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        marginLeft: 10,
        backgroundColor: ac.divider,
    },
    statusText: {
        fontSize: 13,
        fontWeight: '600',
        color: ac.text2,
    },

    // ── 阶段框（时间容器）──
    stageFrame: {
        borderWidth: 1,
        borderRadius: 20,
        borderCurve: 'continuous',
        padding: 10,
        marginTop: 6,
        backgroundColor: 'transparent',
    },
    stageLabel: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.4,
        marginBottom: 8,
        textTransform: 'uppercase',
    },
    emptyStage: {
        fontSize: 13,
        color: ac.text3,
        textAlign: 'center',
        paddingVertical: 8,
    },

    // ── 项目卡片（内嵌行动）──
    projectCard: {
        backgroundColor: ac.cardBg,
        borderRadius: 10,
        borderCurve: 'continuous',
        padding: 10,
        shadowColor: ac.shadow,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 1,
    },
    looseProject: {
        marginTop: 6,
    },
    projectHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    projectTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: ac.text1,
        flex: 1,
    },
    projectProgress: {
        fontSize: 13,
        fontWeight: '500',
        color: ac.text2,
        marginLeft: 8,
    },

    // ── 行动内嵌列表（只读）──
    actionList: {
        marginTop: 6,
    },
    actionDivider: {
        height: StyleSheet.hairlineWidth,
        marginBottom: 6,
    },
    actionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 2,
    },
    actionDot: {
        width: 4,
        height: 4,
        borderRadius: 2,
        marginRight: 7,
        flexShrink: 0,
    },
    actionText: {
        fontSize: 13,
        color: ac.text2,
        flex: 1,
    },
    actionDone: {
        textDecorationLine: 'line-through',
        color: ac.text3,
    },
    doneText: {
        textDecorationLine: 'line-through',
        color: ac.text3,
    },

    // ── Empty ──
    emptyState: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 17,
        fontWeight: '600',
        color: ac.text2,
        marginTop: 12,
    },
    emptyHint: {
        fontSize: 13,
        color: ac.text3,
        marginTop: 6,
    },
});

export default PlanPanoramaScreen;
