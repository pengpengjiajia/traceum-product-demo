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

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    View, Text, StyleSheet, TouchableOpacity, ScrollView,
    RefreshControl, Platform, Dimensions, PanResponder, Animated, Easing, Modal
} from 'react-native';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
    getThoughtsLinkedToPlans,
    getMostActivePile,
    getPinnedPilesWithChildren,
    getAllNonDiaryPiles,
    toggleThoughtPin,
    getTodayFocusStatsGlobal,
    getTodayFocusSessionsWithPlan,
    getStandaloneProjects,
    getUnlinkedHabits,
    getDiaries,
    saveDiaryToThoughtsPile,
    getTodayDiaryFromPile,
} from '@shared/database';
import EnergyHeatmap from '@shared/components/charts/EnergyHeatmap';
import { getSoulAttribute } from '@shared/theme/constants';
import { calculateStreak } from '../utils';
import ProjectGanttChart, { BAR_COLORS } from './ProjectGanttChart';
import WeekStrip from './WeekStrip';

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
// 相对时间工具
// =============================================
const getRelativeTime = (timestamp) => {
    if (!timestamp) return '';
    const now = Date.now();
    const ts = typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime();
    const diff = Math.max(0, now - ts);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}天前`;
    if (days < 30) return `${Math.floor(days / 7)}周前`;
    return `${Math.floor(days / 30)}月前`;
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

// WeekStrip component extracted to ./WeekStrip.js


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
    onSwitchToAction,
    navigation,
    COLORS,
    onSearch,
    onAdd,
}) => {
    const [linkedThoughts, setLinkedThoughts] = useState([]);
    const [pinnedPiles, setPinnedPiles] = useState([]);
    const [selectedPileIdx, setSelectedPileIdx] = useState(0);
    const [showPilePicker, setShowPilePicker] = useState(false);
    const [allPiles, setAllPiles] = useState([]);
    const [focusMinutes, setFocusMinutes] = useState(0);
    const [focusCount, setFocusCount] = useState(0);
    const [todayFocusSessions, setTodayFocusSessions] = useState([]);
    const [todayDiary, setTodayDiary] = useState(null);

    // ---- 专注计时器状态 ----
    const [showFocusTimer, setShowFocusTimer] = useState(false);

    // ---- 独立数据（来自 HierarchyView）----
    const [standaloneProjects, setStandaloneProjects] = useState([]);
    const [standaloneHabits, setStandaloneHabits] = useState([]);
    const [selectedGroupTab, setSelectedGroupTab] = useState(0);
    const pagerRef = useRef(null);
    const { width: screenWidth } = Dimensions.get('window');
    const contentWidth = screenWidth - 48;

    // Today
    const today = useMemo(() => new Date(), []);
    const todayStr = useMemo(() => today.toISOString().split('T')[0], [today]);

    // ---- 选中日期 ----
    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [weekOffset, setWeekOffset] = useState(0);
    const [scrollEnabled, setScrollEnabled] = useState(true);
    const isSelectedToday = selectedDate === todayStr;

    const isCheckedOnDate = useCallback((id, dateStr) => habitLogs[id]?.has(dateStr) || false, [habitLogs]);
    const isCheckedToday = useCallback((id) => isCheckedOnDate(id, todayStr), [isCheckedOnDate, todayStr]);

    // 日期格式化（基于选中日期）
    const dateHeader = useMemo(() => {
        const d = new Date(selectedDate + 'T00:00:00');
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        const m = d.getMonth() + 1;
        const day = d.getDate();
        const w = weekdays[d.getDay()];
        return { day, weekday: `星期${w}`, month: `${m}月` };
    }, [selectedDate]);

    // 加载最近想法
    const loadLinkedThoughts = useCallback(async () => {
        try {
            const groups = await getThoughtsLinkedToPlans();
            setLinkedThoughts(groups);
        } catch (e) {
            console.error('加载关联想法失败:', e);
        }
    }, []);

    const loadPinnedPiles = useCallback(async () => {
        try {
            const piles = await getPinnedPilesWithChildren();
            setPinnedPiles(piles);
            // 修正选中索引
            setSelectedPileIdx(prev => Math.min(prev, Math.max(0, piles.length - 1)));
        } catch (e) {
            console.error('加载固定想法堆失败:', e);
        }
    }, []);

    const loadAllPilesForPicker = useCallback(async () => {
        try {
            const piles = await getAllNonDiaryPiles();
            setAllPiles(piles);
        } catch (e) {
            console.error('加载全部想法堆失败:', e);
        }
    }, []);

    const handleTogglePilePin = useCallback(async (pileId, currentlyPinned) => {
        await toggleThoughtPin([pileId], !currentlyPinned);
        await loadAllPilesForPicker();
        await loadPinnedPiles();
    }, [loadAllPilesForPicker, loadPinnedPiles]);

    // 加载选中日期日记
    const loadSelectedDiary = useCallback(async () => {
        try {
            const pileDiary = await getTodayDiaryFromPile(selectedDate);
            if (pileDiary) {
                setTodayDiary(pileDiary);
                return;
            }
            const all = await getDiaries();
            const diary = all.find(d => d.date === selectedDate);
            setTodayDiary(diary || null);
        } catch (e) {
            console.error('加载日记失败:', e);
        }
    }, [selectedDate]);

    // 选中日期变化时重新加载日记
    useEffect(() => {
        loadSelectedDiary();
    }, [selectedDate]);

    // 计算选中日期的行动列表
    const selectedActions = useMemo(() => {
        const selDate = new Date(selectedDate + 'T00:00:00');
        const selJsDay = selDate.getDay();

        return unifiedActions.filter(h => {
            const freqType = h.frequency_type || 'daily';
            if (freqType === 'one_time') {
                if (!h.start_date) return false;
                return h.start_date.split('T')[0] === selectedDate;
            }
            if (freqType === 'daily') return true;
            if (freqType === 'weekly') {
                if (!h.frequency_value) return true;
                return h.frequency_value.split(',').includes(String(selJsDay));
            }
            if (freqType === 'interval') {
                if (!h.frequency_value) return true;
                const interval = parseInt(h.frequency_value);
                if (isNaN(interval) || interval <= 0) return true;
                const startD = h.start_date ? new Date(h.start_date) : new Date(h.created_at);
                startD.setHours(0, 0, 0, 0);
                const diffTime = selDate.getTime() - startD.getTime();
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays < 0) return false;
                return diffDays % interval === 0;
            }
            return true;
        }).map(h => ({
            ...h,
            _isChecked: isCheckedOnDate(h.id, selectedDate),
        }));
    }, [unifiedActions, selectedDate, isCheckedOnDate]);

    // 聚合所有打卡日志为热力图数据
    const allCheckInLogs = useMemo(() => {
        const logs = [];
        Object.values(habitLogs).forEach(dateSet => {
            if (dateSet && dateSet.forEach) {
                dateSet.forEach(dateStr => {
                    logs.push({ date: dateStr });
                });
            }
        });
        return logs;
    }, [habitLogs]);

    // 加载今日专注时间 + 明细
    const loadFocusStats = useCallback(async () => {
        try {
            const stats = await getTodayFocusStatsGlobal();
            setFocusMinutes(stats.totalMinutes);
            setFocusCount(stats.count);
            const sessions = await getTodayFocusSessionsWithPlan();
            setTodayFocusSessions(sessions);
        } catch (e) {
            setFocusMinutes(0);
            setFocusCount(0);
            setTodayFocusSessions([]);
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
        loadLinkedThoughts();
        loadPinnedPiles();
        loadFocusStats();
        loadStandalone();
        loadSelectedDiary();
    }, [plans]);

    const handleFullRefresh = useCallback(async () => {
        await onRefresh?.();
        await loadLinkedThoughts();
        await loadPinnedPiles();
        await loadFocusStats();
        await loadStandalone();
        await loadSelectedDiary();
    }, [onRefresh, loadLinkedThoughts, loadPinnedPiles, loadFocusStats, loadStandalone, loadSelectedDiary]);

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
                        onCheckIn(action.id, selectedDate);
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
    // (renderThought removed — replaced by inline rendering in 涌现 section)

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
        <View style={[styles.root, { backgroundColor: 'transparent' }]}>
            {/* 装饰光斑 */}
            <View style={styles.glowSpot1} />
            <View style={styles.glowSpot2} />

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.scroll}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleFullRefresh} />}
                showsVerticalScrollIndicator={false}
                scrollEnabled={scrollEnabled}
            >
                {/* ====== 规划标题 + 按钮 ====== */}
                <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingHorizontal: 20,
                    paddingBottom: 8,
                }}>
                    <Text style={{
                        fontSize: 36,
                        fontFamily: 'NotoSerifSC_700Bold',
                        color: '#1C1C1E',
                        letterSpacing: -0.5,
                    }}>规划</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <TouchableOpacity
                            onPress={onSearch}
                            style={{
                                width: 40, height: 40, borderRadius: 20,
                                backgroundColor: '#FFF',
                                shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
                                alignItems: 'center', justifyContent: 'center',
                            }}
                        >
                            <Ionicons name="search" size={22} color="#1C1C1E" />
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={onAdd}
                            style={{
                                width: 40, height: 40, borderRadius: 20,
                                backgroundColor: '#FFF',
                                shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
                                alignItems: 'center', justifyContent: 'center',
                            }}
                        >
                            <Ionicons name="add" size={24} color="#1C1C1E" />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* ====== 日期头 + 番茄钟入口 ====== */}
                <View style={styles.dateBlock}>
                    <TouchableOpacity style={styles.dateLeft} activeOpacity={0.6} onPress={() => onSwitchToAction?.()}>
                        <Text style={styles.dateDay}>{dateHeader.day}</Text>
                        <View style={styles.dateMeta}>
                            <Text style={styles.dateWeekday}>{dateHeader.weekday}</Text>
                            <Text style={styles.dateMonth}>{dateHeader.month}</Text>
                        </View>
                        <Ionicons name="calendar-outline" size={16} color="#9CA3AF" style={{ marginLeft: 6, marginTop: 2 }} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={handleStartFocus}
                        activeOpacity={0.7}
                        style={styles.focusEntry}
                    >
                        <View style={styles.focusEntryPlayDot}>
                            <Ionicons name="play" size={9} color="#FFF" style={{ marginLeft: 1 }} />
                        </View>
                        <Text style={styles.focusEntryLabel}>今日专注</Text>
                        <View style={styles.focusEntryDivider} />
                        <Text style={styles.focusEntryTime}>{focusDisplay}</Text>
                    </TouchableOpacity>
                </View>

                {/* ====== 迷你周历条 ====== */}
                <WeekStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} weekOffset={weekOffset} onWeekChange={setWeekOffset} onScrollLock={(locked) => setScrollEnabled(!locked)} />

                {/* ====== 今日行动 ====== */}
                <TouchableOpacity activeOpacity={0.7} onPress={() => onSwitchToAction?.()}>
                    <View style={{ marginBottom: 12 }}>
                        {selectedActions.length > 0 ? (
                            selectedActions.map((a) => renderAction(a))
                        ) : (
                            <View style={styles.empty}>
                                <Ionicons name="sunny-outline" size={24} color="#C7C7CC" />
                                <Text style={styles.emptyText}>今日无事，好好休息</Text>
                            </View>
                        )}
                    </View>
                </TouchableOpacity>

                {/* ====== 投入轨迹 + 今日日记 (并排) ====== */}
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, alignItems: 'stretch' }}>
                    <GlassCard style={{ flex: 1, marginBottom: 0 }}>
                        <View style={{ paddingVertical: 4 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                <View style={{ width: 16, height: 16, borderRadius: 5, backgroundColor: '#FF9500', alignItems: 'center', justifyContent: 'center', marginRight: 5 }}>
                                    <Ionicons name="flame" size={9} color="#FFF" />
                                </View>
                                <Text style={{ fontSize: 11, fontWeight: '700', color: '#4B5563', letterSpacing: 0.3 }}>{dateHeader.month}轨迹</Text>
                            </View>
                            {(() => {
                                const now = new Date();
                                const year = now.getFullYear();
                                const month = now.getMonth();
                                const daysInMonth = new Date(year, month + 1, 0).getDate();
                                const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
                                const monthLogs = allCheckInLogs.filter(l => l.date >= monthStart && l.date <= `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`);
                                return (
                                    <EnergyHeatmap
                                        logs={monthLogs}
                                        color="#6366F1"
                                        cols={7}
                                        rows={Math.ceil(daysInMonth / 7)}
                                        blockSize={8}
                                        blockMargin={3}
                                        startDate={monthStart}
                                        maxDays={daysInMonth}
                                        horizontal
                                    />
                                );
                            })()}
                        </View>
                    </GlassCard>

                    <GlassCard style={{ flex: 1, marginBottom: 0 }}>
                        <TouchableOpacity
                            onPress={() => {
                                navigation?.navigate('BioDetail', {
                                    bioItem: todayDiary ? {
                                        id: todayDiary.id,
                                        title: todayDiary.title || `${selectedDate} 日记`,
                                        content: todayDiary.content || '',
                                        date: todayDiary.date,
                                        images: typeof todayDiary.images === 'string' ? JSON.parse(todayDiary.images || '[]') : (todayDiary.images || []),
                                    } : {
                                        title: `${dateHeader.month}${dateHeader.day}日 日记`,
                                        content: '',
                                        date: selectedDate,
                                        images: [],
                                    },
                                    onSave: async (savedItem) => {
                                        await saveDiaryToThoughtsPile(savedItem);
                                        loadSelectedDiary();
                                        onRefresh?.();
                                    },
                                });
                            }}
                            activeOpacity={0.7}
                            style={{ paddingVertical: 4, flex: 1 }}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                <View style={{ width: 16, height: 16, borderRadius: 5, backgroundColor: '#34C759', alignItems: 'center', justifyContent: 'center', marginRight: 5 }}>
                                    <Ionicons name="book" size={9} color="#FFF" />
                                </View>
                                <Text style={{ fontSize: 11, fontWeight: '700', color: '#4B5563', letterSpacing: 0.3 }}>{isSelectedToday ? '今日日记' : `${dateHeader.month}${dateHeader.day}日`}</Text>
                            </View>
                            <Text style={{ fontSize: 12, color: todayDiary?.content ? '#4B5563' : '#9CA3AF', lineHeight: 18, fontStyle: todayDiary?.content ? 'normal' : 'italic' }} numberOfLines={3}>
                                {todayDiary?.content
                                    ? todayDiary.content.replace(/<[^>]*>/g, '').substring(0, 60)
                                    : '记录今天的想法与感受…'}
                            </Text>
                        </TouchableOpacity>
                    </GlassCard>
                </View>

                {/* ====== 甘特图（来自全局视图） ====== */}
                <GlassCard style={{ paddingHorizontal: 0 }}>
                    <ProjectGanttChart
                        plans={plans}
                        onProjectPress={onOpenPlanDetail}
                        goalColorMap={goalColorMap}
                    />
                </GlassCard>

                {/* ========== 涌现 · 关联想法 ========== */}
                {linkedThoughts.length > 0 && (
                    <>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="link" size={13} color="#6366F1" style={{ marginRight: 5 }} />
                            <Text style={styles.sectionLabel}>关联想法</Text>
                            <TouchableOpacity
                                onPress={() => navigation?.navigate('Thoughts')}
                                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                                <Text style={styles.seeAll}>全部 →</Text>
                            </TouchableOpacity>
                        </View>
                        <GlassCard>
                            {linkedThoughts.map((group) => (
                                <View key={group.planId} style={{ paddingVertical: 8 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                        <Ionicons
                                            name={group.planType === 'goal' ? 'flag' : group.planType === 'project' ? 'folder' : 'flash'}
                                            size={12}
                                            color="#9CA3AF"
                                        />
                                        <Text style={{ fontSize: 11, color: '#9CA3AF', fontWeight: '500', marginLeft: 4 }} numberOfLines={1}>
                                            {group.planTitle} · {group.thoughts.length}条想法
                                        </Text>
                                    </View>
                                    {group.thoughts.slice(0, 2).map((t, idx) => (
                                        <TouchableOpacity
                                            key={t.id}
                                            style={[styles.thoughtRow, idx < Math.min(group.thoughts.length, 2) - 1 && styles.rowBorder]}
                                            onPress={() => navigation?.navigate('BioDetail', {
                                                bioItem: t,
                                                onSave: async () => { loadLinkedThoughts(); },
                                            })}
                                            activeOpacity={0.6}
                                        >
                                            <View style={styles.thoughtDot}>
                                                <Ionicons name="bulb" size={12} color="#6366F1" />
                                            </View>
                                            <View style={{ flex: 1, marginLeft: 10 }}>
                                                <Text style={styles.thoughtTitle} numberOfLines={1}>{t.title}</Text>
                                                {t.content ? (
                                                    <Text style={styles.thoughtSub} numberOfLines={1}>
                                                        {t.content.replace(/[#*\n]/g, ' ').trim().slice(0, 40)}
                                                    </Text>
                                                ) : null}
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            ))}
                        </GlassCard>
                    </>
                )}

                {/* ========== 涌现 · 最近沉思（多堆支持） ========== */}
                {(() => {
                    const selectedPile = pinnedPiles[selectedPileIdx] || null;

                    return (
                        <>
                            <View style={styles.sectionHeader}>
                                <Ionicons name="layers" size={13} color="#F59E0B" style={{ marginRight: 5 }} />
                                <Text style={styles.sectionLabel}>最近沉思</Text>
                                <View style={{ flex: 1 }} />
                                <TouchableOpacity
                                    onPress={() => {
                                        loadAllPilesForPicker();
                                        setShowPilePicker(true);
                                    }}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                    style={{ marginRight: 10 }}
                                >
                                    <Ionicons name="settings-outline" size={15} color="#9CA3AF" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={() => navigation?.navigate('Thoughts')}
                                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                >
                                    <Text style={styles.seeAll}>查看 →</Text>
                                </TouchableOpacity>
                            </View>

                            {pinnedPiles.length > 0 ? (
                                <>
                                    {/* ---- 横向 Pill Tab 栏 ---- */}
                                    {pinnedPiles.length > 1 && (
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            style={{ marginBottom: 8 }}
                                            contentContainerStyle={{ paddingHorizontal: 2, gap: 8 }}
                                        >
                                            {pinnedPiles.map((pile, idx) => {
                                                const isActive = idx === selectedPileIdx;
                                                return (
                                                    <TouchableOpacity
                                                        key={pile.id}
                                                        style={[
                                                            styles.pilePill,
                                                            isActive && styles.pilePillActive,
                                                        ]}
                                                        onPress={() => setSelectedPileIdx(idx)}
                                                        activeOpacity={0.7}
                                                    >
                                                        <Ionicons name="layers" size={11} color={isActive ? '#D97706' : '#9CA3AF'} style={{ marginRight: 4 }} />
                                                        <Text
                                                            style={[
                                                                styles.pilePillText,
                                                                isActive && styles.pilePillTextActive,
                                                            ]}
                                                            numberOfLines={1}
                                                        >
                                                            {pile.title}
                                                        </Text>
                                                        <Text style={[
                                                            styles.pilePillCount,
                                                            isActive && { color: '#D97706' },
                                                        ]}>
                                                            {pile.child_count}
                                                        </Text>
                                                    </TouchableOpacity>
                                                );
                                            })}
                                        </ScrollView>
                                    )}

                                    {/* ---- 选中堆内容 ---- */}
                                    {selectedPile && (
                                        <>
                                            {(selectedPile.recentChildren || []).map((child) => (
                                                <View key={child.id} style={styles.tcCard}>
                                                    {/* 左侧琐琥色强调线 */}
                                                    <View style={styles.tcAccent} />
                                                    <TouchableOpacity
                                                        style={styles.tcBody}
                                                        onPress={() => navigation?.navigate('BioDetail', {
                                                            bioItem: child,
                                                            onSave: async () => { loadPinnedPiles(); },
                                                        })}
                                                        activeOpacity={0.55}
                                                    >
                                                        {/* 面包屑 */}
                                                        <View style={styles.tcBreadcrumb}>
                                                            <View style={styles.tcBreadcrumbDot} />
                                                            <Text style={styles.tcBreadcrumbText} numberOfLines={1}>
                                                                {selectedPile.title}
                                                            </Text>
                                                        </View>
                                                        {/* 标题 */}
                                                        <Text style={styles.tcTitle} numberOfLines={1}>{child.title}</Text>
                                                        {/* 内容预览 */}
                                                        {child.content ? (
                                                            <View style={styles.tcContentRow}>
                                                                <Ionicons name="bulb-outline" size={13} color="#F59E0B" style={{ marginTop: 1.5 }} />
                                                                <Text style={styles.tcContentText} numberOfLines={2}>
                                                                    {child.content.replace(/[#*\n]/g, ' ').replace(/<[^>]*>/g, '').trim().slice(0, 80)}
                                                                </Text>
                                                            </View>
                                                        ) : null}
                                                        {/* 底部信息行 */}
                                                        <View style={styles.tcFooter}>
                                                            {child.updated_at ? (
                                                                <View style={styles.tcTimeRow}>
                                                                    <Ionicons name="time-outline" size={11} color="#C7C7CC" />
                                                                    <Text style={styles.tcTimeText}>{getRelativeTime(child.updated_at)}</Text>
                                                                </View>
                                                            ) : null}
                                                            <View style={{ flex: 1 }} />
                                                            <Ionicons name="chevron-forward" size={14} color="#D1D5DB" />
                                                        </View>
                                                    </TouchableOpacity>
                                                </View>
                                            ))}
                                        </>
                                    )}
                                </>
                            ) : (
                                /* ---- 空状态 ---- */
                                <GlassCard>
                                    <TouchableOpacity
                                        style={styles.emptyPilePrompt}
                                        onPress={() => {
                                            loadAllPilesForPicker();
                                            setShowPilePicker(true);
                                        }}
                                        activeOpacity={0.6}
                                    >
                                        <Ionicons name="add-circle-outline" size={24} color="#F59E0B" />
                                        <Text style={styles.emptyPileText}>选择想法堆</Text>
                                        <Text style={styles.emptyPileSub}>固定常关注的想法堆到这里</Text>
                                    </TouchableOpacity>
                                </GlassCard>
                            )}
                        </>
                    );
                })()}

                {/* ====== 堆选择器 Modal ====== */}
                <Modal
                    visible={showPilePicker}
                    transparent
                    animationType="slide"
                    onRequestClose={() => setShowPilePicker(false)}
                >
                    <TouchableOpacity
                        style={styles.pickerOverlay}
                        activeOpacity={1}
                        onPress={() => setShowPilePicker(false)}
                    >
                        <View style={styles.pickerSheet}>
                            <View style={styles.pickerHandle} />
                            <Text style={styles.pickerTitle}>选择想法堆</Text>
                            <Text style={styles.pickerSub}>勾选后将固定显示在规划页</Text>
                            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                                {allPiles.length === 0 && (
                                    <Text style={{ textAlign: 'center', color: '#9CA3AF', paddingVertical: 30, fontSize: 14 }}>
                                        暂无想法堆，去沉思页创建一个吧
                                    </Text>
                                )}
                                {allPiles.map((pile) => {
                                    const isPinned = pile.is_pinned === 1;
                                    return (
                                        <TouchableOpacity
                                            key={pile.id}
                                            style={styles.pickerRow}
                                            onPress={() => handleTogglePilePin(pile.id, isPinned)}
                                            activeOpacity={0.6}
                                        >
                                            <View style={[
                                                styles.pickerCheck,
                                                isPinned && styles.pickerCheckActive,
                                            ]}>
                                                {isPinned && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                            </View>
                                            <View style={{ flex: 1, marginLeft: 10 }}>
                                                <Text style={styles.pickerRowTitle} numberOfLines={1}>{pile.title}</Text>
                                                <Text style={styles.pickerRowCount}>{pile.child_count}条想法</Text>
                                            </View>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                            <TouchableOpacity
                                style={styles.pickerDone}
                                onPress={() => setShowPilePicker(false)}
                            >
                                <Text style={styles.pickerDoneText}>完成</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableOpacity>
                </Modal>

                {/* ========== 横向切换：目标 / 独立项目 / 独立行动 ========== */}
                {(() => {
                    // 构建所有分组 tab 数据
                    const allTabs = [];

                    goals.forEach(goal => {
                        const color = goalColorMap[goal.id] || '#6366F1';
                        const goalProjects = plans.filter(p => p.type === 'project' && p.parent_id === goal.id);
                        const goalDirectActions = plans.filter(p =>
                            p.type === 'habit' && p.parent_id === goal.id &&
                            p.status !== 'done' && p.status !== 'farewell'
                        );
                        const children = [];
                        // 项目 + 项目下的行动
                        goalProjects.forEach(proj => {
                            children.push({ type: 'project', item: proj, breadcrumb: `${goal.title} › 项目` });
                            const projActions = plans.filter(a =>
                                a.type === 'habit' && a.parent_id === proj.id &&
                                a.status !== 'done' && a.status !== 'farewell'
                            );
                            projActions.forEach(action => {
                                children.push({ type: 'action', item: action, breadcrumb: `${goal.title} › ${proj.title}` });
                            });
                        });
                        // 直属行动
                        goalDirectActions.forEach(action => {
                            children.push({ type: 'action', item: action, breadcrumb: `${goal.title} › 行动` });
                        });
                        if (children.length > 0) {
                            allTabs.push({ id: goal.id, label: goal.title, color, icon: 'flag', goalData: goal, children });
                        }
                    });

                    if (allTabs.length === 0) return null;

                    const safeIdx = selectedGroupTab < allTabs.length ? selectedGroupTab : 0;

                    const handleTabPress = (idx) => {
                        setSelectedGroupTab(idx);
                        pagerRef.current?.scrollTo({ x: idx * contentWidth, animated: true });
                    };

                    const handlePagerScroll = (e) => {
                        const page = Math.round(e.nativeEvent.contentOffset.x / contentWidth);
                        if (page >= 0 && page < allTabs.length && page !== selectedGroupTab) {
                            setSelectedGroupTab(page);
                        }
                    };

                    const renderTabContent = (tab) => {
                        return tab.children.map((child, idx) => {
                            const isLast = idx === tab.children.length - 1;

                            if (child.type === 'project') {
                                const proj = child.item;
                                const pActions = plans.filter(a => a.type === 'habit' && a.parent_id === proj.id && a.status !== 'done' && a.status !== 'farewell');
                                const pChecked = pActions.filter(a => habitLogs[a.id]?.has(todayStr)).length;
                                return (
                                    <TouchableOpacity
                                        key={proj.id}
                                        style={[styles.subCard, !isLast && styles.subCardBorder]}
                                        onPress={() => onOpenPlanDetail(proj, 'project')}
                                        activeOpacity={0.6}
                                    >
                                        <View style={styles.breadcrumbRow}>
                                            <View style={[styles.breadcrumbDot, { backgroundColor: tab.color }]} />
                                            <Text style={styles.breadcrumbText} numberOfLines={1}>
                                                {child.breadcrumb}
                                            </Text>
                                        </View>
                                        <Text style={styles.subCardTitle} numberOfLines={1}>{proj.title}</Text>
                                        {pActions.length > 0 && (
                                            <View style={styles.subCardMeta}>
                                                <Ionicons name="checkbox-outline" size={11} color="#8E8E93" />
                                                <Text style={styles.subCardMetaText}>{pChecked}/{pActions.length} 行动</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                );
                            } else {
                                const action = child.item;
                                const checked = isCheckedToday(action.id);
                                const streak = calculateStreak(action.id, habitLogs);
                                return (
                                    <TouchableOpacity
                                        key={action.id}
                                        style={[styles.subCard, !isLast && styles.subCardBorder]}
                                        onPress={() => onOpenPlanDetail(action, 'habit')}
                                        activeOpacity={0.6}
                                    >
                                        <View style={styles.breadcrumbRow}>
                                            <View style={[styles.breadcrumbDot, { backgroundColor: tab.color }]} />
                                            <Text style={styles.breadcrumbText} numberOfLines={1}>
                                                {child.breadcrumb}
                                            </Text>
                                        </View>
                                        <Text style={[styles.subCardTitle, checked && { color: '#C7C7CC', textDecorationLine: 'line-through' }]} numberOfLines={1}>
                                            {action.title}
                                        </Text>
                                        <View style={styles.subCardMeta}>
                                            {action.start_time && (
                                                <>
                                                    <Ionicons name="time-outline" size={11} color="#8E8E93" />
                                                    <Text style={styles.subCardMetaText}>
                                                        {action.start_time}{action.end_time ? `-${action.end_time}` : ''}
                                                    </Text>
                                                </>
                                            )}
                                            {streak > 0 && (
                                                <Text style={styles.streakBadge}>🔥{streak}天</Text>
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            }
                        });
                    };

                    return (
                        <GlassCard>
                            {/* ---- 横向 Tab 栏 ---- */}
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                style={styles.tabBar}
                                contentContainerStyle={styles.tabBarContent}
                            >
                                {allTabs.map((tab, idx) => {
                                    const isActive = idx === safeIdx;
                                    return (
                                        <TouchableOpacity
                                            key={tab.id}
                                            style={[
                                                styles.tabPill,
                                                isActive && { backgroundColor: tab.color + '18', borderColor: tab.color + '40' },
                                            ]}
                                            onPress={() => handleTabPress(idx)}
                                            activeOpacity={0.7}
                                        >
                                            <View style={[styles.tabDot, { backgroundColor: tab.color }]} />
                                            <Text
                                                style={[
                                                    styles.tabLabel,
                                                    isActive && { color: tab.color, fontWeight: '600' },
                                                ]}
                                                numberOfLines={1}
                                            >
                                                {tab.label}
                                            </Text>
                                            <Text style={[styles.tabCount, isActive && { color: tab.color }]}>
                                                {tab.children.length}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>

                            {/* ---- 横向滑动内容区 ---- */}
                            <ScrollView
                                ref={pagerRef}
                                horizontal
                                pagingEnabled
                                showsHorizontalScrollIndicator={false}
                                onMomentumScrollEnd={handlePagerScroll}
                                contentOffset={{ x: safeIdx * contentWidth, y: 0 }}
                                nestedScrollEnabled
                                style={styles.pager}
                            >
                                {allTabs.map((tab) => (
                                    <View key={tab.id} style={{ width: contentWidth }}>
                                        {renderTabContent(tab)}
                                    </View>
                                ))}
                            </ScrollView>
                        </GlassCard>
                    );
                })()}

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


    // WeekStrip styles moved to ./WeekStrip.js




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
    // ===== 横向 Tab 栏 =====
    tabBar: {
        marginTop: 8,
        marginBottom: 4,
    },
    tabBarContent: {
        paddingHorizontal: 2,
        gap: 8,
    },
    tabPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(0, 0, 0, 0.03)',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    tabDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        marginRight: 6,
    },
    tabLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: '#8E8E93',
        maxWidth: 100,
    },
    tabCount: {
        fontSize: 11,
        fontWeight: '600',
        color: '#C7C7CC',
        marginLeft: 5,
    },
    pager: {
        marginTop: 8,
    },
    // ===== 分组头（目标作为组头） =====
    groupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
        marginTop: 6,
        marginBottom: 4,
    },
    groupAccent: {
        width: 3,
        height: 18,
        borderRadius: 2,
        marginRight: 10,
    },
    groupTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1C1C1E',
        flex: 1,
    },
    groupCount: {
        fontSize: 12,
        fontWeight: '600',
        color: '#C7C7CC',
        marginRight: 6,
    },
    // ===== 子项卡片 =====
    subCard: {
        paddingVertical: 12,
    },
    subCardBorder: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    },
    subCardTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1C1C1E',
        lineHeight: 20,
    },
    subCardMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
    },
    subCardMetaText: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500',
    },
    // ===== 面包屑 =====
    breadcrumbRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 4,
    },
    breadcrumbDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        marginRight: 6,
    },
    breadcrumbText: {
        fontSize: 11,
        color: '#9CA3AF',
        fontWeight: '500',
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

    // 今日专注入口
    focusEntry: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(99, 102, 241, 0.09)',
        paddingLeft: 6,
        paddingRight: 12,
        paddingVertical: 5,
        borderRadius: 20,
        gap: 6,
    },
    focusEntryPlayDot: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#6366F1',
        alignItems: 'center',
        justifyContent: 'center',
    },
    focusEntryLabel: {
        fontSize: 12,
        fontWeight: '500',
        color: '#6366F1',
    },
    focusEntryDivider: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'rgba(99, 102, 241, 0.3)',
    },
    focusEntryTime: {
        fontSize: 13,
        fontWeight: '700',
        color: '#6366F1',
        fontVariant: ['tabular-nums'],
    },

    // 打卡
    checkHit: {
        width: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },

    // ===== 想法行（关联想法仍用） =====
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

    // ===== 最近沉思 — Pile 头部 =====
    pileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingBottom: 10,
        marginBottom: 6,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(245, 158, 11, 0.15)',
    },
    pileIconWrap: {
        width: 30,
        height: 30,
        borderRadius: 9,
        backgroundColor: '#F59E0B',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 3,
    },
    pileTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.2,
    },
    pileBadge: {
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },
    pileBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#D97706',
    },

    // ===== 最近沉思 — 迷你卡片 =====
    thoughtMiniCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(245, 158, 11, 0.04)',
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 10,
        marginTop: 6,
    },
    thoughtDotNew: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: 'rgba(245, 158, 11, 0.12)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    thoughtTitleNew: {
        fontSize: 14,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: -0.1,
    },
    thoughtSubNew: {
        fontSize: 12,
        color: '#6B7280',
        marginTop: 3,
        lineHeight: 16,
    },
    thoughtTimestamp: {
        fontSize: 10,
        color: '#C7C7CC',
        marginTop: 3,
        fontWeight: '400',
    },

    // ===== Independent Thought Cards =====
    tcCard: {
        flexDirection: 'row',
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        marginBottom: 10,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(245, 158, 11, 0.12)',
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    tcAccent: {
        width: 3.5,
        backgroundColor: '#F59E0B',
        borderTopLeftRadius: 16,
        borderBottomLeftRadius: 16,
    },
    tcBody: {
        flex: 1,
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 12,
    },
    tcBreadcrumb: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 6,
    },
    tcBreadcrumbDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: '#F59E0B',
        marginRight: 6,
    },
    tcBreadcrumbText: {
        fontSize: 11,
        color: '#D97706',
        fontWeight: '500',
        letterSpacing: 0.2,
    },
    tcTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
        marginBottom: 2,
    },
    tcContentRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 6,
        paddingLeft: 2,
    },
    tcContentText: {
        fontSize: 13,
        color: '#6B7280',
        lineHeight: 18,
        marginLeft: 7,
        flex: 1,
    },
    tcFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    tcTimeRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    tcTimeText: {
        fontSize: 11,
        color: '#C7C7CC',
        fontWeight: '400',
    },

    // ===== Pile Pill Tabs =====
    pilePill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 18,
        backgroundColor: 'rgba(0, 0, 0, 0.03)',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    pilePillActive: {
        backgroundColor: 'rgba(245, 158, 11, 0.10)',
        borderColor: 'rgba(245, 158, 11, 0.30)',
    },
    pilePillText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#8E8E93',
        maxWidth: 90,
    },
    pilePillTextActive: {
        color: '#D97706',
        fontWeight: '600',
    },
    pilePillCount: {
        fontSize: 11,
        fontWeight: '600',
        color: '#C7C7CC',
        marginLeft: 5,
    },

    // ===== Empty Pile State =====
    emptyPilePrompt: {
        alignItems: 'center',
        paddingVertical: 20,
        gap: 6,
    },
    emptyPileText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#D97706',
    },
    emptyPileSub: {
        fontSize: 12,
        color: '#9CA3AF',
    },

    // ===== Picker Modal =====
    pickerOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        justifyContent: 'flex-end',
    },
    pickerSheet: {
        backgroundColor: '#FFF',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 30,
    },
    pickerHandle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#D1D5DB',
        alignSelf: 'center',
        marginBottom: 16,
    },
    pickerTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 4,
    },
    pickerSub: {
        fontSize: 13,
        color: '#9CA3AF',
        marginBottom: 16,
    },
    pickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0, 0, 0, 0.06)',
    },
    pickerCheck: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: '#D1D5DB',
        alignItems: 'center',
        justifyContent: 'center',
    },
    pickerCheckActive: {
        backgroundColor: '#F59E0B',
        borderColor: '#F59E0B',
    },
    pickerRowTitle: {
        fontSize: 15,
        fontWeight: '500',
        color: '#1C1C1E',
    },
    pickerRowCount: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 2,
    },
    pickerDone: {
        backgroundColor: '#F59E0B',
        borderRadius: 12,
        paddingVertical: 13,
        alignItems: 'center',
        marginTop: 16,
    },
    pickerDoneText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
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
