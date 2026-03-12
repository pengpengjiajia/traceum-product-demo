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

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
    View, Text, TouchableOpacity, ScrollView,
    Modal, Dimensions, Animated, StyleSheet, Easing
} from 'react-native';
import styles from './DaseinView.styles';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import GlassCard from '@shared/components/ui/GlassCard';
import ProgressRing from '@shared/components/ui/ProgressRing';

import { saveDiaryToThoughtsPile, saveFocusSession } from '@shared/database';
import EnergyArc from '@shared/components/charts/EnergyArc';
import { getSoulAttribute } from '@shared/theme/constants';
import { calculateStreak } from '../utils/actionHelpers';
import ProjectGanttChart from './ProjectGanttChart';
import OrbitalTimeline from '@shared/components/ui/OrbitalTimeline';
import GraphOverlay from './GraphOverlay';
import SettingsOverlay from './SettingsOverlay';

import LinkedThoughtsSection from './LinkedThoughtsSection';

import useDaseinData from '../hooks/useDaseinData';
import Bounceable from '@shared/components/ui/Bounceable';
import { useFocusEffect } from '@react-navigation/native';
import { useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
import VitalityRings from '@shared/components/ui/VitalityRings';

// =============================================
// 性能优化：行动/目标/独立项 提升为 React.memo 组件
// 避免 DaseinView 任意 state 变化时全部子项重渲染
// =============================================

const ActionRow = React.memo(({ action, onPress, onCheckIn, calcDuration }) => {
    const checked = action._isChecked;
    const color = action._soul?.color || '#007AFF';
    const hasTime = action.start_time;
    const duration = calcDuration(action.start_time, action.end_time);
    const tagLabel = action._contextText || '';

    return (
        <View style={styles.actionRow}>
            <Bounceable
                onPress={() => onPress(action, 'habit')}
                scaleTo={0.97}
                style={styles.actionRowBounceable}
                contentStyle={{ flexDirection: 'row', alignItems: 'center' }}
            >
                <View style={styles.timeCol}>
                    {hasTime ? (
                        <>
                            <Text style={styles.timeText}>{action.start_time}</Text>
                            {duration && (
                                <Text style={styles.durationText}>{duration}</Text>
                            )}
                        </>
                    ) : (
                        <Text style={styles.timeDot}>·</Text>
                    )}
                </View>
                <View style={[styles.bar, { backgroundColor: color }]} />
                <View style={styles.actionBody}>
                    <Text
                        style={[styles.actionTitle, checked && styles.actionTitleDone]}
                        numberOfLines={1}
                    >
                        {action.title}
                    </Text>
                    {tagLabel ? (
                        <View style={[styles.tag, { borderColor: color + '60' }]}>
                            <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>
                                {tagLabel}
                            </Text>
                        </View>
                    ) : null}
                </View>
            </Bounceable>
            <Bounceable
                onPress={() => onCheckIn(action.id)}
                scaleTo={0.88}
                style={styles.checkBtnArea}
            >
                {checked ? (
                    <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                ) : (
                    <View style={styles.emptyCircle} />
                )}
            </Bounceable>
        </View>
    );
});

const GoalCard = React.memo(({ goal, stats, color, onPress }) => {
    const progress = stats.totalActions > 0 ? stats.checkedActions / stats.totalActions : 0;
    const allDone = stats.totalActions > 0 && stats.checkedActions === stats.totalActions;
    const pct = stats.totalActions > 0 ? Math.round(progress * 100) : null;

    return (
        <Bounceable
            onPress={() => onPress(goal, 'goal')}
            scaleTo={0.98}
            contentStyle={styles.goalCard}
        >
            <View style={[styles.goalAccent, { backgroundColor: color }]} />
            <View style={styles.goalRow}>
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
        </Bounceable>
    );
});

const StandaloneRow = React.memo(({ habit, checked, streak, onPress }) => {
    const soul = getSoulAttribute(habit.color_type);
    const color = soul?.color || '#007AFF';

    return (
        <Bounceable
            onPress={() => onPress(habit, 'habit')}
            scaleTo={0.97}
            contentStyle={styles.standaloneRow}
        >
            <View style={[styles.saIconWrap, { backgroundColor: color + '14' }]}>
                {checked ? (
                    <Ionicons name="checkmark-circle" size={16} color="#34C759" />
                ) : (
                    <Ionicons name="radio-button-off" size={16} color={color} />
                )}
            </View>
            <View style={styles.saBodyWrap}>
                <Text style={[styles.standaloneTitle, checked && styles.titleDone]} numberOfLines={1}>
                    {habit.title}
                </Text>
                {(streak > 0 || habit.start_time) && (
                    <View style={styles.saMetaRow}>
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
        </Bounceable>
    );
});


// =============================================
// 子组件：金色小太阳（每次进入页面转一圈）
// =============================================
const AnimatedSun = () => {
    const spinValue = useRef(new Animated.Value(0)).current;

    useFocusEffect(
        useCallback(() => {
            spinValue.setValue(0);
            Animated.timing(spinValue, {
                toValue: 1,
                duration: 1500,
                useNativeDriver: true,
                easing: Easing.out(Easing.cubic),
            }).start();
        }, [spinValue])
    );

    const spin = spinValue.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
    });

    return (
        <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Ionicons name="sunny-outline" size={24} color="#F5A623" />
        </Animated.View>
    );
};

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
    onCreateAction,
    onEventTimeUpdate,
    navigation,
    COLORS,
    onSearch,
    onAdd,
    graphData,
}) => {
    // --- 日记卡片展开动画 ---
    const diaryCardRef = useRef(null);

    // =============================================
    // 数据（来自 useDaseinData Hook）
    // =============================================
    const today = useMemo(() => new Date(), []);
    const todayStr = useMemo(() => today.toISOString().split('T')[0], [today]);

    const [selectedDate, setSelectedDate] = useState(todayStr);
    const [weekOffset, setWeekOffset] = useState(0);
    const isSelectedToday = selectedDate === todayStr;

    const isCheckedOnDate = useCallback((id, dateStr) => habitLogs[id]?.has(dateStr) || false, [habitLogs]);
    const isCheckedToday = useCallback((id) => isCheckedOnDate(id, todayStr), [isCheckedOnDate, todayStr]);

    const {
        linkedThoughts, pinnedPiles, selectedPileIdx, setSelectedPileIdx,
        stagesMap, showPilePicker, setShowPilePicker,
        allPiles, focusMinutes, focusCount, todayFocusSessions,
        todayDiary, standaloneProjects, standaloneHabits,
        goals, goalColorMap, allTabsMemo, selectedActions,
        allCheckInLogs, focusDisplay, focusDailyData, focusEmaDailyData,
        getGoalStats, getActiveActions,
        handleFullRefresh, loadFocusStats, loadFocusHistory,
        loadAllPilesForPicker, handleTogglePilePin,
        loadLinkedThoughts, loadPinnedPiles, loadSelectedDiary,
    } = useDaseinData({ plans, habitLogs, selectedDate, todayStr, isCheckedToday, onRefresh });

    // ---- UI 状态 ----
    const [showFocusTimer, setShowFocusTimer] = useState(false);
    const [selectedGroupTab, setSelectedGroupTab] = useState(0);
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');
    const [scrollEnabled, setScrollEnabled] = useState(true);

    // ---- 图谱/设置 overlay（双值架构：跟手 JS + 释放 Native）----
    const [graphOpen, setGraphOpen] = useState(false);
    const graphTrackAnim = useRef(new Animated.Value(0)).current;   // JS 跟手
    const graphSpringAnim = useRef(new Animated.Value(0)).current;  // Native 弹簧
    const graphPeekAnim = useRef(Animated.add(graphTrackAnim, graphSpringAnim)).current;
    const graphTrackValue = useRef(0); // 缓存当前跟手值
    const graphHinted = useRef(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const settingsTrackAnim = useRef(new Animated.Value(0)).current;
    const settingsSpringAnim = useRef(new Animated.Value(0)).current;
    const settingsPeekAnim = useRef(Animated.add(settingsTrackAnim, settingsSpringAnim)).current;
    const settingsTrackValue = useRef(0);
    const settingsHinted = useRef(false);
    const settingsAnimating = useRef(false);
    const contentSizeRef = useRef(0);
    const lastDirection = useRef('none');
    const layoutHeightRef = useRef(0);

    // 日期格式化
    const dateHeader = useMemo(() => {
        const d = new Date(selectedDate + 'T00:00:00');
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        const m = d.getMonth() + 1;
        const day = d.getDate();
        const w = weekdays[d.getDay()];
        return { day, weekday: `星期${w}`, month: `${m}月` };
    }, [selectedDate]);

    // ---- 动态问候语与仪表盘数据预计算 ----
    const { 
        checkedCount, 
        thoughtCount, 
        greeting, 
        statusText,
        actionProgress,
        focusProgress,
        thoughtProgress
    } = useMemo(() => {
        const cCount = selectedActions.filter(a => isCheckedToday(a.id)).length;
        const totalActions = selectedActions.length;
        const tCount = linkedThoughts.reduce((sum, g) => sum + g.thoughts.length, 0);
        
        let greet = '';
        const hour = new Date().getHours();
        if (hour < 5 || hour >= 23) greet = '夜深了，早点休息';
        else if (hour < 9) greet = '早上好，新的一天';
        else if (hour < 12) greet = '上午好';
        else if (hour < 14) greet = '中午好';
        else if (hour < 18) greet = '下午好';
        else greet = '晚上好';

        let status = '';
        if (totalActions === 0) {
            status = '今天还没有安排行动';
        } else if (cCount === totalActions) {
            status = '今天的行动已全部完成';
        } else if (cCount === 0) {
            status = `还有 ${totalActions} 项行动等待开始`;
        } else {
            status = `已经完成了 ${cCount} 项行动，继续保持`;
        }

        // 环形进度防溢出处理
        const aProg = totalActions > 0 ? cCount / totalActions : 0;
        const fProg = focusMinutes / 120; // 假设 120 分钟满圈
        const tProg = tCount / 5; // 假设 5 个想法满圈

        return { 
            checkedCount: cCount, 
            thoughtCount: tCount,
            greeting: greet,
            statusText: status,
            actionProgress: aProg,
            focusProgress: fProg,
            thoughtProgress: tProg
        };
    }, [selectedActions, isCheckedToday, linkedThoughts, focusMinutes]);

    // ---- 潮汐流预计算（避免 JSX 内 .filter）----
    const { timedActions, untimedActions } = useMemo(() => ({
        timedActions: selectedActions.filter(a => a.start_time),
        untimedActions: selectedActions.filter(a => !a.start_time),
    }), [selectedActions]);

    // (heatmapData removed — using EnergyArc which calculates its own dates based on allCheckInLogs)

    // ---- Tab Bar 可见性控制 ----
    const tabBarVis = useTabBarVisibility();

    // ---- 稳定的 overlay / timer 回调 ----
    const handleCloseGraph = useCallback(() => {
        setGraphOpen(false);
        tabBarVis?.show();
        graphTrackAnim.setValue(0);  // 清空跟手值
        graphTrackValue.current = 0;
        Animated.spring(graphSpringAnim, {
            toValue: 0, useNativeDriver: true, speed: 12, bounciness: 0,
        }).start(() => { lastDirection.current = 'none'; });
    }, [graphSpringAnim, graphTrackAnim, tabBarVis]);

    const handleGraphNodePress = useCallback((node) => {
        setGraphOpen(false);
        tabBarVis?.show();
        graphTrackAnim.setValue(0);
        graphTrackValue.current = 0;
        Animated.spring(graphSpringAnim, {
            toValue: 0, useNativeDriver: true, speed: 12, bounciness: 0,
        }).start(() => { lastDirection.current = 'none'; });
        if (node.type === 'habit' || node.type === 'goal' || node.type === 'project') {
            const plan = plans.find(p => String(p.id) === String(node.id));
            if (plan) onOpenPlanDetail?.(plan, plan.type);
        }
    }, [graphSpringAnim, graphTrackAnim, plans, onOpenPlanDetail, tabBarVis]);


    const handleCloseSettings = useCallback(() => {
        setSettingsOpen(false);
        tabBarVis?.show();
        settingsTrackAnim.setValue(0);
        settingsTrackValue.current = 0;
        Animated.spring(settingsSpringAnim, {
            toValue: 0, useNativeDriver: true, speed: 12, bounciness: 0,
        }).start(() => { lastDirection.current = 'none'; });
    }, [settingsSpringAnim, settingsTrackAnim, tabBarVis]);

    const handleCloseFocusTimer = useCallback(() => {
        setShowFocusTimer(false);
    }, []);

    const handleFocusComplete = useCallback(() => {
        loadFocusStats();
        onRefresh?.();
    }, [loadFocusStats, onRefresh]);
    // ---- 辅助：计算时长文字 ----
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
    // 渲染：行动条目（useCallback 缓存）
    // =============================================
    const handleStartFocus = useCallback(() => {
        setShowFocusTimer(true);
    }, []);

    // ── 打卡完成度选择器状态 ──
    const [durationPickerVisible, setDurationPickerVisible] = useState(false);
    const [pendingCheckIn, setPendingCheckIn] = useState(null); // { planId, plannedMinutes, dateStr }
    const [selectedMinutes, setSelectedMinutes] = useState(0);
    const durationSliderWidth = useRef(0);
    const durationSliderLeft = useRef(0);
    const sliderTrackRef = useRef(null);
    const lastSliderValue = useRef(0); // 用于 Haptics 去重

    const handleCheckIn = useCallback(async (actionId) => {
        const result = await onCheckIn(actionId, selectedDate);
        if (result?.checked && result.plannedMinutes > 0) {
            // 有计划时长 → 弹出完成度选择器
            setPendingCheckIn(result);
            setSelectedMinutes(result.plannedMinutes);
            setDurationPickerVisible(true);
        } else {
            // 无计划时长或取消打卡 → 直接刷新
            loadFocusStats();
        }
    }, [onCheckIn, selectedDate, loadFocusStats]);

    const handleDurationConfirm = useCallback(async () => {
        if (pendingCheckIn && selectedMinutes > 0) {
            await saveFocusSession(
                pendingCheckIn.planId,
                selectedMinutes * 60, // 转换为秒
                null,
                'checkin',
                null,
                pendingCheckIn.dateStr,
            );
        }
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
        loadFocusHistory();
    }, [pendingCheckIn, selectedMinutes, loadFocusStats, loadFocusHistory]);

    const handleDurationSkip = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
    }, [loadFocusStats]);

    const renderAction = useCallback((action) => (
        <ActionRow
            key={action.id}
            action={action}
            onPress={onOpenPlanDetail}
            onCheckIn={handleCheckIn}
            calcDuration={calcDuration}
        />
    ), [onOpenPlanDetail, handleCheckIn, calcDuration]);

    // =============================================
    // 渲染：想法行
    // =============================================
    // (renderThought removed — replaced by inline rendering in 涌现 section)

    // =============================================
    // 渲染：目标卡片（来自 HierarchyView，带进度环 + 详情）
    // =============================================
    const renderGoal = useCallback((goal) => (
        <GoalCard
            key={goal.id}
            goal={goal}
            stats={getGoalStats(goal.id)}
            color={goalColorMap[goal.id] || '#007AFF'}
            onPress={onOpenPlanDetail}
        />
    ), [getGoalStats, goalColorMap, onOpenPlanDetail]);

    // =============================================
    // 渲染：独立行动行（来自 HierarchyView）
    // =============================================
    const renderStandaloneAction = useCallback((habit) => (
        <StandaloneRow
            key={habit.id}
            habit={habit}
            checked={isCheckedToday(habit.id)}
            streak={calculateStreak(habit.id, habitLogs)}
            onPress={onOpenPlanDetail}
        />
    ), [isCheckedToday, habitLogs, onOpenPlanDetail]);

    // =============================================
    // 主渲染
    // =============================================
    // ⚠️ 以下跟手下拉图谱交互已调试完毕，勿修改参数（见 _agents/workflows/gesture-principles.md）
    // --- 跟手下拉呼出关系图谱 ---
    const GRAPH_THRESHOLD = 120; // ⚠️ 勿改：阈值 120px
    const graphAnimating = useRef(false); // 动画进行中时阻止 scroll 重置
    const SETTINGS_THRESHOLD = 120; // 底部上滑阈值
    const handleScroll = useCallback((e) => {
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const offsetY = contentOffset.y;
        contentSizeRef.current = contentSize.height;
        layoutHeightRef.current = layoutMeasurement.height;

        if (graphOpen || graphAnimating.current || settingsOpen || settingsAnimating.current) return;

        // --- 下拉 → 图谱 ---
        if (offsetY < 0) {
            const v = Math.abs(offsetY);
            graphTrackAnim.setValue(v);
            graphTrackValue.current = v;
            if (v > GRAPH_THRESHOLD && !graphHinted.current) {
                graphHinted.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            }
            if (v <= GRAPH_THRESHOLD) graphHinted.current = false;
            // 仅在方向切换时归零设置值（避免每帧调用）
            if (lastDirection.current !== 'graph') {
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsHinted.current = false;
                lastDirection.current = 'graph';
            }
        }
        // --- 上滑越过底部 → 设置 ---
        else {
            // 仅在方向切换时归零图谱值
            if (lastDirection.current !== 'settings' && lastDirection.current !== 'none') {
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphHinted.current = false;
            }
            const bottomOverScroll = offsetY + layoutMeasurement.height - contentSize.height;
            if (bottomOverScroll > 0) {
                lastDirection.current = 'settings';
                settingsTrackAnim.setValue(bottomOverScroll);
                settingsTrackValue.current = bottomOverScroll;
                if (bottomOverScroll > SETTINGS_THRESHOLD && !settingsHinted.current) {
                    settingsHinted.current = true;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                }
                if (bottomOverScroll <= SETTINGS_THRESHOLD) settingsHinted.current = false;
            } else {
                if (lastDirection.current === 'settings') {
                    settingsTrackAnim.setValue(0);
                    settingsTrackValue.current = 0;
                    settingsHinted.current = false;
                }
                lastDirection.current = 'none';
            }
        }
    }, [graphOpen, settingsOpen]);

    // 松手决策
    const handleScrollEndDrag = useCallback((e) => {
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const offsetY = contentOffset.y;

        // --- 下拉 → 图谱决策 ---
        if (!graphOpen) {
            if (offsetY < -GRAPH_THRESHOLD) {
                graphAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setGraphOpen(true);
                tabBarVis?.hide();
                // 双值切换：清空 track，把当前位置交给 spring，原生驱动弹到全屏
                const currentVal = graphTrackValue.current;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(currentVal);
                Animated.spring(graphSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: true,
                    speed: 10,
                    bounciness: 4,
                }).start(() => { graphAnimating.current = false; });
            } else if (offsetY < 0) {
                graphAnimating.current = true;
                const bounceVal = graphTrackValue.current;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(bounceVal);
                Animated.spring(graphSpringAnim, {
                    toValue: 0,
                    useNativeDriver: true,
                    speed: 20,
                    bounciness: 0,
                }).start(() => { graphAnimating.current = false; lastDirection.current = 'none'; });
            }
            graphHinted.current = false;
        }

        // --- 上滑越底 → 设置决策 ---
        if (!settingsOpen) {
            const bottomOverScroll = offsetY + layoutMeasurement.height - contentSize.height;
            if (bottomOverScroll > SETTINGS_THRESHOLD) {
                settingsAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setSettingsOpen(true);
                tabBarVis?.hide();
                const currentVal = settingsTrackValue.current;
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsSpringAnim.setValue(currentVal);
                Animated.spring(settingsSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: true,
                    speed: 10,
                    bounciness: 4,
                }).start(() => { settingsAnimating.current = false; });
            } else if (bottomOverScroll > 0) {
                settingsAnimating.current = true;
                const bounceVal = settingsTrackValue.current;
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsSpringAnim.setValue(bounceVal);
                Animated.spring(settingsSpringAnim, {
                    toValue: 0,
                    useNativeDriver: true,
                    speed: 20,
                    bounciness: 0,
                }).start(() => { settingsAnimating.current = false; lastDirection.current = 'none'; });
            }
            settingsHinted.current = false;
        }
    }, [graphOpen, settingsOpen]);

    return (
        <View style={[styles.root, { backgroundColor: 'transparent' }]}>

            <ScrollView
                style={styles.flex1}
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                scrollEnabled={scrollEnabled}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
                removeClippedSubviews={true}
            >

                {/* ====== 极简悬浮顶栏 (尽显星系空间) ====== */}
                <View style={styles.cosmicHeader}>
                    <Text style={styles.cosmicHeaderTitle}>此在</Text>
                    <GlassAddButton onPress={onAdd} size={32} />
                </View>

                {/* ====== 时间游丝 (取代旧的 WeekStrip) ====== */}
                <OrbitalTimeline 
                    selectedDate={selectedDate} 
                    onSelectDate={setSelectedDate} 
                />

                {/* ====== 无界核心爆发区 (Cosmic Emergence Hub) ====== */}
                <View style={styles.cosmicHubWrap}>
                    {/* 顶部：生命体征环 (Hero Centric) + 动态问候 */}
                    <View style={styles.heroVitalityWrap}>
                        <VitalityRings 
                            size={110} 
                            actionProgress={actionProgress} 
                            focusProgress={focusProgress} 
                            thoughtProgress={thoughtProgress} 
                        />
                        <View style={styles.heroTextWrap}>
                            <Text style={styles.heroGreeting}>{isSelectedToday ? greeting : `${dateHeader.weekday}的状态`}</Text>
                            <Text style={styles.heroStatus}>{statusText}</Text>
                        </View>
                        
                        <View style={styles.heroLegendRow}>
                            <View style={[styles.heroPill, {backgroundColor: '#34C75915'}]}>
                                <View style={[styles.pillDot, {backgroundColor: '#34C759'}]} />
                                <Text style={[styles.pillText, {color: '#248A3D'}]}>行动 {checkedCount}/{selectedActions.length}</Text>
                            </View>
                            <View style={[styles.heroPill, {backgroundColor: '#007AFF15'}]}>
                                <View style={[styles.pillDot, {backgroundColor: '#007AFF'}]} />
                                <Text style={[styles.pillText, {color: '#0056B3'}]}>专注 {focusDisplay}</Text>
                            </View>
                            <View style={[styles.heroPill, {backgroundColor: '#F59E0B15'}]}>
                                <View style={[styles.pillDot, {backgroundColor: '#F59E0B'}]} />
                                <Text style={[styles.pillText, {color: '#B47309'}]}>想法 {thoughtCount}</Text>
                            </View>
                        </View>
                    </View>

                    {/* 发丝分隔线 */}
                    <View style={styles.dashboardDivider} />

                    {/* 底部：能量弧线 + 日记 并排 */}
                    <View style={styles.dashboardDualRow}>
                        <Bounceable
                            onPress={() => navigation?.navigate('EnergyArcDetail', { focusDailyData, focusEmaDailyData })}
                            scaleTo={0.97}
                            style={styles.dashboardHalf}
                        >
                            <View style={styles.cardHeaderRow}>
                                <Ionicons name="pulse" size={13} color="#007AFF" style={styles.cardIconMr4} />
                                <Text style={styles.cardHeaderLabel}>能量弧线</Text>
                            </View>
                            {(() => {
                                const hasData = focusDailyData && focusDailyData.some(d => (d.minutes || 0) > 0);
                                if (!hasData) {
                                    return (
                                        <View style={styles.energyEmptyWrap}>
                                            <Ionicons name="pulse-outline" size={20} color="#D1D1D6" />
                                            <Text style={styles.energyEmptyText}>
                                                完成打卡后弧线生长
                                            </Text>
                                        </View>
                                    );
                                }
                                return (
                                    <EnergyArc
                                        focusDailyData={focusDailyData}
                                        focusEmaDailyData={focusEmaDailyData}
                                        color="#007AFF"
                                        days={14}
                                        height={60}
                                        mini={true}
                                        onDayPress={(dateStr) => setSelectedDate(dateStr)}
                                    />
                                );
                            })()}
                        </Bounceable>

                        <View style={styles.dashboardVertDivider} />

                        <Bounceable
                            ref={diaryCardRef}
                            onPress={() => {
                                const bioItem = todayDiary ? {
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
                                };
                                navigation?.navigate('BioDetail', {
                                    bioItem,
                                    onSave: async (savedItem) => {
                                        await saveDiaryToThoughtsPile(savedItem);
                                        loadSelectedDiary();
                                        onRefresh?.();
                                    },
                                });
                            }}
                            scaleTo={0.97}
                            style={styles.dashboardHalf}
                        >
                            <View style={styles.cardHeaderRow}>
                                <Ionicons name="book" size={13} color="#34C759" style={styles.cardIconMr4} />
                                <Text style={styles.cardHeaderLabel}>{isSelectedToday ? '今日随笔' : '随笔回顾'}</Text>
                            </View>
                            <Text style={{ fontSize: 12, color: todayDiary?.content ? '#666666' : '#8E8E93', lineHeight: 16, fontStyle: todayDiary?.content ? 'normal' : 'italic' }} numberOfLines={3}>
                                {todayDiary?.content
                                    ? todayDiary.content.replace(/<[^>]*>/g, '').substring(0, 60)
                                    : '记录今天的想法与感受…'}
                            </Text>
                        </Bounceable>
                    </View>

                    {/* 发丝分隔线 向下引力 */}
                    <View style={styles.cosmicGravityLine} />
                </View>

                {/* ====== 行动列表（直接开始，无大标题）====== */}
                <View>
                    <View style={{ marginBottom: 6 }}>
                        {selectedActions.length > 0 ? (() => {
                            const timed = timedActions;
                            const untimed = untimedActions;
                            const now = new Date();
                            const nowStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                            const isToday = selectedDate === todayStr;
                            let nowInsertIdx = -1;
                            if (isToday && timed.length > 0) {
                                nowInsertIdx = timed.findIndex(a => a.start_time > nowStr);
                                if (nowInsertIdx === -1) nowInsertIdx = timed.length;
                            }
                            const timedElements = [];
                            timed.forEach((a, i) => {
                                if (isToday && nowInsertIdx === i) {
                                    timedElements.push(
                                        <View key="__now__" style={tidalStyles.nowRow}>
                                            <View style={tidalStyles.nowDotOuter}><View style={tidalStyles.nowDotInner} /></View>
                                            <View style={tidalStyles.nowLine} />
                                            <Text style={tidalStyles.nowLabel}>{nowStr} 现在</Text>
                                        </View>
                                    );
                                }
                                const isPast = isToday && a.start_time < nowStr;
                                timedElements.push(
                                    <View key={a.id} style={[styles.actionRow, { opacity: isPast ? 0.45 : 1 }]}>
                                        <View style={tidalStyles.timelineCol}>
                                            {i > 0 || (isToday && nowInsertIdx === 0) ? (
                                                <View style={tidalStyles.timelineLineTop} />
                                            ) : <View style={{ flex: 1 }} />}
                                            <View style={[tidalStyles.timelineDot, a._isChecked && { backgroundColor: '#34C759' }]} />
                                            {(i < timed.length - 1 || (isToday && nowInsertIdx === timed.length)) ? (
                                                <View style={tidalStyles.timelineLineBottom} />
                                            ) : <View style={{ flex: 1 }} />}
                                        </View>
                                        <View style={styles.timeCol}>
                                            <Text style={styles.timeText}>{a.start_time}</Text>
                                            {calcDuration(a.start_time, a.end_time) && (
                                                <Text style={styles.durationText}>{calcDuration(a.start_time, a.end_time)}</Text>
                                            )}
                                        </View>
                                        <View style={[styles.bar, { backgroundColor: a._soul?.color || '#007AFF' }]} />
                                        <Bounceable onPress={() => onOpenPlanDetail(a, 'habit')} scaleTo={0.97} style={{ flex: 1 }} contentStyle={{ justifyContent: 'center' }}>
                                            <Text style={[styles.actionTitle, a._isChecked && styles.actionTitleDone]} numberOfLines={1}>{a.title}</Text>
                                            {a._contextText ? (
                                                <View style={[styles.tag, { borderColor: (a._soul?.color || '#007AFF') + '60' }]}>
                                                    <Text style={[styles.tagLabel, { color: a._soul?.color || '#007AFF' }]} numberOfLines={1}>{a._contextText}</Text>
                                                </View>
                                            ) : null}
                                        </Bounceable>
                                        <Bounceable onPress={() => handleCheckIn(a.id)} scaleTo={0.88} style={{ paddingVertical: 4, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' }}>
                                            {a._isChecked ? (
                                                <Ionicons name="checkmark-circle" size={24} color="#34C759" />
                                            ) : (
                                                <View style={styles.emptyCircle} />
                                            )}
                                        </Bounceable>
                                    </View>
                                );
                            });
                            if (isToday && nowInsertIdx === timed.length && timed.length > 0) {
                                timedElements.push(
                                    <View key="__now__" style={tidalStyles.nowRow}>
                                        <View style={tidalStyles.nowDotOuter}><View style={tidalStyles.nowDotInner} /></View>
                                        <View style={tidalStyles.nowLine} />
                                        <Text style={tidalStyles.nowLabel}>{nowStr} 现在</Text>
                                    </View>
                                );
                            }
                            return (
                                <>
                                    {timedElements}
                                    {untimed.length > 0 && (
                                        <View style={tidalStyles.untimedSection}>
                                            {timed.length > 0 && (
                                                <View style={tidalStyles.untimedDivider}>
                                                    <View style={tidalStyles.untimedDividerLine} />
                                                    <Text style={tidalStyles.untimedDividerText}>随时</Text>
                                                    <View style={tidalStyles.untimedDividerLine} />
                                                </View>
                                            )}
                                            {untimed.map(a => renderAction(a))}
                                        </View>
                                    )}
                                </>
                            );
                        })() : (
                            <View style={styles.emptyStateInline}>
                                <Text style={styles.emptyStateText}>今日无事，好好休息</Text>
                                <Bounceable onPress={onAdd} scaleTo={0.95}>
                                    <Text style={styles.emptyStateBtn}>+ 安排行动</Text>
                                </Bounceable>
                            </View>
                        )}
                    </View>
                </View>

                {/* ====== 甘特图（来自全局视图） ====== */}
                <GlassCard style={styles.glassCardNoPadH}>
                    <ProjectGanttChart
                        plans={plans}
                        onProjectPress={onOpenPlanDetail}
                        goalColorMap={goalColorMap}
                    />
                </GlassCard>

                <LinkedThoughtsSection
                    linkedThoughts={linkedThoughts}
                    pinnedPiles={pinnedPiles}
                    selectedPileIdx={selectedPileIdx}
                    setSelectedPileIdx={setSelectedPileIdx}
                    showPilePicker={showPilePicker}
                    setShowPilePicker={setShowPilePicker}
                    allPiles={allPiles}
                    navigation={navigation}
                    onLoadLinkedThoughts={loadLinkedThoughts}
                    onLoadPinnedPiles={loadPinnedPiles}
                    onLoadAllPilesForPicker={loadAllPilesForPicker}
                    onTogglePilePin={handleTogglePilePin}
                />

                {/* ══════ 规划全景 · 战略级入口 ══════ */}
                {allTabsMemo && allTabsMemo.length > 0 && (
                    <View style={panoramaEntryStyles.container}>
                        {/* 分界线已移除 */}

                        {/* ── 大标题 ── */}
                        <View style={panoramaEntryStyles.heroHeader}>
                            <View>
                                <Text style={panoramaEntryStyles.heroTitle}>我的规划</Text>
                                <Text style={panoramaEntryStyles.heroSubtitle}>
                                    {allTabsMemo.length} 个长期目标
                                </Text>
                            </View>
                            <Bounceable
                                onPress={() => navigation.navigate('PlanPanorama')}
                                scaleTo={0.95}
                            >
                                <View style={panoramaEntryStyles.viewAllBtn}>
                                    <Text style={panoramaEntryStyles.viewAllText}>全景</Text>
                                    <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
                                </View>
                            </Bounceable>
                        </View>

                        {/* ── 目标卡片列表 ── */}
                        {allTabsMemo.map((tab, idx) => {
                            const goal = tab.goalData;
                            const color = tab.color || '#007AFF';
                            const currentStage = tab.children.find(
                                c => c.type === 'stage' && c.item.status === 'active'
                            );
                            const projectCount = tab.children.filter(c => c.type === 'project').length;

                            // 进度与下一步行动计算
                            const allActions = tab.children.filter(c => c.type === 'action');
                            const nextAction = allActions.find(c => c.item.status === 'active' || !c.item.completed_at);
                            const totalItems = allActions.length + projectCount;
                            const completedItems = allActions.filter(c => c.item.completed_at).length + 
                                                   tab.children.filter(c => c.type === 'project' && c.item.status === 'completed').length;
                            const progress = totalItems > 0 ? completedItems / totalItems : 0;
                            const progressPercent = Math.round(progress * 100);

                            return (
                                <Bounceable
                                    key={tab.id}
                                    onPress={() => onOpenPlanDetail(goal, 'goal')}
                                    scaleTo={0.97}
                                    contentStyle={panoramaEntryStyles.goalCard}
                                >
                                    <View style={[panoramaEntryStyles.goalAccent, { backgroundColor: color }]} />
                                    <View style={panoramaEntryStyles.goalBody}>
                                        <Text style={panoramaEntryStyles.goalTitle} numberOfLines={1}>
                                            {goal.title}
                                        </Text>
                                        {(currentStage || projectCount > 0) && (
                                            <View style={panoramaEntryStyles.metaRow}>
                                                {currentStage && (
                                                    <View style={[panoramaEntryStyles.stageBadge, { backgroundColor: color + '15' }]}>
                                                        <Ionicons name="flag" size={9} color={color} style={styles.stageIconMr3} />
                                                        <Text style={[panoramaEntryStyles.stageBadgeText, { color }]}>
                                                            {currentStage.item.title}
                                                        </Text>
                                                    </View>
                                                )}
                                                {projectCount > 0 && (
                                                    <Text style={panoramaEntryStyles.projectCount}>
                                                        {projectCount} 个项目
                                                    </Text>
                                                )}
                                            </View>
                                        )}
                                        
                                        {/* 微行动透出（Next Action） */}
                                        {nextAction && (
                                            <View style={styles.nextActionRow}>
                                                <View style={[styles.nextActionDot, { backgroundColor: color }]} />
                                                <Text style={styles.nextActionText} numberOfLines={1}>
                                                    下一步：{nextAction.item.title}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                    
                                    {/* 视觉锚点：进度环取代单调的箭头 */}
                                    <View style={styles.progressRingWrap}>
                                        <ProgressRing progress={progress} size={34} strokeWidth={3.5} color={color} />
                                        <Text style={[styles.progressRingLabel, { color }]}>
                                            {progressPercent}
                                        </Text>
                                    </View>
                                </Bounceable>
                            );
                        })}
                    </View>
                )}

                <View style={styles.heightSpacer100} />
            </ScrollView>

            {/* ====== 专注计时器 Modal ====== */}
            <FocusTimer
                visible={showFocusTimer}
                onClose={handleCloseFocusTimer}
                actions={unifiedActions}
                onCheckIn={onCheckIn}
                onComplete={handleFocusComplete}
            />

            {/* ====== ⚠️ 关系图谱覆盖层 — 跟手交互，勿修改（见 gesture-principles.md）====== */}
            <GraphOverlay
                visible={graphOpen}
                peekAnim={graphPeekAnim}
                onClose={handleCloseGraph}
                graphData={graphData}
                onNodePress={handleGraphNodePress}
            />

            {/* ====== 设置覆盖层 — 底部上滑呼出（与图谱对称）====== */}
            <SettingsOverlay
                visible={settingsOpen}
                peekAnim={settingsPeekAnim}
                onClose={handleCloseSettings}
                navigation={navigation}
            />

            {/* ====== 打卡完成度选择器 ====== */}
            <Modal
                visible={durationPickerVisible}
                transparent
                animationType="slide"
                onRequestClose={handleDurationSkip}
            >
                <TouchableOpacity
                    style={durationStyles.overlay}
                    activeOpacity={1}
                    onPress={handleDurationSkip}
                >
                    <TouchableOpacity activeOpacity={1} style={durationStyles.sheet}>
                        <View style={durationStyles.handle} />

                        {/* 实际投入时间 */}
                        <Text style={durationStyles.label}>实际投入</Text>
                        <View style={durationStyles.valueRow}>
                            <Text style={durationStyles.valueNum}>{selectedMinutes}</Text>
                            <Text style={durationStyles.valueUnit}>分钟</Text>
                        </View>

                        {/* 进度条（可拖拽） */}
                        <View
                            ref={sliderTrackRef}
                            style={durationStyles.sliderContainer}
                            onLayout={() => {
                                if (sliderTrackRef.current) {
                                    // requestAnimationFrame 确保原生视图完成布局后再测量
                                    requestAnimationFrame(() => {
                                        sliderTrackRef.current?.measure((fx, fy, w, h, px, py) => {
                                            durationSliderWidth.current = w;
                                            durationSliderLeft.current = px;
                                        });
                                    });
                                }
                            }}
                            onStartShouldSetResponder={() => true}
                            onMoveShouldSetResponder={() => true}
                            onResponderGrant={(evt) => {
                                if (!durationSliderWidth.current || !pendingCheckIn) return;
                                const x = evt.nativeEvent.pageX - durationSliderLeft.current;
                                const maxMin = Math.max(pendingCheckIn.plannedMinutes, 30);
                                const ratio = Math.max(0, Math.min(1, x / durationSliderWidth.current));
                                const finalMins = Math.max(1, Math.round(ratio * maxMin));
                                if (finalMins !== lastSliderValue.current) {
                                    lastSliderValue.current = finalMins;
                                    Haptics.selectionAsync();
                                    setSelectedMinutes(finalMins);
                                }
                            }}
                            onResponderMove={(evt) => {
                                if (!durationSliderWidth.current || !pendingCheckIn) return;
                                const x = evt.nativeEvent.pageX - durationSliderLeft.current;
                                const maxMin = Math.max(pendingCheckIn.plannedMinutes, 30);
                                const ratio = Math.max(0, Math.min(1, x / durationSliderWidth.current));
                                const finalMins = Math.max(1, Math.round(ratio * maxMin));
                                if (finalMins !== lastSliderValue.current) {
                                    lastSliderValue.current = finalMins;
                                    Haptics.selectionAsync();
                                    setSelectedMinutes(finalMins);
                                }
                            }}
                        >
                            <View style={durationStyles.sliderTrackBg} />
                            <View style={[durationStyles.sliderFill, {
                                width: pendingCheckIn?.plannedMinutes > 0
                                    ? `${Math.min((selectedMinutes / Math.max(pendingCheckIn.plannedMinutes, 30)) * 100, 100)}%`
                                    : '0%'
                            }]} />
                            <View style={[durationStyles.sliderThumb, {
                                left: pendingCheckIn?.plannedMinutes > 0
                                    ? `${Math.min((selectedMinutes / Math.max(pendingCheckIn.plannedMinutes, 30)) * 100, 100)}%`
                                    : '0%'
                            }]} />
                        </View>

                        {/* 记录按钮 */}
                        <TouchableOpacity style={durationStyles.confirmBtn} onPress={handleDurationConfirm}>
                            <Text style={durationStyles.confirmBtnText}>记录</Text>
                        </TouchableOpacity>
                    </TouchableOpacity>
                </TouchableOpacity>
            </Modal>


        </View>
    );
};

// ── Tidal Flow 潮汐流样式 ──
const tidalStyles = StyleSheet.create({
    // 时间轴列（最左侧）
    timelineCol: {
        width: 20,
        alignItems: 'center',
        alignSelf: 'stretch',
    },
    timelineLineTop: {
        flex: 1,
        width: 1.5,
        backgroundColor: '#E5E5EA',
        alignSelf: 'center',
    },
    timelineLineBottom: {
        flex: 1,
        width: 1.5,
        backgroundColor: '#E5E5EA',
        alignSelf: 'center',
    },
    timelineDot: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: '#C7C7CC',
    },

    // "现在" 标记行
    nowRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingLeft: 2,
    },
    nowDotOuter: {
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: 'rgba(0, 122, 255, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    nowDotInner: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#007AFF',
    },
    nowLine: {
        flex: 1,
        height: 1.5,
        backgroundColor: '#007AFF',
        opacity: 0.3,
        marginLeft: 4,
    },
    nowLabel: {
        fontSize: 10,
        fontWeight: '600',
        color: '#007AFF',
        marginLeft: 6,
        fontVariant: ['tabular-nums'],
        letterSpacing: 0.3,
    },

    // 随时可做分隔
    untimedSection: {
        marginTop: 4,
    },
    untimedDivider: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
    },
    untimedDividerLine: {
        flex: 1,
        height: StyleSheet.hairlineWidth,
        backgroundColor: 'rgba(0,0,0,0.08)',
    },
    untimedDividerText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#AEAEB2',
        marginHorizontal: 10,
        letterSpacing: 1,
    },
});

