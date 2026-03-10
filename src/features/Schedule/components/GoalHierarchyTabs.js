/**
 * GoalHierarchyTabs — 规划全景树 (Island Tree Design)
 *
 * 以纵向层级树形视图完整展示：
 *   长期目标 → 阶段 → 项目 → 行动
 *
 * 设计升级：
 *   - 白色 Island Card 包裹每个目标及其子节点
 *   - 连续引导线 (Continuous Tree Line) 取代碎片竖线
 *   - 精致排版：大字标题、语义化图标、呼吸感间距
 */

import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '@shared/components/ui/Bounceable';
import { calculateStreak } from '../utils/actionHelpers';
import { useWallpaper } from '@shared/context/WallpaperContext';

const GoalHierarchyTabs = React.memo(({
    allTabs,
    onOpenPlanDetail,
    habitLogs,
    todayStr,
    isCheckedToday,
    getActiveActions,
}) => {
    const { glassIntensity } = useWallpaper();

    if (!allTabs || allTabs.length === 0) return null;

    return (
        <View style={s.container}>
            {/* ── 区域标题 ── */}
            <View style={s.sectionHeader}>
                <Ionicons name="git-network-outline" size={14} color="#8E8E93" />
                <Text style={s.sectionTitle}>规划全景</Text>
            </View>

            {allTabs.map((tab) => {
                const goal = tab.goalData;
                const color = tab.color || '#007AFF';

                return (
                    <View key={tab.id} style={s.goalCard}>
                        <BlurView intensity={glassIntensity || 75} tint="light" style={s.goalCardBlur}>
                            {/* ━━ Level 0: 长期目标头部 ━━ */}
                            <Bounceable
                                onPress={() => onOpenPlanDetail(goal, 'goal')}
                                scaleTo={0.98}
                                contentStyle={s.goalRow}
                            >
                                {/* 彩色竖条装饰 */}
                                <View style={[s.goalAccent, { backgroundColor: color }]} />
                                <View style={s.goalInfo}>
                                    <Text style={s.goalLabel}>长期目标</Text>
                                    <Text style={s.goalTitle} numberOfLines={2}>{goal.title}</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={16} color="#D1D1D6" />
                            </Bounceable>

                            {/* ── 子节点区域：连续引导线 ── */}
                            {tab.children.length > 0 && (
                                <View style={s.childrenArea}>
                                    {/* 连续引导线 */}
                                    <View style={[s.continuousLine, { backgroundColor: color + '18' }]} />

                                    {tab.children.map((child, childIdx) => {
                                        const isLast = childIdx === tab.children.length - 1;
                                        if (child.type === 'stage') {
                                            return renderStage(child.item, color, isLast);
                                        }
                                        if (child.type === 'project') {
                                            return renderProject(child.item, color, onOpenPlanDetail, getActiveActions, habitLogs, todayStr, isLast);
                                        }
                                        return renderAction(child.item, color, onOpenPlanDetail, isCheckedToday, habitLogs, isLast);
                                    })}
                                </View>
                            )}
                        </BlurView>
                    </View>
                );
            })}
        </View>
    );

    // ── Stage renderer ──
    function renderStage(stage, color, isLast) {
        return (
            <View key={stage.id} style={[s.nodeRow, isLast && s.nodeRowLast]}>
                {/* 节点指示器 */}
                <View style={s.nodeIndicator}>
                    <View style={[s.nodeDot, { backgroundColor: color, width: 8, height: 8, borderRadius: 4 }]} />
                </View>
                <View style={s.nodeContent}>
                    <View style={s.nodeHeader}>
                        <Ionicons name="flag-outline" size={12} color={color} style={{ marginRight: 4 }} />
                        <Text style={[s.nodeLabel, { color }]}>阶段</Text>
                        {stage.status === 'active' && (
                            <View style={[s.badge, { backgroundColor: color + '15' }]}>
                                <Text style={[s.badgeText, { color }]}>当前</Text>
                            </View>
                        )}
                    </View>
                    <Text style={[s.stageTitle, { color }]} numberOfLines={1}>{stage.title}</Text>
                </View>
            </View>
        );
    }

    // ── Project renderer ──
    function renderProject(proj, color, onOpenPlanDetail, getActiveActions, habitLogs, todayStr, isLast) {
        const isDone = proj.status === 'done' || proj.status === 'farewell';
        const pActions = getActiveActions(proj.id);
        const pChecked = pActions.filter(a => habitLogs[a.id]?.has(todayStr)).length;

        return (
            <Bounceable
                key={proj.id}
                onPress={() => onOpenPlanDetail(proj, 'project')}
                scaleTo={0.98}
                contentStyle={[s.nodeRow, isLast && s.nodeRowLast, isDone && { opacity: 0.45 }]}
            >
                <View style={s.nodeIndicator}>
                    <View style={[s.nodeDot, { backgroundColor: isDone ? '#C7C7CC' : color, width: 6, height: 6, borderRadius: 3 }]} />
                </View>
                <View style={s.nodeContent}>
                    <View style={s.nodeHeader}>
                        <Ionicons name="folder-outline" size={11} color={isDone ? '#C7C7CC' : '#8E8E93'} style={{ marginRight: 3 }} />
                        <Text style={s.nodeLabel}>项目</Text>
                        {isDone && (
                            <View style={[s.badge, { backgroundColor: '#34C75912' }]}>
                                <Text style={[s.badgeText, { color: '#34C759' }]}>已完成</Text>
                            </View>
                        )}
                    </View>
                    <Text
                        style={[s.projectTitle, isDone && { textDecorationLine: 'line-through', color: '#B0B0B0' }]}
                        numberOfLines={1}
                    >
                        {proj.title}
                    </Text>
                    {!isDone && pActions.length > 0 && (
                        <Text style={s.projectMeta}>
                            {pChecked}/{pActions.length} 行动
                        </Text>
                    )}
                </View>
                <Ionicons name="chevron-forward" size={12} color="#D1D1D6" />
            </Bounceable>
        );
    }

    // ── Action renderer ──
    function renderAction(action, color, onOpenPlanDetail, isCheckedToday, habitLogs, isLast) {
        const checked = isCheckedToday(action.id);
        const streak = calculateStreak(action.id, habitLogs);

        return (
            <Bounceable
                key={action.id}
                onPress={() => onOpenPlanDetail(action, 'habit')}
                scaleTo={0.98}
                contentStyle={[s.nodeRow, isLast && s.nodeRowLast]}
            >
                <View style={s.nodeIndicator}>
                    <Ionicons
                        name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                        size={14}
                        color={checked ? '#34C759' : '#D1D1D6'}
                    />
                </View>
                <View style={s.nodeContent}>
                    <Text
                        style={[s.actionTitle, checked && { color: '#B0B0B0', textDecorationLine: 'line-through' }]}
                        numberOfLines={1}
                    >
                        {action.title}
                    </Text>
                    {(action.start_time || streak > 0) && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 1 }}>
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

GoalHierarchyTabs.displayName = 'GoalHierarchyTabs';

// ── Styles ──
const s = StyleSheet.create({
    container: {
        marginTop: 8,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 14,
        paddingHorizontal: 4,
    },
    sectionTitle: {
        fontSize: 10,
        fontWeight: '700',
        color: '#8E8E93',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
    },

    // ── Goal Card (Island) ──
    goalCard: {
        marginBottom: 14,
        // 精致阴影
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 16,
        elevation: 2,
    },
    goalCardBlur: {
        flex: 1,
        borderRadius: 16,
        overflow: 'hidden',
        // 玻璃极细高光切边
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.65)',
        backgroundColor: 'rgba(255, 255, 255, 0.45)' // 确保 Android 也能透射或降级
    },

    // ── Goal Header Row ──
    goalRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingRight: 14,
        paddingLeft: 0,
    },
    goalAccent: {
        width: 4,
        borderRadius: 2,
        alignSelf: 'stretch',
        marginRight: 14,
    },
    goalInfo: {
        flex: 1,
    },
    goalLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#8E8E93',
        letterSpacing: 0.6,
        textTransform: 'uppercase',
        marginBottom: 3,
    },
    goalTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
        lineHeight: 22,
    },

    // ── Children Area (with continuous line) ──
    childrenArea: {
        position: 'relative',
        paddingLeft: 18,
        paddingBottom: 6,
    },
    continuousLine: {
        position: 'absolute',
        left: 28,
        top: 0,
        bottom: 12,
        width: 2,
        borderRadius: 1,
    },

    // ── Generic Node Row ──
    nodeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        paddingRight: 14,
        paddingLeft: 6,
        marginLeft: 6,
    },
    nodeRowLast: {
        // 最后一个节点不需要额外间距
    },
    nodeIndicator: {
        width: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
        zIndex: 2,
    },
    nodeDot: {
        // 大小和颜色由调用处动态设置
    },
    nodeContent: {
        flex: 1,
    },
    nodeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 2,
    },
    nodeLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#8E8E93',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },

    // ── Stage ──
    stageTitle: {
        fontSize: 14,
        fontWeight: '700',
        letterSpacing: 0.1,
    },

    // ── Project ──
    projectTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333',
    },
    projectMeta: {
        fontSize: 10,
        color: '#8E8E93',
        marginTop: 2,
    },

    // ── Action ──
    actionTitle: {
        fontSize: 13,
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

    // ── Badge ──
    badge: {
        marginLeft: 6,
        paddingHorizontal: 6,
        paddingVertical: 1.5,
        borderRadius: 4,
    },
    badgeText: {
        fontSize: 9,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
});

export default GoalHierarchyTabs;
