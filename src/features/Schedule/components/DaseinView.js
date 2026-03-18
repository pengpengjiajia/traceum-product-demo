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
 * ═══════════════════════════════════════════
 * 当下 · 操作逻辑
 * ═══════════════════════════════════════════
 *
 * 【打卡流】
 *   右滑 → 聚光灯展开（灵魂色 shadow glow）→ 显示分钟数
 *   → 释放 → 打卡成功 + 保存专注时长
 *   → 情绪选择器淡入（4 秒后自动消失）
 *   → 聚光灯原地淡出（opacity → 0，非宽度缩回）
 *
 * 【打卡后状态】
 *   标题划线(line-through) + 时间轴圆点变绿 + 时间指针继续显示
 *   无 ✅ 图标（极简）
 *
 * 【取消打卡流】
 *   长按已打卡行（400ms）→ 触感 → 聚光灯重新淡入（opacity → 1）
 *   → 左滑超过 60px → 触感 → 释放 → 取消打卡
 *   → 松开不滑 → 聚光灯再淡出，不取消
 *
 * 【已打卡行再拉动】
 *   不触发 toggle（避免取消旧记录），直接追加 focus_session
 *
 * 【时间指针】
 *   nowStr 每 60 秒自动刷新 → 指针实时移动
 *   打卡后指针仍然显示（不因打卡消失）
 *
 * 【isPast 判断】
 *   基于 end_time（或 start_time + planned_minutes），行动结束才算过去
 *   当前行动不降低亮度
 *
 * 【存储映射】
 *   打卡：habit_logs(INSERT) + focus_sessions(INSERT, mode='checkin')
 *   情绪：habit_logs.mood(UPDATE)
 *   取消：habit_logs(DELETE) + focus_sessions(DELETE WHERE mode='checkin')
 *   再拉动：focus_sessions(INSERT 追加，不删旧)
 *
 * 【手势交互详见】→ useEnergySwipe.js
 * ═══════════════════════════════════════════
 */

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
    View, Text, ScrollView,
    Dimensions, Animated, Easing, TouchableOpacity
} from 'react-native';
import styles, { tidalStyles, panoramaEntryStyles } from './DaseinView.styles';
import FocusTimer from './FocusTimer';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import GlassCard from '@shared/components/ui/GlassCard';
import ProgressRing from '@shared/components/ui/ProgressRing';

import { saveDiaryToThoughtsPile, saveFocusSession } from '@shared/database';
import useEnergySwipe from '../hooks/useEnergySwipe';
import TimeRiver from '@shared/components/charts/TimeRiver';
import WhiteboardPreview from '@features/Thought/components/WhiteboardPreview';


import WeekStrip from './WeekStrip';
import { getSoulAttribute } from '@shared/theme/constants';
import DailyShape from '@shared/components/charts/DailyShape';
import GraphOverlay from './GraphOverlay';
import SettingsOverlay from './SettingsOverlay';
import DurationPickerModal from './DurationPickerModal';

import LinkedThoughtsSection from './LinkedThoughtsSection';

