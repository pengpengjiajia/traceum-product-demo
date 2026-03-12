/**
 * GoalHierarchyTabs — 规划全景树（独立目标卡片版）
 *
 * 视觉升级：
 *   - 每个目标独立卡片，顶部带目标色渐变条
 *   - 阶段/项目/行动用缩进+色块表达层级，去掉冗余文字标签
 *   - 进度条替代纯文字计数
 *   - 更大的字号和间距，更有呼吸感
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
import GlassCard from '@shared/components/ui/GlassCard';
import { calculateStreak } from '../utils/actionHelpers';

const GoalHierarchyTabs = React.memo(({
    allTabs,
    onOpenPlanDetail,
    habitLogs,
    todayStr,
    isCheckedToday,
    getActiveActions,
}) => {
    if (!allTabs || allTabs.length === 0) return null;

    return (
        <View style={s.container}>
            {allTabs.map((tab) => {
                const goal = tab.goalData;
                const color = tab.color || '#007AFF';

                return (
                    <GlassCard key={tab.id} style={s.goalCard}>
                        {/* ── 目标色彩条 ── */}
                        <View style={[s.colorBar, { backgroundColor: color }]} />

                        {/* ── 目标标题 ── */}
                        <Bounceable
                            onPress={() => onOpenPlanDetail(goal, 'goal')}
                            scaleTo={0.98}
                            contentStyle={s.goalHeader}
                        >
                            <View style={s.goalTitleArea}>
                                <Text style={s.goalTitle} numberOfLines={2}>{goal.title}</Text>
                                <View style={s.goalMeta}>
                                    <ProgressPill
                                        color={color}
                                        children={tab.children}
                                        getActiveActions={getActiveActions}
                                        habitLogs={habitLogs}
                                        todayStr={todayStr}
                                        isCheckedToday={isCheckedToday}
                                    />
                                </View>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color="#C7C7CC" />
                        </Bounceable>

                        {/* ── 子节点 ── */}
                        {tab.children.length > 0 && (
                            <View style={s.childrenArea}>
                                {tab.children.map((child, childIdx) => {
                                    const isLast = childIdx === tab.children.length - 1;
                                    if (child.type === 'stage') {
                                        return renderStage(child.item, color, isLast, onOpenPlanDetail);
                                    }
                                    if (child.type === 'project') {
                                        return renderProject(child.item, color, onOpenPlanDetail, getActiveActions, habitLogs, todayStr, isLast);
                                    }
                                    return renderAction(child.item, color, onOpenPlanDetail, isCheckedToday, habitLogs, isLast);
                                })}
                            </View>
                        )}
                    </GlassCard>
                );
            })}
        </View>
    );

    // ── Stage ──
    function renderStage(stage, color, isLast, onOpenPlanDetail) {
        const isActive = stage.status === 'active';
        return (
            <View key={stage.id} style={[s.nodeRow, !isLast && s.nodeRowBorder]}>
                {/* 竖线指示器 */}
                <View style={[s.nodeDot, { backgroundColor: color }]} />
                <View style={s.nodeContent}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[s.stageTitle, { color }]} numberOfLines={1}>{stage.title}</Text>
                        {isActive && (
                            <View style={[s.activeBadge, { backgroundColor: color + '18' }]}>
                                <Text style={[s.activeBadgeText, { color }]}>当前</Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        );
    }

    // ── Project ──
    function renderProject(proj, color, onOpenPlanDetail, getActiveActions, habitLogs, todayStr, isLast) {
        const isDone = proj.status === 'done' || proj.status === 'farewell';
        const pActions = getActiveActions(proj.id);
        const pChecked = pActions.filter(a => habitLogs[a.id]?.has(todayStr)).length;

        return (
            <Bounceable
                key={proj.id}
                onPress={() => onOpenPlanDetail(proj, 'project')}
                scaleTo={0.98}
                contentStyle={[s.nodeRow, !isLast && s.nodeRowBorder, isDone && { opacity: 0.4 }]}
            >
                <View style={[s.nodeDot, {
                    backgroundColor: isDone ? '#C7C7CC' : color + '40',
                    width: 6, height: 6, borderRadius: 3,
                }]} />
                <View style={s.nodeContent}>
                    <Text
                        style={[s.projectTitle, isDone && { textDecorationLine: 'line-through', color: '#B0B0B0' }]}
                        numberOfLines={1}
                    >
                        {proj.title}
                    </Text>
                    {!isDone && pActions.length > 0 && (
                        <View style={s.miniProgressRow}>
                            <View style={s.miniProgressBg}>
                                <View style={[s.miniProgressFill, {
                                    backgroundColor: color,
                                    width: `${Math.max((pChecked / pActions.length) * 100, 4)}%`,
                                }]} />
                            </View>
                            <Text style={s.miniProgressText}>{pChecked}/{pActions.length}</Text>
                        </View>
                    )}
                    {isDone && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                            <Ionicons name="checkmark-circle" size={11} color="#34C759" />
                            <Text style={{ fontSize: 10, color: '#34C759', marginLeft: 3, fontWeight: '600' }}>已完成</Text>
                        </View>
                    )}
                </View>
                <Ionicons name="chevron-forward" size={14} color="#D1D1D6" />
            </Bounceable>
        );
    }

    // ── Action ──
    function renderAction(action, color, onOpenPlanDetail, isCheckedToday, habitLogs, isLast) {
        const checked = isCheckedToday(action.id);
        const streak = calculateStreak(action.id, habitLogs);

        return (
            <Bounceable
                key={action.id}
                onPress={() => onOpenPlanDetail(action, 'habit')}
                scaleTo={0.98}
                contentStyle={[s.nodeRow, !isLast && s.nodeRowBorder]}
            >
                <Ionicons
                    name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                    size={16}
                    color={checked ? '#34C759' : '#D1D1D6'}
                    style={{ marginRight: 10 }}
                />
                <View style={s.nodeContent}>
                    <Text
                        style={[s.actionTitle, checked && { color: '#B0B0B0', textDecorationLine: 'line-through' }]}
                        numberOfLines={1}
                    >
                        {action.title}
                    </Text>
                    {(action.start_time || streak > 0) && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
                            {action.start_time && (
                                <Text style={s.actionMeta}>
                                    {action.start_time}{action.end_time ? `–${action.end_time}` : ''}
                                </Text>
                            )}
                            {streak > 0 && (
                                <Text style={s.streakText}>🔥{streak}天</Text>
                            )}
                        </View>
                    )}
                </View>
            </Bounceable>
        );
    }
});