// ── 打卡完成度选择器样式（暗黑精致风） ──
const durationStyles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.4)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#1C1C1E', // Apple Dark Mode 质感黑
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 24,
        paddingBottom: 40,
        paddingTop: 12,
    },
    handle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignSelf: 'center',
        marginBottom: 20,
    },
    label: {
        fontSize: 13,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.5)',
        textAlign: 'center',
        marginBottom: 4,
    },
    valueRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        justifyContent: 'center',
        marginBottom: 32,
    },
    valueNum: {
        fontSize: 56,
        fontWeight: '700',
        color: '#FFFFFF',
        fontVariant: ['tabular-nums'],
    },
    valueUnit: {
        fontSize: 16,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.5)',
        marginLeft: 6,
    },
    sliderContainer: {
        height: 48,
        justifyContent: 'center',
        marginBottom: 36,
        position: 'relative',
    },
    sliderTrackBg: {
        position: 'absolute',
        top: 22,
        left: 0,
        right: 0,
        height: 4,
        backgroundColor: '#3A3A3C',
        borderRadius: 2,
    },
    sliderFill: {
        position: 'absolute',
        top: 22,
        left: 0,
        height: 4,
        backgroundColor: '#FFFFFF',
        borderRadius: 2,
    },
    sliderThumb: {
        position: 'absolute',
        top: 14,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#FFFFFF',
        marginLeft: -10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    confirmBtn: {
        height: 52,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
    },
    confirmBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#000000',
    },
});

