/**
 * DaseinView - 统一规划视图
 * 
 * 合并了"此在"（今日行动/想法）+ "全局"（甘特图/目标/独立项目）
 * 
 * 布局顺序：
 * 1. 日期头 + 番茄钟入口
 * 2. 迷你周历条
 * 3. 统计仪表盘（行动/连续天/专注）
 * 4. 甘特图（项目时间线）
 * 5. 今日行动列表
 * 6. 目标卡片（进度环 + 详情）
 * 7. 独立项目
 * 8. 独立行动
 * 9. 涌现 · 想法
 * 
 * 视觉风格：浅色毛玻璃（Light Glassmorphism）
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    RefreshControl, Platform
} from 'react-native';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
    getAllThoughts,
    getTodayFocusStatsGlobal,
    getStandaloneProjects,
    getUnlinkedHabits,
} from '@shared/database';
import { getSoulAttribute } from '@shared/theme/constants';
import { calculateStreak } from '../utils';
import ProjectGanttChart, { BAR_COLORS } from './ProjectGanttChart';

// =============================================
// 毛玻璃卡片组件
// =============================================
const GlassCard = ({ children, style }) => {
    if (Platform.OS === 'ios') {
        return (
            <BlurView intensity={60} tint="light" style={[styles.card, style]}>
                <View style={styles.cardInner}>
                    {children}
                </View>
            </BlurView>
        );
    }
    return (
        <View style={[styles.card, styles.cardAndroid, style]}>
            {children}
        </View>
    );
};

// =============================================
// 进度环组件
// =============================================
const ProgressRing = ({ size = 32, strokeWidth = 3, progress = 0, color = '#007AFF' }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference * (1 - Math.min(progress, 1));

    return (
        <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle cx={size / 2} cy={size / 2} r={radius}
                stroke={color + '20'} strokeWidth={strokeWidth} fill="none" />
            <Circle cx={size / 2} cy={size / 2} r={radius}
                stroke={color} strokeWidth={strokeWidth} fill="none"
                strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                strokeLinecap="round" />
        </Svg>
    );
};

// =============================================
// 迷你周历条组件
// =============================================
const WeekStrip = () => {
    const weekData = useMemo(() => {
        const today = new Date();
        const dayOfWeek = today.getDay(); // 0=Sun
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const days = [];
        const labels = ['一', '二', '三', '四', '五', '六', '日'];

        for (let i = 0; i < 7; i++) {
            const d = new Date(today);
            d.setDate(today.getDate() + mondayOffset + i);
            days.push({
                label: labels[i],
                date: d.getDate(),
                isToday: d.toDateString() === today.toDateString(),
            });
        }
        return days;
    }, []);

    return (
        <View style={styles.weekStrip}>
            {weekData.map((d, i) => (
                <View key={i} style={styles.weekDay}>
                    <Text style={[styles.weekLabel, d.isToday && styles.weekLabelToday]}>
                        {d.label}
                    </Text>
                    <View style={[styles.weekDateCircle, d.isToday && styles.weekDateCircleToday]}>
                        <Text style={[styles.weekDate, d.isToday && styles.weekDateToday]}>
                            {d.date}
                        </Text>
                    </View>
                </View>
            ))}
        </View>
    );
};

// =============================================
// 主组件
// =============================================
const DaseinView = ({
    plans,
    habitLogs,
    unifiedActions,
    refreshing,
    onRefresh,
    onOpenPlanDetail,
    onOpenCreateHabit,
    onCheckIn,
    navigation,
    COLORS,
}) => {
    const [recentThoughts, setRecentThoughts] = useState([]);
    const [focusMinutes, setFocusMinutes] = useState(0);

    // ---- 专注计时器状态 ----
    const [showFocusTimer, setShowFocusTimer] = useState(false);

    // ---- 独立数据（来自 HierarchyView）----
    const [standaloneProjects, setStandaloneProjects] = useState([]);
    const [standaloneHabits, setStandaloneHabits] = useState([]);

    // Today
    const today = useMemo(() => new Date(), []);
    const todayStr = useMemo(() => today.toISOString().split('T')[0], [today]);
    const isCheckedToday = useCallback((id) => habitLogs[id]?.has(todayStr) || false, [habitLogs, todayStr]);

    // 日期格式化
    const dateHeader = useMemo(() => {
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        const m = today.getMonth() + 1;
        const d = today.getDate();
        const w = weekdays[today.getDay()];
        return { day: d, weekday: `星期${w}`, month: `${m}月` };
    }, [today]);

    // 加载最近想法
    const loadRecentThoughts = useCallback(async () => {
        try {
            const all = await getAllThoughts();
            setRecentThoughts(all.slice(0, 5));
        } catch (e) {
            console.error('加载想法失败:', e);
        }
    }, []);

    // 加载今日专注时间
    const loadFocusStats = useCallback(async () => {
        try {
            const stats = await getTodayFocusStatsGlobal();
            setFocusMinutes(stats.totalMinutes);
        } catch (e) {
            setFocusMinutes(0);
        }
    }, []);

    // 加载独立项目/行动（来自 HierarchyView）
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

    useEffect(() => {
        loadRecentThoughts();
        loadFocusStats();
        loadStandalone();
    }, [plans]);

    const handleFullRefresh = useCallback(async () => {
        await onRefresh?.();
        await loadRecentThoughts();
        await loadFocusStats();
        await loadStandalone();
    }, [onRefresh, loadRecentThoughts, loadFocusStats, loadStandalone]);

    // =============================================
    // 数据计算
    // =============================================
    const goals = useMemo(() =>
        plans.filter(p => p.type === 'goal').sort((a, b) => a.created_at - b.created_at),
        [plans]
    );

    // 颜色映射（与甘特图同步，来自 HierarchyView）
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

        goals.forEach(goal => {
            if (!map[goal.id]) {
                map[goal.id] = BAR_COLORS[colorIdx % BAR_COLORS.length];
                colorIdx++;
            }
        });

        return map;
    }, [plans, goals]);

    const getGoalStats = useCallback((goalId) => {
        const projects = plans.filter(p => p.type === 'project' && p.parent_id === goalId);
        const directActions = plans.filter(p =>
            p.type === 'habit' && p.parent_id === goalId &&
            p.status !== 'done' && p.status !== 'farewell'
        );

        let totalActions = directActions.length;
        let checkedActions = directActions.filter(a => isCheckedToday(a.id)).length;

        projects.forEach(p => {
            const actions = plans.filter(a =>
                a.type === 'habit' && a.parent_id === p.id &&
                a.status !== 'done' && a.status !== 'farewell'
            );
            totalActions += actions.length;
            checkedActions += actions.filter(a => isCheckedToday(a.id)).length;
        });

        return { projects: projects.length, totalActions, checkedActions };
    }, [plans, isCheckedToday]);



    // 格式化专注时间
    const focusDisplay = useMemo(() => {
        if (focusMinutes >= 60) {
            const h = Math.floor(focusMinutes / 60);
            const m = focusMinutes % 60;
            return m > 0 ? `${h}h${m}m` : `${h}h`;
        }
        return `${focusMinutes}m`;
    }, [focusMinutes]);

    // =============================================
    // 辅助：计算时长文字
    // =============================================
    const calcDuration = useCallback((start, end) => {
        if (!start || !end) return null;
        const [sh, sm] = start.split(':').map(Number);
        const [eh, em] = end.split(':').map(Number);
        let diff = (eh * 60 + em) - (sh * 60 + sm);
        if (diff <= 0) return null;
        if (diff >= 60) {
            const h = Math.floor(diff / 60);
            const m = diff % 60;
            if (m === 0) return `${h}h`;
            if (m === 30) return `${h}.5h`;
            return `${h}h${m}m`;
        }
        return `${diff}m`;
    }, []);

    // =============================================
    // 渲染：行动条目
    // =============================================
    const handleStartFocus = useCallback(() => {
        setShowFocusTimer(true);
    }, []);

    const renderAction = (action) => {
        const checked = action._isChecked;
        const color = action._soul?.color || '#007AFF';
        const hasTime = action.start_time;
        const tagLabel = action._contextText || '';
        const duration = calcDuration(action.start_time, action.end_time);

        return (
            <TouchableOpacity
                key={action.id}
                style={styles.actionRow}
                onPress={() => onOpenPlanDetail(action, 'habit')}
                activeOpacity={0.55}
            >
                {/* 左侧：时间 + 时长 */}
                <View style={styles.timeCol}>
                    {hasTime ? (
                        <>
                            <Text style={styles.timeText}>{action.start_time}</Text>
                            {duration && (
                                <Text style={styles.durationText}>{duration}</Text>
                            )}
                        </>
                    ) : (
                        <Text style={styles.timeDot}>•</Text>
                    )}
                </View>

                {/* 彩色竖条 */}
                <View style={[styles.bar, { backgroundColor: color }]} />

                {/* 内容 */}
                <View style={styles.actionBody}>
                    <Text
                        style={[styles.actionTitle, checked && styles.actionTitleDone]}
                        numberOfLines={1}
                    >
                        {action.title}
                    </Text>
                    {tagLabel ? (
                        <View style={[styles.tag, { backgroundColor: color + '12' }]}>
                            <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>
                                {tagLabel}
                            </Text>
                        </View>
                    ) : null}
                </View>


                {/* 打卡 */}
                <TouchableOpacity
                    onPress={(e) => {
                        e.stopPropagation();
                        onCheckIn(action.id, todayStr);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={styles.checkHit}
                >
                    {checked ? (
                        <Ionicons name="checkmark-circle" size={22} color="#34C759" />
                    ) : (
                        <View style={styles.emptyCircle} />
                    )}
                </TouchableOpacity>
            </TouchableOpacity>
        );
    };

    // =============================================
    // 渲染：想法行
    // =============================================
    const renderThought = (thought, index) => {
        const preview = thought.content
            ? thought.content.replace(/[#*\n]/g, ' ').trim().slice(0, 50)
            : '';
        // 格式化时间
        const timeAgo = (() => {
            if (!thought.created_at) return '';
            const d = new Date(thought.created_at);
            const now = new Date();
            const diffMs = now - d;
            const diffMins = Math.floor(diffMs / 60000);
            if (diffMins < 60) return `${diffMins}分钟前`;
            const diffHours = Math.floor(diffMins / 60);
            if (diffHours < 24) return `${diffHours}小时前`;
            const diffDays = Math.floor(diffHours / 24);
            if (diffDays < 7) return `${diffDays}天前`;
            return `${d.getMonth() + 1}/${d.getDate()}`;
        })();

        return (
            <TouchableOpacity
                key={thought.id}
                style={[styles.thoughtRow, index < recentThoughts.length - 1 && styles.rowBorder]}
                onPress={() => {
                    navigation?.navigate('BioDetail', {
                        bioItem: thought,
                        onSave: async () => { loadRecentThoughts(); },
                    });
                }}
                activeOpacity={0.6}
            >
                <View style={styles.thoughtDot}>
                    <Ionicons name="bulb" size={12} color="#F59E0B" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={styles.thoughtTitle} numberOfLines={1}>{thought.title}</Text>
                        {timeAgo ? <Text style={styles.thoughtTime}>{timeAgo}</Text> : null}
                    </View>
                    {preview ? (
                        <Text style={styles.thoughtSub} numberOfLines={1}>{preview}</Text>
                    ) : null}
                </View>
            </TouchableOpacity>
        );
    };

    // =============================================
    // 渲染：目标卡片（来自 HierarchyView，带进度环 + 详情）
    // =============================================
    const renderGoal = (goal) => {
        const stats = getGoalStats(goal.id);
        const color = goalColorMap[goal.id] || '#007AFF';
        const progress = stats.totalActions > 0 ? stats.checkedActions / stats.totalActions : 0;
        const allDone = stats.totalActions > 0 && stats.checkedActions === stats.totalActions;
        const pct = stats.totalActions > 0 ? Math.round(progress * 100) : null;

        return (
            <TouchableOpacity
                key={goal.id}
                style={styles.goalCard}
                onPress={() => onOpenPlanDetail(goal, 'goal')}
                activeOpacity={0.7}
            >
                {/* 左侧彩色指示条 */}
                <View style={[styles.goalAccent, { backgroundColor: color }]} />
                <View style={styles.goalRow}>
                    {/* 进度环 */}
                    <View style={styles.progressWrap}>
                        <ProgressRing
                            size={44}
                            strokeWidth={3.5}
                            progress={progress}
                            color={color}
                        />
                        <View style={styles.progressCenter}>
                            {pct !== null ? (
                                <Text style={[styles.progressNum, { color: allDone ? '#34C759' : color }]}>
                                    {pct}%
                                </Text>
                            ) : (
                                <Ionicons name="compass" size={14} color={color} />
                            )}
                        </View>
                    </View>

                    {/* 目标信息 */}
                    <View style={styles.goalInfo}>
                        <Text style={styles.goalTitle} numberOfLines={1}>{goal.title}</Text>
                        <View style={styles.goalMetaRow}>
                            {stats.projects > 0 && (
                                <View style={styles.goalChip}>
                                    <Ionicons name="folder-outline" size={10} color="#8E8E93" />
                                    <Text style={styles.goalChipText}>{stats.projects} 项目</Text>
                                </View>
                            )}
                            {stats.totalActions > 0 && (
                                <View style={styles.goalChip}>
                                    <Ionicons name="checkbox-outline" size={10} color={allDone ? '#34C759' : '#8E8E93'} />
                                    <Text style={[styles.goalChipText, allDone && { color: '#34C759' }]}>
                                        {stats.checkedActions}/{stats.totalActions}
                                    </Text>
                                </View>
                            )}
                            {stats.projects === 0 && stats.totalActions === 0 && (
                                <Text style={styles.goalMeta}>点击查看详情</Text>
                            )}
                        </View>
                    </View>

                    <Ionicons name="chevron-forward" size={16} color="#D1D1D6" />
                </View>
            </TouchableOpacity>
        );
    };

    // =============================================
    // 渲染：独立行动行（来自 HierarchyView）
    // =============================================
    const renderStandaloneAction = (habit) => {
        const checked = isCheckedToday(habit.id);
        const streak = calculateStreak(habit.id, habitLogs);
        const soul = getSoulAttribute(habit.color_type);
        const color = soul?.color || '#6366F1';

        return (
            <TouchableOpacity
                key={habit.id}
                style={styles.standaloneRow}
                onPress={() => onOpenPlanDetail(habit, 'habit')}
                activeOpacity={0.6}
            >
                <View style={[styles.saIconWrap, { backgroundColor: color + '14' }]}>
                    {checked ? (
                        <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                    ) : (
                        <Ionicons name="radio-button-off" size={16} color={color} />
                    )}
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={[styles.standaloneTitle, checked && styles.titleDone]} numberOfLines={1}>
                        {habit.title}
                    </Text>
                    {(streak > 0 || habit.start_time) && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 8 }}>
                            {habit.start_time && (
                                <Text style={styles.saSubtext}>
                                    {habit.start_time}{habit.end_time ? `-${habit.end_time}` : ''}
                                </Text>
                            )}
                            {streak > 0 && (
                                <Text style={styles.streakBadge}>🔥{streak}天</Text>
                            )}
                        </View>
                    )}
                </View>
                <Ionicons name="chevron-forward" size={14} color="#D1D1D6" />
            </TouchableOpacity>
        );
    };

    // =============================================
    // 主渲染
    // =============================================
    return (
        <View style={styles.root}>
            {/* 背景渐变层 */}
            <LinearGradient
                colors={['#EEF2FF', '#F0F4FF', '#FDF2F8', '#EEF2FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            {/* 装饰光斑 */}
            <View style={styles.glowSpot1} />
            <View style={styles.glowSpot2} />

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleFullRefresh} />}
                showsVerticalScrollIndicator={false}
            >
                {/* ====== 日期头 + 番茄钟入口 ====== */}
                <View style={styles.dateBlock}>
                    <View style={styles.dateLeft}>
                        <Text style={styles.dateDay}>{dateHeader.day}</Text>
                        <View style={styles.dateMeta}>
                            <Text style={styles.dateWeekday}>{dateHeader.weekday}</Text>
                            <Text style={styles.dateMonth}>{dateHeader.month}</Text>
                        </View>
                    </View>
                    {/* 番茄钟入口 */}
                    <TouchableOpacity
                        style={styles.timerPill}
                        onPress={handleStartFocus}
                        activeOpacity={0.65}
                    >
                        <Ionicons name="timer-outline" size={16} color="#6366F1" />
                        <Text style={styles.timerPillText}>{focusDisplay}</Text>
                    </TouchableOpacity>
                </View>

                {/* ====== 迷你周历条 ====== */}
                <WeekStrip />



                {/* ====== 甘特图（来自全局视图） ====== */}
                <GlassCard style={{ paddingHorizontal: 0 }}>
                    <ProjectGanttChart
                        plans={plans}
                        onProjectPress={onOpenPlanDetail}
                        goalColorMap={goalColorMap}
                    />
                </GlassCard>

                {/* ========== 今日行动 ========== */}
                <GlassCard>
                    {unifiedActions.length > 0 ? (
                        unifiedActions.map((a) => renderAction(a))
                    ) : (
                        <View style={styles.empty}>
                            <Ionicons name="sunny-outline" size={24} color="#C7C7CC" />
                            <Text style={styles.emptyText}>今日无事，好好休息</Text>
                        </View>
                    )}
                </GlassCard>

                {/* ========== 目标（来自全局视图，进度环版本） ========== */}
                {goals.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="flag" size={13} color="#6366F1" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>目标</Text>
                        </View>
                        <GlassCard>
                            {goals.map(renderGoal)}
                        </GlassCard>
                    </>
                )}

                {/* ========== 独立项目（来自全局视图） ========== */}
                {standaloneProjects.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="folder-open" size={13} color="#34C759" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>独立项目</Text>
                        </View>
                        <GlassCard>
                            {standaloneProjects.map(p => {
                                const pActions = plans.filter(a => a.type === 'habit' && a.parent_id === p.id && a.status !== 'done' && a.status !== 'farewell');
                                const pChecked = pActions.filter(a => habitLogs[a.id]?.has(todayStr)).length;
                                return (
                                    <TouchableOpacity
                                        key={p.id}
                                        style={styles.standaloneRow}
                                        onPress={() => onOpenPlanDetail(p, 'project')}
                                        activeOpacity={0.6}
                                    >
                                        <View style={[styles.saIconWrap, { backgroundColor: 'rgba(52, 199, 89, 0.12)' }]}>
                                            <Ionicons name="folder" size={15} color="#34C759" />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 10 }}>
                                            <Text style={styles.standaloneTitle} numberOfLines={1}>{p.title}</Text>
                                            {pActions.length > 0 && (
                                                <Text style={styles.saSubtext}>{pChecked}/{pActions.length} 行动</Text>
                                            )}
                                        </View>
                                        <Ionicons name="chevron-forward" size={14} color="#D1D1D6" />
                                    </TouchableOpacity>
                                );
                            })}
                        </GlassCard>
                    </>
                )}

                {/* ========== 独立行动（来自全局视图） ========== */}
                {standaloneHabits.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="flash" size={13} color="#FF9500" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>独立行动</Text>
                        </View>
                        <GlassCard>
                            {standaloneHabits.map(renderStandaloneAction)}
                        </GlassCard>
                    </>
                )}

                {/* ========== 涌现 · 想法 ========== */}
                {recentThoughts.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="sparkles" size={13} color="#F59E0B" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>涌现</Text>
                            <TouchableOpacity
                                onPress={() => navigation?.navigate('Thoughts')}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Text style={styles.seeAll}>全部 →</Text>
                            </TouchableOpacity>
                        </View>
                        <GlassCard>
                            {recentThoughts.map((t, i) => renderThought(t, i))}
                        </GlassCard>
                    </>
                )}

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* ====== 专注计时器 Modal ====== */}
            <FocusTimer
                visible={showFocusTimer}
                onClose={() => setShowFocusTimer(false)}
                actions={unifiedActions}
                onCheckIn={onCheckIn}
                onComplete={() => {
                    loadFocusStats();
                    onRefresh?.();
                }}
            />
        </View>
    );
};

