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

import { getThoughtsAndDiariesByDate } from '@shared/database';
import { getDiaryHint } from '../utils/diaryHintEngine';
import TimeRiver from '@shared/components/charts/TimeRiver';
import WhiteboardPreview from '@engines/whiteboard/WhiteboardPreview';

import GraphOverlay from './GraphOverlay';
import SettingsOverlay from './SettingsOverlay';
import DurationPickerModal from './DurationPickerModal';

import BottomSheet from '@shared/components/ui/BottomSheet';
// DiarySheetContent removed — diary now opens BioDetailScreen directly (modal from bottom)
import LinkedThoughtsSection from './LinkedThoughtsSection';

import useDaseinData from '../hooks/useDaseinData';
import useDaseinHandlers from '../hooks/useDaseinHandlers';
import Bounceable from '@shared/components/ui/Bounceable';
import { useFocusEffect } from '@react-navigation/native';
import { useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';
import GlassAddButton from '@shared/components/ui/GlassAddButton';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';

import { ActionRow } from './TidalEnergyRow';
import DawnHeader from './DawnHeader';
import TidalFlowSection from './TidalFlowSection';
import useOverlayGesture from '../hooks/useOverlayGesture';


// ── 通用六层高斯模糊玻璃卡片（悬浮） ──
const DaseinGlassCard = React.memo(({ children, ac, style }) => (
    <View style={[{
        borderRadius: 20, borderCurve: 'continuous',
        shadowColor: '#000000', shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.018, shadowRadius: 7.5, elevation: 1,
    }, style]}>
        <View style={{
            borderRadius: 20, borderCurve: 'continuous',
            shadowColor: '#000000', shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.024, shadowRadius: 3.6,
        }}>
            <View style={{
                borderRadius: 20, borderCurve: 'continuous',
                shadowColor: '#000000', shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
            }}>
                <View style={[StyleSheet.absoluteFill, { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' }]}>
                    <BlurView intensity={ac?.isDark ? 60 : 35} tint={ac?.isDark ? 'dark' : 'default'} style={StyleSheet.absoluteFill} />
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: ac?.isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.45)' }]} />
                </View>
                <View style={[StyleSheet.absoluteFill, {
                    borderRadius: 20, borderCurve: 'continuous',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: ac?.isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)',
                    borderBottomColor: ac?.isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)',
                    borderTopWidth: StyleSheet.hairlineWidth * 2,
                    borderTopColor: ac?.isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                }]} pointerEvents="none" />
                {children}
            </View>
        </View>
    </View>
));

// ── 规划全景卡片（React.memo 避免无用重渲染）──
const PanoramaGoalCard = React.memo(({ goal, goalTitle, color, currentStage, projectCount, nextAction, progress, progressPercent, boardCards, goalBoard, onPress, onBoardPress, panoramaEntryStyles, styles }) => (
    <Bounceable
        onPress={() => onPress(goal, 'goal')}
        scaleTo={0.97}
        contentStyle={{ overflow: 'visible' }}
    >
        {/* 第3层：氛围光 */}
        <View style={{
            borderRadius: 20, borderCurve: 'continuous',
            backgroundColor: '#fff',
            shadowColor: '#000', shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.018, shadowRadius: 7.5,
            marginBottom: 8,
        }}>
        {/* 第2层：弥散光 */}
        <View style={{
            borderRadius: 20, borderCurve: 'continuous',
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
                boardTitle={goalTitle || goal?.title || '白板'}
                onPress={() => onBoardPress?.(goal)}
            />
        ) : (
            <Bounceable
                onPress={() => onBoardPress?.(goal)}
                scaleTo={0.95}
                contentStyle={{
                    height: 100,
                    borderRadius: 20,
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
    // --- (已废弃：日记卡片展开动画) ---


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

    // ★ 时间河流 × 指针同步：0~1 表示一天内的时间进度
    const [timeProgress, setTimeProgress] = useState(null);
    const [exploreTimeMins, setExploreTimeMins] = useState(null); // 探索模式时间（分钟），非探索时为 null


    const isCheckedOnDate = useCallback((id, dateStr) => habitLogs[id]?.has(dateStr) || false, [habitLogs]);
    const isCheckedToday = useCallback((id) => isCheckedOnDate(id, todayStr), [isCheckedOnDate, todayStr]);

    const {
        linkedThoughts, pinnedPiles, selectedPileIdx, setSelectedPileIdx,
        stagesMap, showPilePicker, setShowPilePicker,
        allPiles, focusMinutes, focusCount, todayFocusSessions,
        todayDiary, standaloneProjects, standaloneHabits,
        todayThoughts,
        goals, goalColorMap, allTabsMemo, selectedActions,
        allCheckInLogs, focusDisplay, focusDailyData, focusEmaDailyData, moodDailyData, streamDailyData, lifeTextureData, lifeTextureDetailedData, goalBoardsMap,
        getGoalStats, getActiveActions,
        handleFullRefresh, loadFocusStats, loadFocusHistory, loadStreamData,
        loadAllPilesForPicker, handleTogglePilePin,
        loadLinkedThoughts, loadPinnedPiles, loadSelectedDiary, loadTodayThoughts,
    } = useDaseinData({ plans, habitLogs, habitMoods, selectedDate, todayStr, isCheckedToday, onRefresh });

    // ---- 潮汐流预计算（必须在 useDaseinHandlers 之前，因 handleCapsuleCapture 依赖 timedActions）----
    const { timedActions, untimedActions } = useMemo(() => ({
        timedActions: selectedActions.filter(a => a.start_time),
        untimedActions: selectedActions.filter(a => !a.start_time),
    }), [selectedActions]);

    // =============================================
    // 事件处理（来自 useDaseinHandlers Hook）
    // =============================================
    const {
        todayMoments, loadTodayMoments,
        handleViewMoment, handleCapsuleCapture, handleMomentRecord,
        actionThoughtsMap, loadActionThoughts, handleThoughtPress,
        showFocusTimer, durationPickerVisible, pendingCheckIn, setPendingCheckIn,
        handleStartFocus, handleCloseFocusTimer, handleFocusComplete,
        handleCheckIn, handleCancelCheckIn, handleEnergyFill,
        handleDurationClose, handleDurationComplete,
        handleDiaryPress,
    } = useDaseinHandlers({
        navigation,
        selectedDate,
        todayStr,
        timedActions,
        exploreTimeMins,
        habitLogs,
        todayDiary,
        onCheckIn,
        onRefresh,
        loadFocusStats,
        loadFocusHistory,
        loadSelectedDiary,
    });

    // ---- UI 状态 ----
    const [selectedGroupTab, setSelectedGroupTab] = useState(0);
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');
    const [scrollEnabled, setScrollEnabled] = useState(true);
    const [isDaseinView, setIsDaseinView] = useState(false);
    const handleToggleDaseinView = useCallback(() => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setIsDaseinView(v => !v);
    }, []);

    // ── 纹理标记 · 悬浮预览卡片 ──
    const [texturePreview, setTexturePreview] = useState(null);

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

    // ── 动态状态机：探索模式下的标题标签 ──
    const exploreLabel = useMemo(() => {
        // SKILL L198: 未探索 OR 探索日期===今天 → 均显示「当下」
        if (exploreTimeMins === null) return null;
        if (selectedDate === todayStr) return null;  // 今天探索：仍是「当下」
        
        const d = new Date(selectedDate + 'T00:00:00');
        const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
        const m = d.getMonth() + 1;
        const day = d.getDate();
        const w = weekdays[d.getDay()];
        return `${m}月${day}日 周${w}`;
    }, [selectedDate, todayStr, exploreTimeMins]);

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
                goalTitle: tab.title || tab.goalData?.title || '',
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



                {/* ====== 卡片 1: 纯粹的河流画（无标题、无装饰） ====== */}
                <DaseinGlassCard ac={ac} style={{ marginBottom: 16 }}>
                    <View style={{ paddingTop: 8, paddingBottom: 4 }}>
                        <TimeRiver
                            weekNav
                            selectedDate={selectedDate}
                            streamData={streamDailyData}
                            focusDailyData={focusDailyData}
                            moodDailyData={moodDailyData}
                            lifeTextureData={lifeTextureData}
                            textureDetailedData={lifeTextureDetailedData}
                            height={120}
                            timeProgress={isSelectedToday ? timeProgress : null}
                            onDayPress={(dateStr) => setSelectedDate(dateStr)}
                            onPress={() => navigation.push('EnergyArcDetail', {
                                streamDailyData,
                                focusDailyData,
                                focusEmaDailyData,
                                moodDailyData,
                                lifeTextureData,
                                lifeTextureDetailedData,
                            })}
                            onScrollLock={wrappedScrollLock}
                            onExploreTime={setExploreTimeMins}
                            onPearlPress={(pearl) => {
                                if (!pearl?.id) return;
                                navigation?.navigate('BioDetail', {
                                    bioItem: { id: pearl.id, title: pearl.title, date: pearl.date, source: pearl.source },
                                    onSave: null,
                                    onDelete: null,
                                });
                            }}
                            onTexturePress={async (date, type) => {
                                const data = await getThoughtsAndDiariesByDate(date);
                                if (data.thoughts.length > 0 || data.diaries.length > 0) {
                                    setTexturePreview({ date, ...data });
                                }
                            }}
                        />
                    </View>
                </DaseinGlassCard>

                {/* ── 纹理标记 · 悬浮预览卡片 ── */}
                {texturePreview && (
                    <Bounceable
                       
                        onPress={() => setTexturePreview(null)}
                        style={{
                            backgroundColor: '#FEFEFE',
                            borderRadius: 20,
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
                            <Text style={{ fontSize: 13, fontWeight: '600', color: '#8E8E93' }}>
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
                                            style={{ fontSize: 15, color: '#1C1C1E', flex: 1 }}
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
                                            backgroundColor: '#8E8E93',
                                            marginRight: 8,
                                        }} />
                                        <Text
                                            numberOfLines={1}
                                            style={{ fontSize: 15, color: '#1C1C1E', flex: 1 }}
                                        >
                                            {d.title || '无题日记'}
                                        </Text>
                                    </Bounceable>
                                ))}
                            </View>
                        )}
                    </Bounceable>
                )}

                {/* ====== 当下存在（潮汐行动流）— 直接流在页面上，无画框 ====== */}
                <View style={{ paddingTop: 16, paddingBottom: 16 }}>
                    <TidalFlowSection
                        selectedActions={selectedActions}
                        timedActions={timedActions}
                        untimedActions={untimedActions}
                        selectedDate={selectedDate}
                        todayStr={todayStr}
                        nowStr={nowStr}
                        exploreTimeMins={exploreTimeMins}
                        exploreLabel={exploreLabel}
                        todayDiary={todayDiary}
                        todayThoughts={todayThoughts}
                        diaryHintText={diaryHintText}
                        isSelectedToday={isSelectedToday}
                        actionThoughtsMap={actionThoughtsMap}

                        onOpenPlanDetail={onOpenPlanDetail}
                        onEnergyFill={handleEnergyFill}
                        calcDuration={calcDuration}
                        onScrollLock={wrappedScrollLock}
                        onCancelCheckIn={handleCancelCheckIn}
                        onDiaryPress={handleDiaryPress}
                        onDiarySaved={() => { loadSelectedDiary(); loadTodayThoughts(); }}
                        onThoughtSaved={() => loadTodayThoughts()}
                        onThoughtPress={handleThoughtPress}
                        onMomentRecord={handleMomentRecord}
                        onStartFocus={handleStartFocus}
                        onAdd={onAdd}
                        onPileSettings={handlePileSettings}
                        isDaseinView={isDaseinView}
                        onToggleDaseinView={handleToggleDaseinView}
                        onNavigatePlanning={() => navigation.navigate('PlanPanorama')}
                        onTimeProgressChange={setTimeProgress}
                        renderAction={renderAction}
                        ac={ac}
                        todayMoments={todayMoments}
                        onViewMoment={handleViewMoment}
                        onCapsuleCapture={handleCapsuleCapture}
                    />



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

            {/* 日记已直接由 navigation.navigate('BioDetail') 从底部弹出，无需额外 overlay */}

        </View>
    );
};

export default DaseinView;