import useDaseinData from '../hooks/useDaseinData';
import Bounceable from '@shared/components/ui/Bounceable';
import { useFocusEffect } from '@react-navigation/native';
import { useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';
import GlassAddButton from '@shared/components/ui/GlassAddButton';

const MOOD_OPTIONS = [
    { value: 1, emoji: '😣', label: '吃力' },
    { value: 2, emoji: '😐', label: '一般' },
    { value: 3, emoji: '😊', label: '顺畅' },
    { value: 4, emoji: '🔥', label: '超棒' },
];

const ActionRow = React.memo(({ action, onPress, onCheckIn, calcDuration, selectedDate, onEnergyFill, onScrollLock, onCancelCheckIn }) => {
    const checked = action._isChecked;
    const color = action._soul?.color || '#007AFF';
    const hasTime = action.start_time;
    const duration = calcDuration(action.start_time, action.end_time);
    const tagLabel = action._contextText || '';

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    return (
        <View style={styles.actionRow}>
            <View onLayout={onRowLayout} style={[styles.actionRowBounceable, { overflow: 'visible' }]} {...panHandlers}>
                <View style={styles.rowCenter}>
                    <View style={styles.timeCol}>
                        {hasTime ? (
                            <>
                                <Text style={styles.timeText}>{action.start_time}</Text>
                                {duration && <Text style={styles.durationText}>{duration}</Text>}
                            </>
                        ) : (
                            <Text style={styles.timeDot}>·</Text>
                        )}
                    </View>
                    <View style={[styles.bar, { backgroundColor: color }]} />
                    <View style={[styles.actionBody, { zIndex: 2 }]}>
                        <Text style={[styles.actionTitle, checked && styles.actionTitleDone]} numberOfLines={1}>
                            {action.title}
                        </Text>
                        {tagLabel ? (
                            <View style={[styles.tag, { borderColor: color + '60' }]}>
                                <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>{tagLabel}</Text>
                            </View>
                        ) : null}
                    </View>
                    {/* ★ 能量条填充层 — 打破边界的舞台光 */}
                    <Animated.View style={[
                        styles.energyFillBase,
                        { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                          shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.55, shadowRadius: 20, elevation: 8 },
                    ]} />
                    {isDragging && displayMinutes > 0 && (
                        <View style={styles.minutesOverlay}>
                            <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                        </View>
                    )}

                </View>
            </View>
            {showMoodPicker && (
                <Animated.View style={[styles.moodPickerRow, { opacity: moodFade }]}>
                    {MOOD_OPTIONS.map(m => (
                        <Bounceable key={m.value} onPress={() => handleMoodSelect(m.value)} scaleTo={0.85} style={styles.moodBtn}>
                            <Text style={styles.moodEmoji}>{m.emoji}</Text>
                        </Bounceable>
                    ))}
                </Animated.View>
            )}
        </View>
    );
});

// =============================================
// TidalEnergyRow — 潮汐流行动行（时间轴 + 能量条）
// 使用 useEnergySwipe Hook 消除与 ActionRow 的代码重复
// =============================================
const TidalEnergyRow = React.memo(({
    action, isPast, isCurrent, showTimelineTop, showTimelineBottom,
    onPress, onEnergyFill, calcDuration, selectedDate, onScrollLock, onCancelCheckIn,
    nowStr, diaryHintText, diaryPreview, onDiaryPress,
}) => {
    const color = action._soul?.color || '#007AFF';
    const checked = action._isChecked;
    const duration = calcDuration(action.start_time, action.end_time);

    const {
        fillWidth, fillOpacity, isDragging, displayMinutes,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    } = useEnergySwipe({ action, checked, selectedDate, onEnergyFill, onPress, onScrollLock, onCancelCheckIn });

    // ── 当前行动进度（用于定位"现在"标记线）──
    const nowProgress = useMemo(() => {
        if (!isCurrent || !nowStr || !action.start_time) return null;
        const [sh, sm] = action.start_time.split(':').map(Number);
        const [nh, nm] = nowStr.split(':').map(Number);
        const startMins = sh * 60 + sm;
        const nowMins = nh * 60 + nm;
        const elapsed = nowMins - startMins;
        let total = 0;
        if (action.end_time) {
            const [eh, em] = action.end_time.split(':').map(Number);
            total = (eh * 60 + em) - startMins;
        } else if (action.planned_minutes > 0) {
            total = action.planned_minutes;
        }
        if (total <= 0) return 0.5;
        return Math.min(Math.max(elapsed / total, 0.1), 0.95);
    }, [isCurrent, nowStr, action.start_time, action.end_time, action.planned_minutes]);

    return (
        <View style={(isPast && !isCurrent) ? styles.pastOpacity : undefined}>
            <View
                style={[
                    styles.actionRow,
                    { position: 'relative', overflow: 'visible', borderRadius: 14 },
                    // ┃ 投射层呼吸（§3.4 ❶）—— 当前行动微微发光，「这一刻你在这里」
                    isCurrent && !checked && {
                        backgroundColor: color + '08',
                        shadowColor: color,
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: 0.12,
                        shadowRadius: 12,
                        elevation: 2,
                    },
                ]}
                onLayout={onRowLayout}
                {...panHandlers}
            >
                {/* 时间轴线（左侧） */}
                <View style={tidalStyles.timelineCol}>
                    {showTimelineTop ? <View style={tidalStyles.timelineLineTop} /> : <View style={styles.flexSpacer} />}
                    {isCurrent && !checked ? (
                        <View style={tidalStyles.nowDotGlowOuter}>
                            <View style={tidalStyles.nowDotGlowInner} />
                        </View>
                    ) : (
                        <View style={[tidalStyles.timelineDot, checked && {
                            backgroundColor: '#34C759',
                            shadowColor: '#34C759',
                            shadowOffset: { width: 0, height: 0 },
                            shadowOpacity: 0.5,
                            shadowRadius: 6,
                            elevation: 3,
                        }]} />
                    )}
                    {showTimelineBottom ? <View style={tidalStyles.timelineLineBottom} /> : <View style={styles.flexSpacer} />}
                </View>

                {/* 时间文字 */}
                <View style={styles.timeCol}>
                    <Text style={styles.timeText}>{action.start_time}</Text>
                    {duration && <Text style={styles.durationText}>{duration}</Text>}
                </View>

                {/* 灵魂线 */}
                <View style={[styles.bar, { backgroundColor: color }]} />

                {/* 内容 */}
                <View style={[styles.actionBody, { zIndex: 2 }]}>
                    <Text style={[styles.actionTitle, checked && styles.actionTitleDone]} numberOfLines={1}>
                        {action.title}
                    </Text>
                    {action._contextText ? (
                        <View style={[styles.tag, { borderColor: color + '30', backgroundColor: color + '12' }]}>
                            <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>{action._contextText}</Text>
                        </View>
                    ) : null}
                </View>

                {/* ★ 能量条填充层 — 打破边界的舞台光 */}
                <Animated.View style={[
                    styles.energyFillBase,
                    { width: fillWidth, opacity: fillOpacity, backgroundColor: color + '18',
                      shadowColor: color, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.55, shadowRadius: 20, elevation: 8 },
                ]} />

                {/* 拖拽时显示分钟数 */}
                {isDragging && displayMinutes > 0 && (
                    <View style={styles.minutesOverlay}>
                        <Text style={[styles.minutesText, { color }]}>{displayMinutes}m</Text>
                    </View>
                )}


                {/* ── 时钟指针：进度线 + 日记入口 ── */}
                {isCurrent && !isDragging && nowProgress !== null && (
                    <View
                        style={[tidalStyles.nowOverlayRow, { top: `${Math.round(nowProgress * 100)}%`, zIndex: 10 }]}
                        pointerEvents="box-none"
                    >
                        <View style={tidalStyles.nowOverlayAnchor} />
                        <View style={tidalStyles.nowOverlayLine} />
                        <TouchableOpacity onPress={onDiaryPress} activeOpacity={0.7} style={tidalStyles.nowPill}>
                            <Text style={tidalStyles.nowPillTime}>{nowStr}</Text>
                            <View style={tidalStyles.nowPillDivider} />
                            <Ionicons name="pencil-outline" size={10} color="#007AFF" />
                            <Text
                                style={diaryPreview ? tidalStyles.nowPillDiaryText : tidalStyles.nowPillDiaryHint}
                                numberOfLines={1}
                            >
                                {diaryPreview || diaryHintText}
                            </Text>
                            <Ionicons name="chevron-forward" size={10} color="rgba(0,122,255,0.4)" />
                        </TouchableOpacity>
                    </View>
                )}
            </View>
            {showMoodPicker && (
                <Animated.View style={[styles.moodPickerRow, { opacity: moodFade }]}>
                    {MOOD_OPTIONS.map(m => (
                        <Bounceable key={m.value} onPress={() => handleMoodSelect(m.value)} scaleTo={0.85} style={styles.moodBtn}>
                            <Text style={styles.moodEmoji}>{m.emoji}</Text>
                        </Bounceable>
                    ))}
                </Animated.View>
            )}
        </View>
    );
});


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

    // ── 能量条拖拽时锁定滚动 ──
    const handleScrollLock = useCallback((locked) => {
        setScrollEnabled(!locked);
    }, []);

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

    // ---- 仪表盘预计算（避免 JSX 内 .filter/.reduce）----
    const checkedCount = useMemo(
        () => selectedActions.filter(a => isCheckedToday(a.id)).length,
        [selectedActions, isCheckedToday]
    );
    const thoughtCount = useMemo(
        () => linkedThoughts.reduce((sum, g) => sum + g.thoughts.length, 0),
        [linkedThoughts]
    );

    // ---- 晨曦语句：让首屏开口说话 ----
    const dawnSentence = useMemo(() => {
        const hour = new Date().getHours();

        // 昨天的日期
        const yesterdayD = new Date(todayStr + 'T00:00:00');
        yesterdayD.setDate(yesterdayD.getDate() - 1);
        const yesterdayStr = yesterdayD.toISOString().slice(0, 10);

        // 从 streamDailyData 提取昨天/今天的数据
        const yesterdayStream = streamDailyData.filter(r => r.date === yesterdayStr);
        const yesterdaySorted = [...yesterdayStream].sort((a, b) => b.minutes - a.minutes);
        const totalYesterday = yesterdaySorted.reduce((s, r) => s + r.minutes, 0);
        const todayStream = streamDailyData.filter(r => r.date === todayStr);
        const todayColorCount = new Set(todayStream.map(r => r.colorType)).size;

        const colorLabel = (ct) => getSoulAttribute(ct)?.label || ct;
        const fmtMin = (m) => {
            if (m >= 60) {
                const h = Math.floor(m / 60);
                const r = Math.round(m % 60);
                return r > 0 ? `${h}h${r}m` : `${h}h`;
            }
            return `${Math.round(m)}m`;
        };

        // 早晨（6-12）：聚焦昨天
        if (hour >= 6 && hour < 12) {
            // 周日早晨特别版：周回顾
            const todayDate = new Date(todayStr + 'T00:00:00');
            if (todayDate.getDay() === 0) {
                // 计算本周数据（过去 7 天）
                const weekStart = new Date(todayDate);
                weekStart.setDate(weekStart.getDate() - 6);
                const weekStartStr = weekStart.toISOString().slice(0, 10);
                const weekStream = streamDailyData.filter(r => r.date >= weekStartStr && r.date <= todayStr);
                const weekTotal = weekStream.reduce((s, r) => s + r.minutes, 0);
                const weekColors = new Set(weekStream.map(r => r.colorType)).size;
                if (weekTotal > 0) {
                    return `这一周，河流流过了 ${weekColors} 种颜色，共 ${fmtMin(weekTotal)}。`;
                }
                return '这一周很安静。安静的周也是完整的周。';
            }

            if (yesterdaySorted.length >= 2 && totalYesterday > 0) {
                const top2 = yesterdaySorted.slice(0, 2);
                return `昨天，你在${top2.map(r => colorLabel(r.colorType)).join('和')}中度过了最浓的 ${fmtMin(totalYesterday)}。`;
            }
            if (yesterdaySorted.length === 1 && totalYesterday > 0) {
                return `昨天，${colorLabel(yesterdaySorted[0].colorType)}陪了你 ${fmtMin(totalYesterday)}。`;
            }
            return '新的一天。空白也是一种形状。';
        }

        // 下午（12-18）：聚焦今天进度
        if (hour >= 12 && hour < 18) {
            const total = selectedActions.length;
            if (total > 0 && checkedCount > 0) {
                return `今天已经 ${checkedCount}/${total}。河流在流动。`;
            }
            if (total > 0) {
                return `今天有 ${total} 件事。不急，它们在那里。`;
            }
            return '下午好。今天很安静。';
        }

        // 黄昏（20-24）：峰值回顾（§3.4 ❹ Kahneman 峰终定律）
        if (hour >= 20) {
            // 找今天 mood 最高的行动
            const todayActions = selectedActions.filter(a => isCheckedToday(a.id));
            if (todayActions.length > 0) {
                const moods = ['', '😣', '😐', '😊', '🔥'];
                // 优先找有 mood 记录的
                const withMood = todayActions.filter(a => a._lastMood && a._lastMood > 0);
                if (withMood.length > 0) {
                    const peak = withMood.sort((a, b) => (b._lastMood || 0) - (a._lastMood || 0))[0];
                    return `今天最浓的时刻：${peak.title} · ${moods[peak._lastMood] || ''}`;
                }
            }
        }

        // 晚上（18-24, 0-6）：聚焦河流
        if (todayColorCount >= 2) {
            return `今天的河流，流过了 ${todayColorCount} 种颜色。`;
        }
        if (checkedCount > 0) {
            return `今天做了 ${checkedCount} 件事。今天的形状，正在慢慢长出来。`;
        }
        return '今天很安静。安静也是一种形状。';
    }, [streamDailyData, selectedActions, checkedCount, todayStr, isCheckedToday]);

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
    const [pendingCheckIn, setPendingCheckIn] = useState(null);

    const handleCheckIn = useCallback(async (actionId) => {
        const result = await onCheckIn(actionId, selectedDate);
        // 能量条模式下不再弹窗，但保留 handleCheckIn 用于兼容
        loadFocusStats();
    }, [onCheckIn, selectedDate, loadFocusStats]);

    // ── 取消打卡（点击 ✅ 触发）──
    const handleCancelCheckIn = useCallback(async (action) => {
        await onCheckIn(action.id, selectedDate); // handleCheckIn 内部有 isChecked 分支，会执行 removeHabitLog
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory]);

    // ── 能量条：拖拽释放时直接保存 FocusSession + 打卡 ──
    const handleEnergyFill = useCallback(async (actionId, minutes) => {
        const dateStr = selectedDate || new Date().toISOString().split('T')[0];
        // 如果尚未打卡 → 先打卡；已打卡则跳过 toggle（避免取消旧记录）
        const isAlreadyChecked = habitLogs[actionId]?.has(dateStr);
        if (!isAlreadyChecked) {
            await onCheckIn(actionId, dateStr);
        }
        // 追加保存专注时长
        await saveFocusSession(actionId, minutes * 60, null, 'checkin', null, dateStr);
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory, habitLogs]);

    // ── 日记入口：统一导航回调 ──
    const handleDiaryPress = useCallback(() => {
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
    }, [todayDiary, selectedDate, dateHeader, navigation, loadSelectedDiary, onRefresh]);

    // ── 日记提示语（呼吸式，§3.4 ❸ 邀请层）──
    const diaryHintText = useMemo(() => {
        const hour = new Date().getHours();
        // 沉默的一天（无打卡）→ 开放的邀请，没有预设
        if (checkedCount === 0 && focusMinutes === 0) return '今天从什么开始';
        // 深度沉浸后 → 不问做了什么，问下面还有什么
        if (focusMinutes >= 180) return '沉浸之后，浮现了什么';
        // 晚间 → 轻柔的回顾邀请
        if (hour >= 20) return '今天，有什么想留下的';
        // 做了很多 → 从行动中邀请涌现
        if (checkedCount >= 3) return '做了这么多，有什么浮上来';
        // 默认
        return '记录此刻';
    }, [checkedCount, focusMinutes]);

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
                        <GlassAddButton onPress={onAdd} size={32} />
                    </View>
                </View>

                {/* ====== 晨曦区域（一日之形 + 语句） ====== */}
                <View style={styles.dawnRow}>
                    <DailyShape actions={selectedActions} size={40} />
                    {dawnSentence ? (
                        <Text style={styles.dawnSentence} numberOfLines={2}>{dawnSentence}</Text>
                    ) : null}
                </View>

                {/* ====== 周历条 ====== */}
                <WeekStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} weekOffset={weekOffset} onWeekChange={setWeekOffset} onScrollLock={(locked) => setScrollEnabled(!locked)} />

                {/* ====== 时间河流（全宽） ====== */}
                <TimeRiver
                    streamData={streamDailyData}
                    focusDailyData={focusDailyData}
                    moodDailyData={moodDailyData}
                    lifeTextureData={lifeTextureData}
                    compact
                    days={14}
                    height={90}
                    onDayPress={(dateStr) => setSelectedDate(dateStr)}
                    onPress={() => navigation?.navigate('EnergyArcDetail', { focusDailyData, focusEmaDailyData, moodDailyData })}
                    onStatPress={(type) => {
                        if (type === 'focus') handleStartFocus();
                        else if (type === 'action') onSwitchToAction?.();
                    }}
                />

                {/* ====== 灵犠 — 沉默的模式发现 ====== */}
                {lingxiText && lingxiVisible && (
                    <Animated.View
                        style={{
                            opacity: lingxiFade,
                            paddingHorizontal: 20,
                            paddingVertical: 4,
                        }}
                    >
                        <TouchableOpacity
                            activeOpacity={0.6}
                            onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                Animated.timing(lingxiFade, {
                                    toValue: 0, duration: 400, useNativeDriver: true,
                                }).start(() => setLingxiVisible(false));
                            }}
                        >
                            <Text
                                numberOfLines={2}
                                style={{
                                    fontSize: 11,
                                    color: '#AEAEB2',
                                    fontStyle: 'italic',
                                    lineHeight: 16,
                                    textAlign: 'center',
                                }}
                            >
                                {lingxiText.text}
                            </Text>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {/* ====== 强化的 Section Header: 当下 ====== */}
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>当下</Text>
                    <TouchableOpacity
                        onPress={handleStartFocus}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        activeOpacity={0.5}
                        style={{
                            width: 34, height: 34, borderRadius: 17,
                            borderWidth: 1.5,
                            borderColor: 'rgba(0,0,0,0.08)',
                            justifyContent: 'center', alignItems: 'center',
                        }}
                    >
                        <Ionicons name="hourglass-outline" size={17} color="#9CA3AF" />
                    </TouchableOpacity>
                </View>

                {/* ====== 潮汐流 (Tidal Flow) ====== */}
                <View>
                    <View style={{ marginBottom: 6 }}>
                        {selectedActions.length > 0 ? (() => {
                            // Split into timed & untimed
                            const timed = timedActions;
                            const untimed = untimedActions;

                            // Current time string "HH:mm" — 使用 state 中每分钟更新的 nowStr
                            const isToday = selectedDate === todayStr;

                            // Determine current action index (the action whose time range includes "now")
                            let currentIdx = -1;
                            if (isToday && timed.length > 0) {
                                // Find the last action that started before or at now
                                for (let i = timed.length - 1; i >= 0; i--) {
                                    if (timed[i].start_time <= nowStr) {
                                        currentIdx = i;
                                        break;
                                    }
                                }
                            }

                            const timedElements = [];

                            timed.forEach((a, i) => {
                                // isPast: 基于 end_time 判断（行动结束才算过去）
                                const isPast = isToday && (() => {
                                    if (a.end_time) return a.end_time <= nowStr;
                                    if (a.planned_minutes > 0 && a.start_time) {
                                        const [sh, sm] = a.start_time.split(':').map(Number);
                                        const endMins = sh * 60 + sm + a.planned_minutes;
                                        const [nh, nm] = nowStr.split(':').map(Number);
                                        return endMins <= nh * 60 + nm;
                                    }
                                    return a.start_time < nowStr && i !== currentIdx;
                                })();
                                const isCurrent = isToday && i === currentIdx;
                                const showTop = i > 0;
                                const showBottom = i < timed.length - 1;
                                const diaryPreview = isCurrent ? todayDiary?.content?.replace(/<[^>]*>/g, '').trim().substring(0, 30) : undefined;
                                timedElements.push(
                                    <TidalEnergyRow
                                        key={a.id}
                                        action={a}
                                        isPast={isPast}
                                        isCurrent={isCurrent}
                                        showTimelineTop={showTop}
                                        showTimelineBottom={showBottom}
                                        onPress={onOpenPlanDetail}
                                        onEnergyFill={handleEnergyFill}
                                        calcDuration={calcDuration}
                                        selectedDate={selectedDate}
                                        onScrollLock={handleScrollLock}
                                        onCancelCheckIn={handleCancelCheckIn}
                                        nowStr={isCurrent ? nowStr : undefined}
                                        diaryHintText={isCurrent ? diaryHintText : undefined}
                                        diaryPreview={diaryPreview}
                                        onDiaryPress={isCurrent ? handleDiaryPress : undefined}
                                    />
                                );
                            });

                            // 今日无定时行动时，显示日记入口
                            const showStandaloneDiary = isToday && currentIdx === -1;

                            return (
                                <>
                                    {/* 有时间的行动（潮汐流） */}
                                    {timedElements}

                                    {/* 今日无定时行动 or 全是未来行动时，独立显示日记入口 */}
                                    {showStandaloneDiary && (() => {
                                        const diaryPreview = todayDiary?.content?.replace(/<[^>]*>/g, '').trim().substring(0, 40);
                                        return (
                                            <View style={tidalStyles.diaryTimelineRow}>
                                                <View style={tidalStyles.timelineCol}>
                                                    <View style={{ flex: 1 }} />
                                                    <View style={tidalStyles.nowDotGlowOuter}>
                                                        <View style={tidalStyles.nowDotGlowInner} />
                                                    </View>
                                                    <View style={timed.length > 0 || untimed.length > 0 ? tidalStyles.timelineLineBottom : { flex: 1 }} />
                                                </View>
                                                
                                                <View style={tidalStyles.diaryStandaloneRow}>
                                                    <TouchableOpacity 
                                                        onPress={handleDiaryPress} 
                                                        activeOpacity={0.7}
                                                        style={tidalStyles.nowPill}
                                                    >
                                                        <Text style={tidalStyles.nowPillTime}>{nowStr}</Text>
                                                        <View style={tidalStyles.nowPillDivider} />
                                                        <Ionicons name="pencil-outline" size={10} color="#007AFF" />
                                                        <Text
                                                            style={diaryPreview ? tidalStyles.nowPillDiaryText : tidalStyles.nowPillDiaryHint}
                                                            numberOfLines={1}
                                                        >
                                                            {diaryPreview || diaryHintText}
                                                        </Text>
                                                        <Ionicons name="chevron-forward" size={10} color="rgba(0,122,255,0.4)" />
                                                    </TouchableOpacity>
                                                </View>
                                            </View>
                                        );
                                    })()}

                                    {/* 无时间行动（随时可做） */}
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
                            <View style={styles.emptyCard}>
                                <View style={styles.emptyIconWrap}>
                                    <Ionicons name="planet-outline" size={32} color="#A1A1AA" />
                                </View>
                                <Text style={styles.emptyTitle}>今日无事，好好休息</Text>
                                <Text style={styles.emptySubtitle}>从一件小事开始。一棵树也是从一颗种子长出来的。</Text>
                                <Bounceable onPress={onAdd} scaleTo={0.95} style={styles.emptyCtaBtn}>
                                    <Text style={styles.emptyCtaText}>+ 安排行动</Text>
                                </Bounceable>
                                {/* 空状态也显示日记入口 */}
                                {isSelectedToday && (
                                    <TouchableOpacity
                                        onPress={handleDiaryPress}
                                        activeOpacity={0.6}
                                        style={tidalStyles.emptyDiaryRow}
                                    >
                                        <Ionicons name="pencil-outline" size={13} color="#007AFF" />
                                        <Text style={tidalStyles.nowDiaryHint}>{diaryHintText}</Text>
                                        <Ionicons name="chevron-forward" size={12} color="#007AFF" />
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                    </View>
                </View>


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

        </View>
    );
};

export default DaseinView;