// =============================================
// 样式
// =============================================
const styles = StyleSheet.create({
    root: {
        flex: 1,
    },
    scroll: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 20,
    },

    // ===== 装饰光斑 =====
    glowSpot1: {
        position: 'absolute',
        top: -40,
        right: -60,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(99, 102, 241, 0.08)',
    },
    glowSpot2: {
        position: 'absolute',
        top: 200,
        left: -80,
        width: 240,
        height: 240,
        borderRadius: 120,
        backgroundColor: 'rgba(236, 72, 153, 0.06)',
    },

    // ===== 日期头 =====
    dateBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
        paddingTop: 4,
    },
    dateLeft: {
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    dateDay: {
        fontSize: 36,
        fontWeight: '200',
        color: '#1C1C1E',
        lineHeight: 40,
        letterSpacing: -1,
    },
    dateMeta: {
        marginLeft: 6,
        paddingBottom: 3,
    },
    dateWeekday: {
        fontSize: 13,
        fontWeight: '500',
        color: '#6B7280',
    },
    dateMonth: {
        fontSize: 11,
        color: '#9CA3AF',
        marginTop: 1,
    },

    // ===== 迷你周历条 =====
    weekStrip: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingHorizontal: 4,
    },
    weekDay: {
        alignItems: 'center',
        flex: 1,
    },
    weekLabel: {
        fontSize: 11,
        fontWeight: '500',
        color: '#9CA3AF',
        marginBottom: 4,
    },
    weekLabelToday: {
        color: '#6366F1',
        fontWeight: '600',
    },
    weekDateCircle: {
        width: 30,
        height: 30,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
    },
    weekDateCircleToday: {
        backgroundColor: '#6366F1',
    },
    weekDate: {
        fontSize: 14,
        fontWeight: '500',
        color: '#6B7280',
    },
    weekDateToday: {
        color: '#FFFFFF',
        fontWeight: '700',
    },



    // ===== 毛玻璃卡片 =====
    card: {
        borderRadius: 18,
        overflow: 'hidden',
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.7)',
    },
    cardInner: {
        paddingHorizontal: 14,
        paddingVertical: 4,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    cardAndroid: {
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        paddingHorizontal: 14,
        paddingVertical: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
    },

    // ===== 分区标题 =====
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        marginTop: 4,
        paddingHorizontal: 4,
    },
    sectionLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: '#9CA3AF',
        letterSpacing: 1,
    },
    seeAll: {
        fontSize: 12,
        color: '#6366F1',
        fontWeight: '500',
    },

    // ===== 通用分隔线 =====
    rowBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    },

    // ===== 行动行 =====
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
    },
    emptyCircle: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: '#D1D1D6',
    },

    // 时间列
    timeCol: {
        width: 52,
        alignItems: 'flex-end',
        paddingRight: 8,
    },
    timeText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#6B7280',
        fontVariant: ['tabular-nums'],
    },
    durationText: {
        fontSize: 10,
        fontWeight: '400',
        color: '#B0B5C0',
        fontVariant: ['tabular-nums'],
        marginTop: 1,
    },
    timeDot: {
        fontSize: 14,
        color: '#C7C7CC',
    },

    // 彩色竖条
    bar: {
        width: 3,
        alignSelf: 'stretch',
        borderRadius: 1.5,
        marginRight: 10,
    },

    // 内容体
    actionBody: {
        flex: 1,
        justifyContent: 'center',
    },
    actionTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },
    actionTitleDone: {
        textDecorationLine: 'line-through',
        color: '#C7C7CC',
    },

    // 标签 pill
    tag: {
        alignSelf: 'flex-start',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 1.5,
        marginTop: 3,
    },
    tagLabel: {
        fontSize: 10,
        fontWeight: '600',
    },

    // 番茄钟入口 pill
    timerPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        gap: 5,
    },
    timerPillText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6366F1',
        fontVariant: ['tabular-nums'],
    },

    // 打卡
    checkHit: {
        width: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ===== 想法行 =====
    thoughtRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 11,
    },
    thoughtDot: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(245, 158, 11, 0.10)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1C1C1E',
        flex: 1,
        marginRight: 8,
    },
    thoughtTime: {
        fontSize: 11,
        color: '#C7C7CC',
        fontWeight: '400',
    },
    thoughtSub: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 2,
        lineHeight: 16,
    },

    // ===== 目标卡片 =====
    goalCard: {
        flexDirection: 'row',
        marginBottom: 2,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
        overflow: 'hidden',
    },
    goalAccent: {
        width: 3,
        borderRadius: 1.5,
        marginVertical: 10,
    },
    goalRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 14,
    },
    progressWrap: {
        position: 'relative',
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressCenter: {
        position: 'absolute',
        alignItems: 'center',
        justifyContent: 'center',
    },
    progressNum: {
        fontSize: 11,
        fontWeight: '700',
    },
    goalInfo: {
        flex: 1,
        marginLeft: 12,
    },
    goalTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },
    goalMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
        gap: 8,
    },
    goalChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(0,0,0,0.03)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    goalChipText: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500',
    },
    goalMeta: {
        fontSize: 12,
        color: '#8E8E93',
        marginTop: 2,
    },

    // ===== 独立项目/行动 =====
    standaloneRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 11,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.05)',
    },
    saIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    standaloneTitle: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1C1C1E',
    },
    saSubtext: {
        fontSize: 11,
        color: '#9CA3AF',
        fontWeight: '400',
    },
    titleDone: {
        textDecorationLine: 'line-through',
        color: '#C7C7CC',
    },
    streakBadge: {
        fontSize: 11,
        color: '#FF9500',
        fontWeight: '600',
    },

    // ===== 空状态 =====
    empty: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    emptyText: {
        fontSize: 13,
        color: '#C7C7CC',
        marginTop: 6,
    },
});

export default DaseinView;
