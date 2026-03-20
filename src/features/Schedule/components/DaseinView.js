/**
 * DaseinView - 此在视图（自我觉知的镜子）
 *
 * 布局哲学：首屏是感受而非信息。
 * 不展示零（零是沉默，沉默不需要被数字化）。
 * 当前行动聚焦放大，未来行动降级为淡灰。
 *
 * 布局顺序：
 * 1. 日期头 + 迷你周历条
 * 2. 统计（条件渲染：有值才显示）
 * 3. 当下列表（当前行动放大）
 * 4. 时间河流（EMA 趋势线 + 灵魂色柱）
 * 5. 今日日记（情境感知提示语）
 * 6. 最近沉思
 * 7. 目标全景
 *
 * 视觉风格：浅色毛玻璃（Light Glassmorphism）
 *
 * v4: 组件拆分 + 手势提取
 *   - ActionRow / TidalEnergyRow → TidalEnergyRow.js
 *   - 当下区块 → TidalFlowSection.js
 *   - 晨曦区域 → DawnHeader.js
 *   - 日记弹出 → DiarySheetContent.js
 *   - 图谱/设置手势 → useOverlayGesture.js
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
    View, Text, StyleSheet,
    Dimensions, Animated, Easing, TouchableOpacity,
    Platform,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import styles, { tidalStyles, panoramaEntryStyles } from './DaseinView.styles';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import ProgressRing from '@shared/components/ui/ProgressRing';

import { saveFocusSession, getThoughtsAndDiariesByDate, getActionLinkedThoughts, createActionThought, createMoment } from '@shared/database';
import { getDiaryHint } from '../utils/diaryHintEngine';
import TimeRiver from '@shared/components/charts/TimeRiver';
import WhiteboardPreview from '@shared/components/ui/WhiteboardPreview';

import WeekStrip from './WeekStrip';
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

import { ActionRow } from './TidalEnergyRow';
import DawnHeader from './DawnHeader';
import TidalFlowSection from './TidalFlowSection';
import useOverlayGesture from '../hooks/useOverlayGesture';


// ── 规划全景卡片（React.memo 避免无用重渲染）──
const PanoramaGoalCard = React.memo(({ goal, color, currentStage, projectCount, nextAction, progress, progressPercent, boardCards, goalBoard, onPress, onBoardPress, panoramaEntryStyles, styles }) => (
    <Bounceable
        onPress={() => onPress(goal, 'goal')}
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
                    borderRadius: 14,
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

    // --- 灵犀：沉默的模式发现 ---
    const [lingxiVisible, setLingxiVisible] = useState(false);
    const lingxiFade = useRef(new Animated.Value(0)).current;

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
        allCheckInLogs, focusDisplay, focusDailyData, focusEmaDailyData, moodDailyData, streamDailyData, lifeTextureData, goalBoardsMap, lingxiText,
        getGoalStats, getActiveActions,
        handleFullRefresh, loadFocusStats, loadFocusHistory, loadStreamData,
        loadAllPilesForPicker, handleTogglePilePin,
        loadLinkedThoughts, loadPinnedPiles, loadSelectedDiary,
    } = useDaseinData({ plans, habitLogs, selectedDate, todayStr, isCheckedToday, onRefresh });

    // ---- UI 状态 ----
    const [showFocusTimer, setShowFocusTimer] = useState(false);
    const [selectedGroupTab, setSelectedGroupTab] = useState(0);
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');
    const [scrollEnabled, setScrollEnabled] = useState(true);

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

    // ── 灵犀：数据到达时，3 秒雾气凝结 ──
    useEffect(() => {
        if (lingxiText) {
            setLingxiVisible(true);
            lingxiFade.setValue(0);
            Animated.timing(lingxiFade, {
                toValue: 1, duration: 3000, useNativeDriver: true,
            }).start();
        }
    }, [lingxiText]);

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

                {/* ====== 超简极致高级顶部栏 ====== */}
                <View style={styles.headerBar}>
                    <View style={styles.headerBaselineRow}>
                        <Text style={styles.headerMonth}>
                            {parseInt(dateHeader.month, 10)}
                        </Text>
                        <Text style={styles.headerMonthUnit}>
                            月
                        </Text>
                        <Text style={styles.headerMonthEng}>
                            {new Date(selectedDate).toLocaleString('en-US', { month: 'short' })}
                        </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <GlassAddButton onPress={onSwitchToAction} size={32} icon="calendar-outline" />
                    </View>
                </View>

                {/* ====== 晨曦区域（已提取到 DawnHeader.js） ====== */}
                <DawnHeader
                    selectedActions={selectedActions}
                    checkedCount={checkedCount}
                    todayStr={todayStr}
                    isCheckedToday={isCheckedToday}
                    streamDailyData={streamDailyData}
                    selectedDate={selectedDate}
                />

                {/* ====== 周历条 ====== */}
                <WeekStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} weekOffset={weekOffset} onWeekChange={setWeekOffset} onScrollLock={(locked) => setScrollEnabled(!locked)} />

                {/* ====== 时间河流（全宽） ====== */}
                <TimeRiver
                    streamData={streamDailyData}
                    focusDailyData={focusDailyData}
                    moodDailyData={moodDailyData}
                    lifeTextureData={lifeTextureData}
                    compact
                    days={7}
                    height={90}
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

                {/* ── 纹理标记 · 悬浮预览卡片 ── */}
                {texturePreview && (
                    <TouchableOpacity
                        activeOpacity={1}
                        onPress={() => setTexturePreview(null)}
                        style={{
                            backgroundColor: '#FEFEFE',
                            borderRadius: 16,
                            marginTop: 6,
                            marginHorizontal: 4,
                            paddingVertical: 12,
                            paddingHorizontal: 16,
                            shadowColor: '#002B5B',
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: 0.08,
                            shadowRadius: 16,
                            elevation: 4,
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: 'rgba(0,0,0,0.04)',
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
                                    <TouchableOpacity
                                        key={t.id}
                                        activeOpacity={0.7}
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
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {texturePreview.diaries.length > 0 && (
                            <View>
                                {texturePreview.diaries.map(d => (
                                    <TouchableOpacity
                                        key={d.id}
                                        activeOpacity={0.7}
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
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}
                    </TouchableOpacity>
                )}

                {/* ====== 灵犀 — 沉默的模式发现 ====== */}
                {lingxiText && lingxiVisible && (
                    <Animated.View
                        style={{
                            opacity: lingxiFade,
                            paddingHorizontal: 16,
                            paddingBottom: 20,
                            marginTop: -4,
                        }}
                    >
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                Animated.timing(lingxiFade, {
                                    toValue: 0, duration: 400, useNativeDriver: true,
                                }).start(() => setLingxiVisible(false));
                            }}
                            style={{
                                flexDirection: 'row',
                                backgroundColor: 'rgba(255,255,255,0.6)',
                                paddingVertical: 12,
                                paddingHorizontal: 16,
                                borderRadius: 16,
                                borderWidth: StyleSheet.hairlineWidth,
                                borderColor: 'rgba(0,0,0,0.04)',
                                alignItems: 'center',
                            }}
                        >
                            <View style={{
                                width: 3, 
                                height: 14,
                                backgroundColor: '#FFD700', 
                                borderRadius: 1.5,
                                marginRight: 12,
                                opacity: 0.8
                            }} />
                            <Text
                                style={{
                                    flex: 1,
                                    fontSize: 12,
                                    color: '#8E8E93',
                                    fontFamily: 'NotoSerifSC_700Bold',
                                    lineHeight: 18,
                                    letterSpacing: 0.3,
                                }}
                            >
                                {lingxiText.text}
                            </Text>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {/* ====== 当下区块（已提取到 TidalFlowSection.js） ====== */}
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
                    renderAction={renderAction}
                />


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

                {/* ══════ 规划 · 紧凑入口 ══════ */}
                {allTabsMemo && allTabsMemo.length > 0 && (
                    <Bounceable
                        onPress={() => navigation.navigate('PlanPanorama')}
                        scaleTo={0.97}
                    >
                        <View style={styles.planEntryRow}>
                            <View style={styles.planEntryLeft}>
                                <Text style={styles.sectionTitle}>规划</Text>
                                <View style={styles.planEntryBadge}>
                                    <Text style={styles.planEntryBadgeText}>{allTabsMemo.length}</Text>
                                </View>
                            </View>
                            <Ionicons name="chevron-forward" size={16} color="#C7C7CC" />
                        </View>
                    </Bounceable>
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