// ── 规划全景 · 战略级入口样式 ──
const panoramaEntryStyles = StyleSheet.create({
    container: {
        marginTop: 24,
        marginBottom: 20,
    },
    // ── 分界区域 ──
    dividerZone: {
        alignItems: 'center',
        marginBottom: 20,
    },
    dividerLine: {
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: '#D1D1D6',
    },
    // ── Hero 标题区 ──
    heroHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
        paddingHorizontal: 2,
    },
    heroTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1C1C1E',
        letterSpacing: -0.5,
    },
    heroSubtitle: {
        fontSize: 13,
        fontWeight: '500',
        color: '#8E8E93',
        marginTop: 2,
    },
    viewAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1C1C1E',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 2,
    },
    viewAllText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#FFFFFF',
    },
    // ── 每个目标独立卡片 ──
    goalCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.65)',
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.65)',
        marginBottom: 8,
        paddingVertical: 16,
        paddingRight: 14,
        overflow: 'hidden',
    },
    goalAccent: {
        width: 4,
        height: 36,
        borderTopRightRadius: 4,
        borderBottomRightRadius: 4,
        marginRight: 14,
    },
    goalBody: {
        flex: 1,
    },
    goalTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#1C1C1E',
        letterSpacing: -0.3,
        marginBottom: 5,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    stageBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 6,
    },
    stageBadgeText: {
        fontSize: 11,
        fontWeight: '600',
    },
    projectCount: {
        fontSize: 11,
        color: '#8E8E93',
        fontWeight: '500',
    },
});

export default DaseinView;
