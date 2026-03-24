/**
 * DaseinView - 此在视图（自我觉知的镜子）
 *
 * 布局哲学：首屏是感受而非信息。
 * 不展示零（零是沉默，沉默不需要被数字化）。
 * 当前行动聚焦放大，未来行动降级为淡灰。
 *
 * 布局顺序（存在优先）：
 * 1. 日期头
 * 2. 晨曦区域（一日之形 + 智能晨语）
 * 3. 当下区块（行动列表·第一眼 = 你的存在）
 * 4. 时间河流（向下滚动 = 从做走向看）
 * 5. 灵犀提示
 * 6. 最近沉思
 * 7. 规划入口
 *
 * v5: 布局重构 · 存在优先 — WeekStrip 删除，行动列表上移至首屏
 *   - ActionRow / TidalEnergyRow → TidalEnergyRow.js
 *   - 当下区块 → TidalFlowSection.js
 *   - 晨曦区域 → DawnHeader.js
 *   - 日记弹出 → DiarySheetContent.js
 *   - 图谱/设置手势 → useOverlayGesture.js
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
    View, Text, ScrollView, StyleSheet,
    Dimensions, Animated, Easing,
    Platform, LayoutAnimation,
} from 'react-native';
import { BlurView } from 'expo-blur';
import styles, { tidalStyles, panoramaEntryStyles } from './DaseinView.styles';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import ProgressRing from '@shared/components/ui/ProgressRing';

import { saveFocusSession, getThoughtsAndDiariesByDate, getActionLinkedThoughts, createActionThought, createMoment } from '@shared/database';
import { getDiaryHint } from '../utils/diaryHintEngine';
import TimeRiver from '@shared/components/charts/TimeRiver';
import WhiteboardPreview from '@shared/components/ui/WhiteboardPreview';

import GraphOverlay from './GraphOverlay';
import SettingsOverlay from './SettingsOverlay';
import DurationPickerModal from './DurationPickerModal';

import BottomSheet from '@shared/components/ui/BottomSheet';
import DiarySheetContent from './DiarySheetContent';
import LinkedThoughtsSection from './LinkedThoughtsSection';

import useDaseinData from '../hooks/useDaseinData';
import Bounceable from '@shared/components/ui/Bounceable';
import { useFocusEffect } from '@react-navigation/native';
import { useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

import { ActionRow } from './TidalEnergyRow';
import DawnHeader from './DawnHeader';
import TidalFlowSection from './TidalFlowSection';
import useOverlayGesture from '../hooks/useOverlayGesture';


// ── 规划全景卡片（React.memo 避免无用重渲染）──
const PanoramaGoalCard = React.memo(({ goal, color, currentStage, projectCount, nextAction, progress, progressPercent, boardCards, goalBoard, onPress, onBoardPress, panoramaEntryStyles, styles }) => (
    <Bounceable
        onPress={() => onPress(goal, 'goal')}
        scaleTo={0.97}
        contentStyle={{ overflow: 'visible' }}
    >
        {/* 第3层：氛围光 */}
        <View style={{
            borderRadius: 16, borderCurve: 'continuous',
            backgroundColor: '#fff',
            shadowColor: '#000', shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.018, shadowRadius: 7.5,
            marginBottom: 8,
        }}>
        {/* 第2层：弥散光 */}
        <View style={{
            borderRadius: 16, borderCurve: 'continuous',
            backgroundColor: '#fff',
            shadowColor: '#000', shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.024, shadowRadius: 3.6,
        }}>
        {/* 第1层：本影 + 内容 */}
        <View style={[panoramaEntryStyles.goalCard, {
            marginBottom: 0,
            shadowColor: '#000', shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.06, shadowRadius: 3, elevation: 3,
        }]}>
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
                                {currentStage.title}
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
            {nextAction && (
                <View style={styles.nextActionRow}>
                    <View style={[styles.nextActionDot, { backgroundColor: color }]} />
                    <Text style={styles.nextActionText} numberOfLines={1}>
                        下一步：{nextAction.title}
                    </Text>
                </View>
            )}
        </View>
        <View style={styles.progressRingWrap}>
            <ProgressRing progress={progress} size={34} strokeWidth={3.5} color={color} />
            <Text style={[styles.progressRingLabel, { color }]}>
                {progressPercent}
            </Text>
        </View>
        {boardCards && boardCards.length > 0 ? (
            <WhiteboardPreview
                cards={boardCards.map(c => ({
                    id: c.id,
                    title: c.title || '无题',
                    content: c.content,
                    board_x: c.board_x ?? 0,
                    board_y: c.board_y ?? 0,
                }))}
                groups={[]}
                onPress={() => onBoardPress?.(goal)}
            />
        ) : (
            <Bounceable
                onPress={() => onBoardPress?.(goal)}
                scaleTo={0.95}
                contentStyle={{
                    height: 100,
                    borderRadius: 12,
                    backgroundColor: 'rgba(240,241,245,0.7)',
                    marginTop: 10,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.04)',
                    borderStyle: 'dashed',
                }}
            >
                <Ionicons name="easel-outline" size={20} color="#C7C7CC" />
                <Text style={styles.panoramaEmptyText}>点击开始规划</Text>
            </Bounceable>
        )}
        </View>
        </View>
        </View>
    </Bounceable>
));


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
            <Ionicons name="sunny-outline" size={24} color="#3C3C43" />
        </Animated.View>
    );
};