// ── 进度药丸组件 ──
const ProgressPill = React.memo(({ color, children, getActiveActions, habitLogs, todayStr, isCheckedToday }) => {
    // 统计目标下所有行动的完成情况
    let totalActions = 0;
    let checkedActions = 0;
    let stageCount = 0;
    let projectCount = 0;

    for (const child of children) {
        if (child.type === 'stage') stageCount++;
        if (child.type === 'project') {
            projectCount++;
            const pActions = getActiveActions(child.item.id);
            totalActions += pActions.length;
            checkedActions += pActions.filter(a => habitLogs[a.id]?.has(todayStr)).length;
        }
        if (child.type === 'action') {
            totalActions++;
            if (isCheckedToday(child.item.id)) checkedActions++;
        }
    }

    const parts = [];
    if (stageCount > 0) parts.push(`${stageCount} 阶段`);
    if (projectCount > 0) parts.push(`${projectCount} 项目`);

    return (
        <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '500' }}>
            {parts.join(' · ')}
            {totalActions > 0 ? ` · 今日 ${checkedActions}/${totalActions}` : ''}
        </Text>
    );
});
ProgressPill.displayName = 'ProgressPill';

GoalHierarchyTabs.displayName = 'GoalHierarchyTabs';

// ── Styles ──
const s = StyleSheet.create({
    container: {
        gap: 12,
    },

    // ── Goal Card ──
    goalCard: {
        paddingHorizontal: 0,
        paddingVertical: 0,
        overflow: 'hidden',
        borderWidth: 0, // 移除不必要的边框
        // 增加更高级的阴影
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.04,
        shadowRadius: 16,
    },
    // 将原本粗暴的顶部横条，改为精细的侧边游标卡尺风格
    colorBar: {
        position: 'absolute',
        left: 0,
        top: 24,
        bottom: 24,
        width: 4,
        borderTopRightRadius: 2,
        borderBottomRightRadius: 2,
        opacity: 0.85,
    },
    goalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 20,
        paddingHorizontal: 22,
    },
    goalTitleArea: {
        flex: 1,
        paddingLeft: 4, // 为侧边条留一点呼吸空间
    },
    goalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
        lineHeight: 24,
    },
    goalMeta: {
        marginTop: 4,
    },

    // ── Children ──
    childrenArea: {
        paddingHorizontal: 18,
        paddingBottom: 6,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(0,0,0,0.04)',
        marginHorizontal: 10,
    },

    // ── Node Row ──
    nodeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingRight: 4,
    },
    nodeRowBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.04)',
    },
    nodeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 12,
    },
    nodeContent: {
        flex: 1,
    },

    // ── Stage ──
    stageTitle: {
        fontSize: 15,
        fontWeight: '700',
        letterSpacing: 0.1,
    },
    activeBadge: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 6,
    },
    activeBadgeText: {
        fontSize: 10,
        fontWeight: '700',
    },

    // ── Project ──
    projectTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    miniProgressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 5,
    },
    miniProgressBg: {
        flex: 1,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'rgba(0,0,0,0.04)',
        maxWidth: 80,
    },
    miniProgressFill: {
        height: '100%',
        borderRadius: 1.5,
    },
    miniProgressText: {
        fontSize: 10,
        color: '#8E8E93',
        fontWeight: '500',
    },

    // ── Action ──
    actionTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1C1C1E',
    },
    actionMeta: {
        fontSize: 10,
        color: '#8E8E93',
    },
    streakText: {
        fontSize: 10,
        color: '#FF9500',
        fontWeight: '600',
    },
});

export default GoalHierarchyTabs;
