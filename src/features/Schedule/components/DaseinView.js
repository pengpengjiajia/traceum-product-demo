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
    View, Text, TouchableOpacity, ScrollView,
    Modal, Platform, Dimensions, PanResponder, Animated, Easing,
} from 'react-native';
import styles from './DaseinView.styles';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard from '@shared/components/ui/GlassCard';
import ProgressRing from '@shared/components/ui/ProgressRing';
import { getRelativeTime } from '@shared/utils/dateHelpers';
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

// GlassCard → @shared/components/ui/GlassCard
// ProgressRing → @shared/components/ui/ProgressRing
// getRelativeTime → @shared/utils/dateHelpers

// WeekStrip component extracted to ./WeekStrip.js


// =============================================
// 主组件
// =============================================
const DaseinView = ({
    plans,
    habitLogs,
    unifiedActions,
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

    // 计算选中日期的行动列表（从 plans 直接过滤，不依赖 unifiedActions）
    const selectedActions = useMemo(() => {
        const selDate = new Date(selectedDate + 'T00:00:00');
        const selJsDay = selDate.getDay();

        // 1. 从 plans 中筛选出该日期应显示的 habit
        const habits = plans.filter(p => {
            if (p.type !== 'habit') return false;
            if (p.status === 'done' || p.status === 'farewell') return false;

            const freqType = p.frequency_type || 'daily';
            if (freqType === 'one_time') {
                if (!p.start_date) return false;
                return p.start_date.split('T')[0] === selectedDate;
            }
            if (freqType === 'daily') return true;
            if (freqType === 'weekly') {
                if (!p.frequency_value) return true;
                return p.frequency_value.split(',').includes(String(selJsDay));
            }
            if (freqType === 'interval') {
                if (!p.frequency_value) return true;
                const interval = parseInt(p.frequency_value);
                if (isNaN(interval) || interval <= 0) return true;
                const startD = p.start_date ? new Date(p.start_date) : new Date(p.created_at);
                startD.setHours(0, 0, 0, 0);
                const diffTime = selDate.getTime() - startD.getTime();
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays < 0) return false;
                return diffDays % interval === 0;
            }
            return true;
        });

        // 2. 添加显示所需的附加字段
        const mapped = habits.map(h => {
            const streak = calculateStreak(h.id, habitLogs);
            const soul = getSoulAttribute(h.color_type);

            // 追溯上下文
            let contextText = null;
            const parent = h.parent_id ? plans.find(p => p.id === h.parent_id) : null;
            if (parent) {
                if (parent.type === 'goal') {
                    contextText = `🎯${parent.title}`;
                } else if (parent.type === 'project') {
                    const gp = parent.parent_id ? plans.find(p => p.id === parent.parent_id) : null;
                    contextText = gp?.type === 'goal' ? `🎯${gp.title}` : `📂${parent.title}`;
                }
            }

            return {
                ...h,
                _class: 'habit',
                _soul: soul,
                _isChecked: isCheckedOnDate(h.id, selectedDate),
                _streak: streak,
                _contextText: contextText,
            };
        });

        // 3. 按时间排序
        mapped.sort((a, b) => {
            if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time);
            if (a.start_time && !b.start_time) return -1;
            if (!a.start_time && b.start_time) return 1;
            return 0;
        });

        return mapped;
    }, [plans, habitLogs, selectedDate, isCheckedOnDate]);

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
            <View key={action.id} style={styles.actionRow}>
                {/* 左侧可点击区域：跳转详情 */}
                <TouchableOpacity
                    onPress={() => onOpenPlanDetail(action, 'habit')}
                    activeOpacity={0.55}
                    style={{ flexDirection: 'row', flex: 1, alignItems: 'center', marginRight: 4 }}
                >
                    {/* 时间 + 时长 */}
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
                </TouchableOpacity>

                {/* 打卡按钮：独立区域，用大 padding 代替 hitSlop 避免重叠 */}
                <TouchableOpacity
                    onPress={() => {
                        onCheckIn(action.id, selectedDate);
                    }}
                    activeOpacity={0.3}
                    style={{
                        paddingVertical: 4,
                        paddingHorizontal: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    {checked ? (
                        <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                    ) : (
                        <View style={styles.emptyCircle} />
                    )}
                </TouchableOpacity>
            </View>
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
                showsVerticalScrollIndicator={false}
                scrollEnabled={scrollEnabled}
            >
                {/* ====== 日期头 + 番茄钟入口 ====== */}
                <View style={styles.dateBlock}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <TouchableOpacity style={styles.dateLeft} activeOpacity={0.6} onPress={() => onSwitchToAction?.()}>
                            <Text style={styles.dateDay}>{dateHeader.day}</Text>
                            <View style={styles.dateMeta}>
                                <Text style={styles.dateWeekday}>{dateHeader.weekday}</Text>
                                <Text style={styles.dateMonth}>{dateHeader.month}</Text>
                            </View>
                            <Ionicons name="calendar-outline" size={16} color="#9CA3AF" style={{ marginLeft: 6, marginTop: 2 }} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={onAdd} activeOpacity={0.6} hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }} style={{ marginLeft: 10 }}>
                            <Ionicons name="add-circle-outline" size={22} color="#9CA3AF" />
                        </TouchableOpacity>
                    </View>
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
                <View>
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
                </View>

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

export default DaseinView;