// =============================================
// 主组件
// =============================================
const DaseinView = ({
    plans,
    habitLogs,
    habitMoods,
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
    isDarkBg: _isDarkBgProp, // kept for backward compat but unused
    onSearch,
    onAdd,
    graphData,
}) => {
    const ac = useAdaptiveColors('schedule');
    // --- 日记卡片展开动画 ---
    const diaryCardRef = useRef(null);


    // =============================================
    // 数据（来自 useDaseinData Hook）
    // =============================================
    const today = useMemo(() => new Date(), []);
    const todayStr = useMemo(() => today.toISOString().split('T')[0], [today]);

    const [selectedDate, setSelectedDateRaw] = useState(todayStr);
    const setSelectedDate = useCallback((date) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setSelectedDateRaw(date);
    }, []);
    const isSelectedToday = selectedDate === todayStr;

    const isCheckedOnDate = useCallback((id, dateStr) => habitLogs[id]?.has(dateStr) || false, [habitLogs]);
    const isCheckedToday = useCallback((id) => isCheckedOnDate(id, todayStr), [isCheckedOnDate, todayStr]);

    const {
        linkedThoughts, pinnedPiles, selectedPileIdx, setSelectedPileIdx,
        stagesMap, showPilePicker, setShowPilePicker,
        allPiles, focusMinutes, focusCount, todayFocusSessions,
        todayDiary, standaloneProjects, standaloneHabits,
        goals, goalColorMap, allTabsMemo, selectedActions,
        allCheckInLogs, focusDisplay, focusDailyData, focusEmaDailyData, moodDailyData, streamDailyData, lifeTextureData, goalBoardsMap, lingxiText,
        getGoalStats, getActiveActions,
        handleFullRefresh, loadFocusStats, loadFocusHistory, loadStreamData,
        loadAllPilesForPicker, handleTogglePilePin,
        loadLinkedThoughts, loadPinnedPiles, loadSelectedDiary,
    } = useDaseinData({ plans, habitLogs, habitMoods, selectedDate, todayStr, isCheckedToday, onRefresh });

    // ---- UI 状态 ----
    const [showFocusTimer, setShowFocusTimer] = useState(false);
    const [selectedGroupTab, setSelectedGroupTab] = useState(0);
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');
    const [scrollEnabled, setScrollEnabled] = useState(true);
    const [viewMode, setViewMode] = useState('now'); // 'now' | 'dasein'

    // ── 纹理标记 · 悬浮预览卡片 ──
    const [texturePreview, setTexturePreview] = useState(null);

    // ── 行动关联想法 ──
    const [actionThoughtsMap, setActionThoughtsMap] = useState({});
    const loadActionThoughts = useCallback(async () => {
        try {
            const map = await getActionLinkedThoughts(selectedDate);
            setActionThoughtsMap(map);
        } catch (e) {
            console.error('加载行动关联想法失败:', e);
        }
    }, [selectedDate]);
    useEffect(() => { loadActionThoughts(); }, [selectedDate]);
    useFocusEffect(useCallback(() => { loadActionThoughts(); }, [loadActionThoughts]));

    const handleThoughtPress = useCallback(async (target, mode) => {
        if (mode === 'create') {
            const newThought = await createActionThought(target.id, selectedDate);
            if (newThought) {
                navigation?.navigate('ActionThoughtDetail', {
                    bioItem: newThought,
                    onSave: () => loadActionThoughts(),
                });
            }
        } else {
            navigation?.navigate('ActionThoughtDetail', {
                bioItem: target,
                onSave: () => loadActionThoughts(),
            });
        }
    }, [selectedDate, navigation, loadActionThoughts]);

    // ── 每分钟更新的时间字符串（驱动时间指针移动）──
    const [nowStr, setNowStr] = useState(() => {
        const n = new Date();
        return `${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`;
    });
    useEffect(() => {
        const timer = setInterval(() => {
            const n = new Date();
            setNowStr(`${String(n.getHours()).padStart(2,'0')}:${String(n.getMinutes()).padStart(2,'0')}`);
        }, 60000);
        return () => clearInterval(timer);
    }, []);



    // ── 能量条/指针拖拽时锁定滚动 ──
    const scrollViewRef = useRef(null);
    const handleScrollLock = useCallback((locked) => {
        // ★ 原生级同步禁用：绕过 React 异步 setState，立即在原生层禁用 ScrollView
        scrollViewRef.current?.setNativeProps({ scrollEnabled: !locked });
        setScrollEnabled(!locked);
    }, []);

    // ---- 图谱/设置 overlay（提取到 useOverlayGesture hook）----
    const tabBarVis = useTabBarVisibility();
    const {
        graphOpen, graphPeekAnim, handleCloseGraph, handleGraphNodePress,
        settingsOpen, settingsPeekAnim, handleCloseSettings,
        pullDownPan, handleScroll, handleScrollEndDrag,
        wrappedScrollLock,
    } = useOverlayGesture({
        plans,
        onOpenPlanDetail,
        tabBarVis,
        onScrollLock: handleScrollLock,
        navigation,
    });

    const handleCloseFocusTimer = useCallback(() => {
        setShowFocusTimer(false);
    }, []);

    const handleFocusComplete = useCallback(() => {
        loadFocusStats();
        onRefresh?.();
    }, [loadFocusStats, onRefresh]);

    // 日期格式化
    const dateHeader = useMemo(() => {
        const d = new Date(selectedDate + 'T00:00:00');
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        const m = d.getMonth() + 1;
        const day = d.getDate();
        const w = weekdays[d.getDay()];
        return { day, weekday: `星期${w}`, month: `${m}月` };
    }, [selectedDate]);

    // ---- 仪表盘预计算（避免 JSX 内 .filter/.reduce）----
    const checkedCount = useMemo(
        () => selectedActions.filter(a => isCheckedToday(a.id)).length,
        [selectedActions, isCheckedToday]
    );
    const thoughtCount = useMemo(
        () => linkedThoughts.reduce((sum, g) => sum + g.thoughts.length, 0),
        [linkedThoughts]
    );

    // ---- 愿景连接：汇总今日行动通向哪些愿景 ----
    const visionSummary = useMemo(() => {
        const map = {};
        selectedActions.forEach(a => {
            if (!a._visionId || !a._visionTitle) return;
            if (!map[a._visionId]) {
                map[a._visionId] = { id: a._visionId, title: a._visionTitle, count: 0 };
            }
            map[a._visionId].count++;
        });
        return Object.values(map);
    }, [selectedActions]);

    // ---- 潮汐流预计算（避免 JSX 内 .filter）----
    const { timedActions, untimedActions } = useMemo(() => ({
        timedActions: selectedActions.filter(a => a.start_time),
        untimedActions: selectedActions.filter(a => !a.start_time),
    }), [selectedActions]);

    const untimedTitlesMemo = useMemo(() =>
        untimedActions.map(a => a.title).filter(Boolean),
    [untimedActions]);

    const handlePileSettings = useCallback(() => {
        loadAllPilesForPicker();
        setShowPilePicker(true);
    }, [loadAllPilesForPicker]);

    // ---- 规划全景预计算（避免 JSX 内 N×4 次 .filter）----
    const panoramaData = useMemo(() => {
        if (!allTabsMemo || allTabsMemo.length === 0) return [];
        return allTabsMemo.map(tab => {
            const color = tab.color || '#007AFF';
            const currentStage = tab.children.find(
                c => c.type === 'stage' && c.item.status === 'active'
            );
            const projectCount = tab.children.filter(c => c.type === 'project').length;
            const allActions = tab.children.filter(c => c.type === 'action');
            const nextAction = allActions.find(c => c.item.status === 'active' || !c.item.completed_at);
            const totalItems = allActions.length + projectCount;
            const completedItems = allActions.filter(c => c.item.completed_at).length +
                tab.children.filter(c => c.type === 'project' && c.item.status === 'completed').length;
            const progress = totalItems > 0 ? completedItems / totalItems : 0;
            return {
                id: tab.id,
                goal: tab.goalData,
                color,
                currentStage: currentStage ? { title: currentStage.item.title } : null,
                projectCount,
                nextAction: nextAction ? { title: nextAction.item.title } : null,
                progress,
                progressPercent: Math.round(progress * 100),
                boardCards: (goalBoardsMap[tab.id]?.cards) || [],
                goalBoard: goalBoardsMap[tab.id]?.board || null,
            };
        });
    }, [allTabsMemo, goalBoardsMap]);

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
    const [pendingCheckIn, setPendingCheckIn] = useState(null);

    const handleCheckIn = useCallback(async (actionId) => {
        const result = await onCheckIn(actionId, selectedDate);
        loadFocusStats();
    }, [onCheckIn, selectedDate, loadFocusStats]);

    // ── 取消打卡（点击 ✅ 触发）──
    const handleCancelCheckIn = useCallback(async (action) => {
        await onCheckIn(action.id, selectedDate);
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory]);

    // ── 能量条：拖拽释放时直接保存 FocusSession + 打卡 ──
    const handleEnergyFill = useCallback(async (actionId, minutes) => {
        const dateStr = selectedDate || new Date().toISOString().split('T')[0];
        const isAlreadyChecked = habitLogs[actionId]?.has(dateStr);
        if (!isAlreadyChecked) {
            await onCheckIn(actionId, dateStr);
        }
        await saveFocusSession(actionId, minutes * 60, null, 'checkin', null, dateStr);
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory, habitLogs]);

    // ── 日记入口：使用跨平台底部弹出卡片 ──
    const [diarySheetVisible, setDiarySheetVisible] = useState(false);
    const diaryContentRef = useRef(null);
    const handleDiaryPress = useCallback(() => {
        setDiarySheetVisible(true);
    }, []);

    // ── 此刻记录（意识光标拖拽后触发）──
    const handleMomentRecord = useCallback(async (data) => {
        try {
            await createMoment({
                content: data.content,
                timePoint: data.timePoint,
                mood: data.mood,
                date: selectedDate,
                actionId: data.actionId,
                images: data.images,
            });
        } catch (e) {
            console.error('创建此刻失败:', e);
        }
    }, [selectedDate]);

    // ── 日记提示语（呼吸式，§3.4 ❸ 邀请层）──
    const currentActionTitle = useMemo(() => {
        if (selectedDate !== todayStr) return null;
        for (let i = timedActions.length - 1; i >= 0; i--) {
            if (timedActions[i].start_time <= nowStr) return timedActions[i].title;
        }
        return null;
    }, [timedActions, nowStr, selectedDate, todayStr]);

    const avgMood = useMemo(() => {
        const checked = selectedActions.filter(a => isCheckedToday(a.id) && a._lastMood > 0);
        if (checked.length === 0) return null;
        return checked.reduce((s, a) => s + a._lastMood, 0) / checked.length;
    }, [selectedActions, isCheckedToday]);

    const diaryHintText = useMemo(() => getDiaryHint({
        hour: new Date().getHours(),
        checkedCount,
        focusMinutes,
        currentActionTitle,
        avgMood,
        thoughtCount,
    }), [checkedCount, focusMinutes, currentActionTitle, avgMood, thoughtCount]);

    const handleDurationClose = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
    }, [loadFocusStats]);

    const handleDurationComplete = useCallback(() => {
        setDurationPickerVisible(false);
        setPendingCheckIn(null);
        loadFocusStats();
        loadFocusHistory();
    }, [loadFocusStats, loadFocusHistory]);

    const renderAction = useCallback((action) => (
        <ActionRow
            key={action.id}
            action={action}
            onPress={onOpenPlanDetail}
            onCheckIn={handleCheckIn}
            onEnergyFill={handleEnergyFill}
            calcDuration={calcDuration}
            selectedDate={selectedDate}
            onScrollLock={handleScrollLock}
            onCancelCheckIn={handleCancelCheckIn}
        />
    ), [onOpenPlanDetail, handleCheckIn, handleEnergyFill, calcDuration, selectedDate, handleScrollLock, handleCancelCheckIn]);


    // =============================================
    // 主渲染
    // =============================================
    return (
        <View style={[styles.root, { backgroundColor: 'transparent' }]} {...pullDownPan.panHandlers}>

            <ScrollView
                ref={scrollViewRef}
                style={styles.flex1}
                contentContainerStyle={styles.scroll}
                showsVerticalScrollIndicator={false}
                scrollEnabled={scrollEnabled}
                bounces={Platform.OS === 'ios'}
                onScroll={handleScroll}
                onScrollEndDrag={handleScrollEndDrag}
                scrollEventThrottle={16}
                removeClippedSubviews={true}
            >

                {/* ====== 综合概览卡片 · 六层弥散阴影高斯模糊标准 ====== */}
                {/* 第3层阴影（最远·氛围光） */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    marginBottom: 24, // 替代 overviewCard 的 marginBottom
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.018,
                    shadowRadius: 7.5,
                    elevation: 1,
                }}>
                {/* 第2层阴影（中层·弥散） */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.024,
                    shadowRadius: 3.6,
                }}>
                {/* 第1层（本影）+ 内容容器 */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 0 }, // 纯粹悬浮
                    shadowOpacity: 0.06, // 规范上限
                    shadowRadius: 8,
                    elevation: 3,
                }}>
                {/* 内容层 (overflow: hidden → 裁切 BlurView) */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    overflow: 'hidden',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: ac.isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)',
                    borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)',
                }}>
                    <BlurView 
                        intensity={ac.isDark ? 60 : 35} 
                        tint={ac.isDark ? 'dark' : 'default'} 
                        style={StyleSheet.absoluteFill} 
                    />
                    <View style={[StyleSheet.absoluteFill, { 
                        backgroundColor: ac.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.45)' 
                    }]} />
                    <View style={[StyleSheet.absoluteFill, {
                        borderTopWidth: StyleSheet.hairlineWidth * 2,
                        borderTopColor: ac.isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: ac.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                        borderLeftColor: 'transparent',
                        borderRightColor: 'transparent',
                    }]} pointerEvents="none" />
                    
                    <View style={{ paddingTop: 16, paddingBottom: 4 }}>
                    {/* ====== 超简极致高级顶部栏 ====== */}
                    <View style={styles.headerBar}>
                        <View style={styles.headerBaselineRow}>
                            <Text style={[styles.headerMonth, { color: ac.text1 }]}>
                                {parseInt(dateHeader.month, 10)}
                            </Text>
                            <Text style={[styles.headerMonthUnit, { color: ac.text1 }]}>
                                月
                            </Text>
                            <Text style={[styles.headerMonthEng, { color: ac.text2 }]}>
                                {new Date(selectedDate).toLocaleString('en-US', { month: 'short' })}
                            </Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <Bounceable onPress={onSwitchToAction} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="calendar-outline" size={22} color={ac.isDark ? '#AEAEB2' : '#3C3C43'} />
                            </Bounceable>
                        </View>
                    </View>

                    <DawnHeader
                        selectedActions={selectedActions}
                        checkedCount={checkedCount}
                        todayStr={todayStr}
                        isCheckedToday={isCheckedToday}
                        streamDailyData={streamDailyData}
                        selectedDate={selectedDate}
                        lingxiText={lingxiText}
                        ac={ac}
                    />

                    {/* ====== 时间河流（合并周历 + 趋势 → 一体化 DateRiver） ====== */}
                    <TimeRiver
                        weekNav
                        selectedDate={selectedDate}
                        streamData={streamDailyData}
                        focusDailyData={focusDailyData}
                        moodDailyData={moodDailyData}
                        lifeTextureData={lifeTextureData}
                        height={100}
                        onDayPress={(dateStr) => setSelectedDate(dateStr)}
                        onPress={() => navigation?.navigate('EnergyArcDetail', { focusDailyData, focusEmaDailyData, moodDailyData })}
                        onStatPress={(type) => {
                            if (type === 'focus') handleStartFocus();
                            else if (type === 'action') onSwitchToAction?.();
                        }}
                        onTexturePress={async (date, type) => {
                            const data = await getThoughtsAndDiariesByDate(date);
                            if (data.thoughts.length > 0 || data.diaries.length > 0) {
                                setTexturePreview({ date, ...data });
                            }
                        }}
                    />
                    </View>
                </View>
                </View>
                </View>
                </View>

                {/* ── 纹理标记 · 悬浮预览卡片 ── */}
                {texturePreview && (
                    <Bounceable
                       
                        onPress={() => setTexturePreview(null)}
                        style={{
                            backgroundColor: '#FEFEFE',
                            borderRadius: 16,
                            marginTop: 6,
                            marginHorizontal: 4,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            shadowColor: '#1C1C1E',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.09,
                            shadowRadius: 8,
                            elevation: 3,
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: 'rgba(150, 150, 150, 0.12)',
                        }}
                    >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#8E8E93' }}>
                                {texturePreview.date}
                            </Text>
                            <Text style={{ fontSize: 11, color: '#C7C7CC' }}>轻触关闭</Text>
                        </View>

                        {texturePreview.thoughts.length > 0 && (
                            <View style={{ marginBottom: texturePreview.diaries.length > 0 ? 8 : 0 }}>
                                {texturePreview.thoughts.map(t => (
                                    <Bounceable
                                        key={t.id}
                                       
                                        onPress={() => {
                                            setTexturePreview(null);
                                            navigation?.navigate('BioDetail', {
                                                bioItem: t,
                                                onSave: null,
                                                onDelete: null,
                                            });
                                        }}
                                        style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            paddingVertical: 5,
                                        }}
                                    >
                                        <View style={{
                                            width: 6, height: 6, borderRadius: 3,
                                            backgroundColor: '#5AC8FA',
                                            marginRight: 8,
                                        }} />
                                        <Text
                                            numberOfLines={1}
                                            style={{ fontSize: 14, color: '#1C1C1E', flex: 1 }}
                                        >
                                            {t.title || '无题'}
                                        </Text>
                                    </Bounceable>
                                ))}
                            </View>
                        )}

                        {texturePreview.diaries.length > 0 && (
                            <View>
                                {texturePreview.diaries.map(d => (
                                    <Bounceable
                                        key={d.id}
                                       
                                        onPress={() => {
                                            setTexturePreview(null);
                                            navigation?.navigate('BioDetail', {
                                                bioItem: d,
                                                onSave: null,
                                                onDelete: null,
                                            });
                                        }}
                                        style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            paddingVertical: 5,
                                        }}
                                    >
                                        <View style={{
                                            width: 6, height: 6, borderRadius: 3,
                                            backgroundColor: '#FF9F0A',
                                            marginRight: 8,
                                        }} />
                                        <Text
                                            numberOfLines={1}
                                            style={{ fontSize: 14, color: '#1C1C1E', flex: 1 }}
                                        >
                                            {d.title || '无题日记'}
                                        </Text>
                                    </Bounceable>
                                ))}
                            </View>
                        )}
                    </Bounceable>
                )}

                {/* ====== 当下 + 最近沉思 · 统一卡片 · 六层弥散阴影高斯模糊标准 ====== */}
                {/* 第3层阴影（最远·氛围光） */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.018,
                    shadowRadius: 7.5,
                    elevation: 1,
                }}>
                {/* 第2层阴影（中层·弥散） */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: 0.024,
                    shadowRadius: 3.6,
                }}>
                {/* 第1层（本影）+ 内容容器 */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    marginBottom: 12,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 1 }, // 纯粹悬浮
                    shadowOpacity: 0.03, // 极限压缩
                    shadowRadius: 3,
                    elevation: 3,
                }}>
                {/* 内容层 (overflow: hidden → 裁切 BlurView) */}
                <View style={{
                    borderRadius: 24,
                    borderCurve: 'continuous',
                    overflow: 'hidden',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: ac.isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)',
                    borderBottomColor: ac.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)',
                }}>
                    <BlurView 
                        intensity={ac.isDark ? 60 : 25} 
                        tint={ac.isDark ? 'dark' : 'default'} 
                        style={StyleSheet.absoluteFill} 
                    />
                    <View style={[StyleSheet.absoluteFill, { 
                        backgroundColor: ac.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.15)' 
                    }]} />
                    <View style={[StyleSheet.absoluteFill, {
                        borderTopWidth: StyleSheet.hairlineWidth * 2,
                        borderTopColor: ac.isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: ac.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                        borderLeftColor: 'transparent',
                        borderRightColor: 'transparent',
                    }]} pointerEvents="none" />
                    
                    <View style={{ paddingTop: 16, paddingBottom: 12, paddingHorizontal: 16 }}>
                {/* ====== 当下区块 · 手指活动区 ====== */}
                <TidalFlowSection
                    selectedActions={selectedActions}
                    timedActions={timedActions}
                    untimedActions={untimedActions}
                    selectedDate={selectedDate}
                    todayStr={todayStr}
                    nowStr={nowStr}
                    todayDiary={todayDiary}
                    diaryHintText={diaryHintText}
                    isSelectedToday={isSelectedToday}
                    actionThoughtsMap={actionThoughtsMap}
                    onOpenPlanDetail={onOpenPlanDetail}
                    onEnergyFill={handleEnergyFill}
                    calcDuration={calcDuration}
                    onScrollLock={wrappedScrollLock}
                    onCancelCheckIn={handleCancelCheckIn}
                    onDiaryPress={handleDiaryPress}
                    onThoughtPress={handleThoughtPress}
                    onMomentRecord={handleMomentRecord}
                    onStartFocus={handleStartFocus}
                    onAdd={onAdd}
                    onPileSettings={handlePileSettings}
                    onViewChange={setViewMode}
                    onNavigatePlanning={() => navigation.navigate('PlanPanorama')}
                    renderAction={renderAction}
                    ac={ac}
                />


                {/* ── 关联想法 + 白板缩略图：只在「当下」视角显示 ── */}
                {viewMode !== 'dasein' && (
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
                    untimedTitles={untimedTitlesMemo}
                />
                )}

                </View>
                </View>
                </View>
                </View>
                </View>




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
            <DurationPickerModal
                visible={durationPickerVisible}
                pendingCheckIn={pendingCheckIn}
                onClose={handleDurationClose}
                onComplete={handleDurationComplete}
            />

            {/* ====== 跨平台日记底部弹出卡片 ====== */}
            <BottomSheet
                visible={diarySheetVisible}
                onClose={() => setDiarySheetVisible(false)}
                onBeforeClose={() => diaryContentRef.current?.saveNow()}
            >
                <DiarySheetContent
                    ref={diaryContentRef}
                    todayDiary={todayDiary}
                    selectedDate={selectedDate}
                    dateHeader={dateHeader}
                    onSaved={() => {
                        loadSelectedDiary();
                        onRefresh?.();
                    }}
                    onClose={() => setDiarySheetVisible(false)}
                />
            </BottomSheet>

        </View>
    );
};

export default DaseinView;
