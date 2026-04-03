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

    // ── 阶段折叠状态 ──
    const [collapsedStages, setCollapsedStages] = useState({});
    const toggleStage = useCallback((stageId) => {
        setCollapsedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
    }, []);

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
                                {/* 左色条 */}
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

                                    {/* 阶段列表 */}
                                    {stages.map((stage, si) => {
                                        const isCollapsed = collapsedStages[stage.id];
                                        const isLast = si === stages.length - 1 && looseChildren.length === 0;
                                        return (
                                            <View key={stage.id} style={[s.stageBlock, !isLast && s.stageBottomBorder]}>
                                                <Bounceable
                                                    contentStyle={s.stageHeader}
                                                    onPress={() => toggleStage(stage.id)}

                                                >
                                                    <Text style={s.stageTitle}>
                                                        阶段 {String(si + 1).padStart(2, '0')}: {stage.title}
                                                    </Text>
                                                    <Ionicons
                                                        name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
                                                        size={18}
                                                        color={ac.text3}
                                                    />
                                                </Bounceable>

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
                                                        {/* 阶段内的项目下的行动 */}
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
        fontSize: 34,
        fontWeight: '800',
        color: ac.text1,
        letterSpacing: -0.5,
    },
    viewToggle: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: ac.cardBorder,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ── 目标卡片 ──
    goalCard: {
        backgroundColor: ac.cardBg,
        borderRadius: 16,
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
        borderRadius: 12,
        marginLeft: 10,
        backgroundColor: ac.divider,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
        color: ac.text2,
    },

    // ── 阶段 ──
    stageBlock: {
        paddingTop: 4,
    },
    stageBottomBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: ac.cardBorder,
        paddingBottom: 12,
        marginBottom: 8,
    },
    stageHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
        backgroundColor: ac.glassBg,
        borderRadius: 12,
        paddingLeft: 12,
        paddingRight: 12,
    },
    stageTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: ac.text1,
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
        color: ac.text1,
        flex: 1,
    },
    projectProgress: {
        fontSize: 14,
        fontWeight: '500',
        color: ac.text2,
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
        color: ac.text1,
        flex: 1,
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
        fontSize: 16,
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
