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
 * 3. 当下行动列表（当前行动放大）
 * 4. 时间河流（EMA 趋势线 + 灵魂色柱）
 * 5. 今日日记（情境感知提示语）
 * 6. 最近沉思
 * 7. 目标全景
 * 
 * 视觉风格：浅色毛玻璃（Light Glassmorphism）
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
import { BlurView } from 'expo-blur';
import GlassCard from '@shared/components/ui/GlassCard';
import ProgressRing from '@shared/components/ui/ProgressRing';

import { saveDiaryToThoughtsPile, updateHabitMood, saveFocusSession, getOrCreateGoalBoard } from '@shared/database';
import TimeRiver from '@shared/components/charts/TimeRiver';
import WhiteboardPreview from '@features/Thought/components/WhiteboardPreview';
import { getSoulAttribute } from '@shared/theme/constants';
import { calculateStreak } from '../utils/actionHelpers';
import WeekStrip from './WeekStrip';
import GraphOverlay from './GraphOverlay';
import SettingsOverlay from './SettingsOverlay';
import DurationPickerModal from './DurationPickerModal';

import LinkedThoughtsSection from './LinkedThoughtsSection';

import useDaseinData from '../hooks/useDaseinData';
import Bounceable from '@shared/components/ui/Bounceable';
import { useFocusEffect } from '@react-navigation/native';
import { useTabBarVisibility } from '@shared/context/TabBarVisibilityContext';
import GlassAddButton from '@shared/components/ui/GlassAddButton';

// =============================================
// 性能优化：行动/目标/独立项 提升为 React.memo 组件
// 避免 DaseinView 任意 state 变化时全部子项重渲染
// =============================================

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

    // ── Animated 驱动（零重渲染） ──
    const fillWidth = useRef(new Animated.Value(0)).current;
    const rowWidth = useRef(0);
    const startX = useRef(0);
    const wasDrag = useRef(false);
    const lastTickMin = useRef(0);
    const currentMinutes = useRef(0);

    const [displayMinutes, setDisplayMinutes] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const maxMinutes = useMemo(() => {
        if (action.planned_minutes && action.planned_minutes > 0) return action.planned_minutes;
        if (action.start_time && action.end_time) {
            const [sh, sm] = action.start_time.split(':').map(Number);
            const [eh, em] = action.end_time.split(':').map(Number);
            const d = (eh * 60 + em) - (sh * 60 + sm);
            if (d > 0) return d;
        }
        return 60;
    }, [action.planned_minutes, action.start_time, action.end_time]);

    // ── 情绪选择器 ──
    const [showMoodPicker, setShowMoodPicker] = useState(false);
    const moodFade = useRef(new Animated.Value(0)).current;
    const moodTimer = useRef(null);
    useEffect(() => () => { if (moodTimer.current) clearTimeout(moodTimer.current); }, []);

    const handleMoodSelect = useCallback(async (mood) => {
        if (moodTimer.current) clearTimeout(moodTimer.current);
        const dateStr = selectedDate || new Date().toISOString().split('T')[0];
        await updateHabitMood(action.id, dateStr, mood);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Animated.timing(moodFade, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setShowMoodPicker(false));
    }, [action.id, selectedDate, moodFade]);

    const THRESHOLD = 10;
    const panHandlers = useMemo(() => ({
        onStartShouldSetResponder: () => true,
        onStartShouldSetResponderCapture: () => false,
        onMoveShouldSetResponder: () => true,
        onMoveShouldSetResponderCapture: (evt) => {
            const dx = Math.abs(evt.nativeEvent.pageX - startX.current);
            return dx > THRESHOLD;
        },
        onResponderGrant: (evt) => {
            startX.current = evt.nativeEvent.pageX;
            wasDrag.current = false;
            lastTickMin.current = 0;
            currentMinutes.current = 0;
        },
        onResponderMove: (evt) => {
            const dx = evt.nativeEvent.pageX - startX.current;
            if (Math.abs(dx) > THRESHOLD && rowWidth.current > 0) {
                if (!wasDrag.current) {
                    wasDrag.current = true;
                    setIsDragging(true);
                    onScrollLock?.(true);
                }
                if (dx > 0) {
                    // 向右拖→填充能量
                    const ratio = Math.min(1, dx / rowWidth.current);
                    const mins = Math.max(1, Math.round(ratio * maxMinutes));
                    fillWidth.setValue(ratio * rowWidth.current);
                    currentMinutes.current = mins;
                    currentRatio.current = ratio;
                    const tick5 = Math.floor(mins / 5);
                    if (tick5 !== lastTickMin.current) {
                        lastTickMin.current = tick5;
                        setDisplayMinutes(mins);
                        Haptics.selectionAsync();
                    }
                } else if (checked) {
                    // 已打卡向左拖→缩回（取消预览）
                    const ratio = Math.max(0, 1 + dx / rowWidth.current);
                    fillWidth.setValue(ratio * rowWidth.current);
                    currentRatio.current = ratio;
                    currentMinutes.current = 0; // 标记为取消模式
                    if (ratio < 0.1 && lastTickMin.current !== -1) {
                        lastTickMin.current = -1;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    } else if (ratio >= 0.1 && lastTickMin.current === -1) {
                        lastTickMin.current = 0;
                    }
                }
            }
        },
        onResponderRelease: async () => {
            onScrollLock?.(false);
            if (wasDrag.current) {
                // 已打卡，向左拖到底 → 取消打卡
                if (checked && currentRatio.current < 0.1 && currentMinutes.current === 0) {
                    fillWidth.setValue(0);
                    setIsDragging(false);
                    setDisplayMinutes(0);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    if (onCancelCheckIn) await onCancelCheckIn(action, selectedDate);
                    return;
                }
                if (currentMinutes.current > 0) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    const mins = currentMinutes.current;
                    setIsDragging(false);
                    if (onEnergyFill) await onEnergyFill(action.id, mins);
                    setShowMoodPicker(true);
                    Animated.timing(moodFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
                    moodTimer.current = setTimeout(() => {
                        Animated.timing(moodFade, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setShowMoodPicker(false));
                    }, 4000);
                    return;
                }
            }
            fillWidth.setValue(checked ? rowWidth.current : 0);
            setIsDragging(false);
            setDisplayMinutes(0);
            if (!wasDrag.current) onPress(action, 'habit');
        },
        onResponderTerminate: () => {
            onScrollLock?.(false);
            fillWidth.setValue(0);
            setIsDragging(false);
            setDisplayMinutes(0);
        },
    }), [action, maxMinutes, onPress, onEnergyFill, moodFade, fillWidth, onScrollLock, onCancelCheckIn, checked, selectedDate]);

    // 已打卡 → 填满
    useEffect(() => {
        if (checked && rowWidth.current > 0) fillWidth.setValue(rowWidth.current);
    }, [checked]);

    return (
        <View style={styles.actionRow}>
            <View
                onLayout={(e) => {
                    rowWidth.current = e.nativeEvent.layout.width;
                    if (checked) fillWidth.setValue(e.nativeEvent.layout.width);
                }}
                style={[styles.actionRowBounceable, { overflow: 'hidden' }]}
                {...panHandlers}
            >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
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

                    {/* ★ 能量条填充层 — Animated.View */}
                    <Animated.View style={{
                        position: 'absolute', left: 0, top: 0, bottom: 0,
                        width: fillWidth,
                        backgroundColor: color + '30',
                        borderRadius: 12, zIndex: 0,
                    }} />

                    {isDragging && (
                        <View style={{ position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', zIndex: 3 }}>
                            <Text style={{ fontSize: 16, fontWeight: '700', color, letterSpacing: -0.3 }}>{displayMinutes}m</Text>
                        </View>
                    )}

                    {checked && !isDragging && (
                        <TouchableOpacity
                            onPress={() => onCancelCheckIn?.(action, selectedDate)}
                            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                            style={{ position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', zIndex: 10 }}
                        >
                            <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                        </TouchableOpacity>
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
//
// 性能关键：
//   - Animated.Value 驱动填充宽度（setValue，零重渲染）
//   - onScrollLock 锁定父 ScrollView（防止手势被抢）
//   - ResponderCapture 优先级高于 ScrollView
// =============================================
const TidalEnergyRow = React.memo(({
    action, isPast, showTimelineTop, showTimelineBottom,
    onPress, onEnergyFill, calcDuration, selectedDate, onScrollLock, onCancelCheckIn,
}) => {
    const color = action._soul?.color || '#007AFF';
    const checked = action._isChecked;

    // ── Animated 驱动（零重渲染） ──
    const fillWidth = useRef(new Animated.Value(0)).current;
    const minuteText = useRef(new Animated.Value(0)).current;  // 0=hidden, 1=visible
    const rowWidth = useRef(0);
    const startX = useRef(0);
    const wasDrag = useRef(false);
    const lastTickMin = useRef(0);
    const currentMinutes = useRef(0);
    const currentRatio = useRef(0);

    // 分钟数文本（仅在 tick 时更新，最小化重渲染）
    const [displayMinutes, setDisplayMinutes] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const maxMinutes = useMemo(() => {
        if (action.planned_minutes > 0) return action.planned_minutes;
        if (action.start_time && action.end_time) {
            const [sh, sm] = action.start_time.split(':').map(Number);
            const [eh, em] = action.end_time.split(':').map(Number);
            const d = (eh * 60 + em) - (sh * 60 + sm);
            if (d > 0) return d;
        }
        return 60;
    }, [action.planned_minutes, action.start_time, action.end_time]);

    // 情绪选择器
    const [showMoodPicker, setShowMoodPicker] = useState(false);
    const moodFade = useRef(new Animated.Value(0)).current;
    const moodTimer = useRef(null);
    useEffect(() => () => { if (moodTimer.current) clearTimeout(moodTimer.current); }, []);

    const handleMoodSelect = useCallback(async (mood) => {
        if (moodTimer.current) clearTimeout(moodTimer.current);
        const dateStr = selectedDate || new Date().toISOString().split('T')[0];
        await updateHabitMood(action.id, dateStr, mood);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Animated.timing(moodFade, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setShowMoodPicker(false));
    }, [action.id, selectedDate, moodFade]);

    const THRESHOLD = 10;

    const panHandlers = useMemo(() => ({
        // ★ 关键：Capture 阶段就拦截水平手势，防止 ScrollView 抢走
        onStartShouldSetResponder: () => true,
        onStartShouldSetResponderCapture: () => false,
        onMoveShouldSetResponder: () => true,
        onMoveShouldSetResponderCapture: (evt, gestureState) => {
            // 水平位移 > 垂直位移 → 我们要这个手势
            const dx = Math.abs(evt.nativeEvent.pageX - startX.current);
            return dx > THRESHOLD;
        },
        onResponderGrant: (evt) => {
            startX.current = evt.nativeEvent.pageX;
            wasDrag.current = false;
            lastTickMin.current = 0;
            currentMinutes.current = 0;
            currentRatio.current = 0;
        },
        onResponderMove: (evt) => {
            const dx = evt.nativeEvent.pageX - startX.current;
            if (Math.abs(dx) > THRESHOLD && rowWidth.current > 0) {
                if (!wasDrag.current) {
                    wasDrag.current = true;
                    setIsDragging(true);
                    onScrollLock?.(true);
                }
                if (dx > 0) {
                    // 向右拖→填充能量
                    const ratio = Math.min(1, dx / rowWidth.current);
                    const mins = Math.max(1, Math.round(ratio * maxMinutes));
                    fillWidth.setValue(ratio * rowWidth.current);
                    currentMinutes.current = mins;
                    currentRatio.current = ratio;
                    const tick5 = Math.floor(mins / 5);
                    if (tick5 !== lastTickMin.current) {
                        lastTickMin.current = tick5;
                        setDisplayMinutes(mins);
                        Haptics.selectionAsync();
                    }
                } else if (checked) {
                    // 已打卡向左拖→缩回（取消预览）
                    const ratio = Math.max(0, 1 + dx / rowWidth.current);
                    fillWidth.setValue(ratio * rowWidth.current);
                    currentRatio.current = ratio;
                    currentMinutes.current = 0;
                    if (ratio < 0.1 && lastTickMin.current !== -1) {
                        lastTickMin.current = -1;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    } else if (ratio >= 0.1 && lastTickMin.current === -1) {
                        lastTickMin.current = 0;
                    }
                }
            }
        },
        onResponderRelease: async () => {
            onScrollLock?.(false);

            if (wasDrag.current) {
                // 已打卡，向左拖到底 → 取消打卡
                if (checked && currentRatio.current < 0.1 && currentMinutes.current === 0) {
                    fillWidth.setValue(0);
                    setIsDragging(false);
                    setDisplayMinutes(0);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    if (onCancelCheckIn) await onCancelCheckIn(action, selectedDate);
                    return;
                }
                if (currentMinutes.current > 0) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    const mins = currentMinutes.current;
                    setIsDragging(false);
                    if (onEnergyFill) await onEnergyFill(action.id, mins);
                    setShowMoodPicker(true);
                    Animated.timing(moodFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
                    moodTimer.current = setTimeout(() => {
                        Animated.timing(moodFade, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setShowMoodPicker(false));
                    }, 4000);
                    return;
                }
            }
            fillWidth.setValue(checked ? rowWidth.current : 0);
            setIsDragging(false);
            setDisplayMinutes(0);
            if (!wasDrag.current) onPress(action, 'habit');
        },
        onResponderTerminate: () => {
            onScrollLock?.(false);
            fillWidth.setValue(0);
            setIsDragging(false);
            setDisplayMinutes(0);
        },
    }), [action, maxMinutes, onPress, onEnergyFill, moodFade, fillWidth, onScrollLock, onCancelCheckIn, checked, selectedDate]);

    const duration = calcDuration(action.start_time, action.end_time);

    // 已打卡 → 填满
    useEffect(() => {
        if (checked && rowWidth.current > 0) fillWidth.setValue(rowWidth.current);
    }, [checked]);

    return (
        <View style={{ opacity: isPast ? 0.45 : 1 }}>
            <View
                style={[styles.actionRow, { position: 'relative', overflow: 'hidden' }]}
                onLayout={(e) => {
                    rowWidth.current = e.nativeEvent.layout.width;
                    if (checked) fillWidth.setValue(e.nativeEvent.layout.width);
                }}
                {...panHandlers}
            >
                {/* 时间轴线（左侧） */}
                <View style={tidalStyles.timelineCol}>
                    {showTimelineTop ? <View style={tidalStyles.timelineLineTop} /> : <View style={{ flex: 1 }} />}
                    <View style={[tidalStyles.timelineDot, checked && { backgroundColor: '#34C759' }]} />
                    {showTimelineBottom ? <View style={tidalStyles.timelineLineBottom} /> : <View style={{ flex: 1 }} />}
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
                        <View style={[styles.tag, { borderColor: color + '60' }]}>
                            <Text style={[styles.tagLabel, { color }]} numberOfLines={1}>{action._contextText}</Text>
                        </View>
                    ) : null}
                </View>

                {/* ★ 能量条填充层 — Animated.View 驱动，零重渲染 */}
                <Animated.View style={{
                    position: 'absolute', left: 0, top: 0, bottom: 0,
                    width: fillWidth,
                    backgroundColor: color + '30',
                    borderRadius: 12, zIndex: 0,
                }} />

                {/* 拖拽时显示分钟数 */}
                {isDragging && (
                    <View style={{ position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', zIndex: 3 }}>
                        <Text style={{ fontSize: 16, fontWeight: '700', color, letterSpacing: -0.3 }}>{displayMinutes}m</Text>
                    </View>
                )}

                {/* 已打卡 ✓ — 点击可取消 */}
                {checked && !isDragging && (
                    <TouchableOpacity
                        onPress={() => onCancelCheckIn?.(action, selectedDate)}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                        style={{ position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', zIndex: 10 }}
                    >
                        <Ionicons name="checkmark-circle" size={20} color="#34C759" />
                    </TouchableOpacity>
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
                <Text style={{ fontSize: 11, color: '#C7C7CC', marginTop: 4 }}>点击开始规划</Text>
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
        // 1. 先确保打卡状态
        const result = await onCheckIn(actionId, dateStr);
        // 2. 保存专注时长
        const planId = result?.planId || actionId;
        await saveFocusSession(planId, minutes * 60, null, 'checkin', null, dateStr);
        // 3. 刷新统计
        loadFocusStats();
        loadFocusHistory();
    }, [onCheckIn, selectedDate, loadFocusStats, loadFocusHistory]);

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
                    <GlassAddButton onPress={onAdd} size={32} />
                </View>

                {/* ====== 周历条 ====== */}
                <WeekStrip selectedDate={selectedDate} onSelectDate={setSelectedDate} weekOffset={weekOffset} onWeekChange={setWeekOffset} onScrollLock={(locked) => setScrollEnabled(!locked)} />

                {/* ====== 统计（镜子模式：有值才显示，零=沉默） ====== */}
                {(focusMinutes > 0 || checkedCount > 0 || thoughtCount > 0) && (
                    <GlassCard style={styles.statsCardWrap}>
                        <View style={styles.statsCardInner}>
                            {focusMinutes > 0 && (
                                <Bounceable onPress={handleStartFocus} scaleTo={0.94} style={styles.statColItem}>
                                    <View style={styles.statColIconRow}>
                                        <Ionicons name="timer-outline" size={13} color="#007AFF" />
                                        <Text style={styles.statColLabel}>专注</Text>
                                    </View>
                                    <Text style={styles.statColVal}>{focusDisplay}</Text>
                                </Bounceable>
                            )}

                            {focusMinutes > 0 && checkedCount > 0 && <View style={styles.statColDivider} />}

                            {checkedCount > 0 && (
                                <Bounceable onPress={() => onSwitchToAction?.()} scaleTo={0.94} style={styles.statColItem}>
                                    <View style={styles.statColIconRow}>
                                        <Ionicons name="checkmark-done-outline" size={13} color="#22C55E" />
                                        <Text style={styles.statColLabel}>行动</Text>
                                    </View>
                                    <Text style={styles.statColVal}>{checkedCount}</Text>
                                </Bounceable>
                            )}

                            {(focusMinutes > 0 || checkedCount > 0) && thoughtCount > 0 && <View style={styles.statColDivider} />}

                            {thoughtCount > 0 && (
                                <Bounceable onPress={() => { }} scaleTo={0.94} style={styles.statColItem}>
                                    <View style={styles.statColIconRow}>
                                        <Ionicons name="bulb-outline" size={13} color="#F59E0B" />
                                        <Text style={styles.statColLabel}>想法</Text>
                                    </View>
                                    <Text style={styles.statColVal}>{thoughtCount}</Text>
                                </Bounceable>
                            )}
                        </View>
                    </GlassCard>
                )}

                {/* ====== 灵犠 — 沉默的模式发现 ====== */}
                {lingxiText && lingxiVisible && (
                    <Animated.View
                        style={{
                            opacity: lingxiFade,
                            paddingHorizontal: 20,
                            paddingVertical: 6,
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
                            <Text style={{
                                fontSize: 13,
                                color: '#8E8E93',
                                fontStyle: 'italic',
                                lineHeight: 20,
                                textAlign: 'center',
                            }}>
                                {lingxiText.text}
                            </Text>
                        </TouchableOpacity>
                    </Animated.View>
                )}

                {/* ====== 时间河流 — 无边框，直接流过屏幕 ====== */}
                <View style={{ marginTop: 4, marginBottom: 8 }}>
                    <TimeRiver
                        streamData={streamDailyData}
                        focusDailyData={focusDailyData}
                        moodDailyData={moodDailyData}
                        lifeTextureData={lifeTextureData}
                        days={30}
                        height={140}
                        onDayPress={(dateStr) => setSelectedDate(dateStr)}
                        onPress={() => navigation?.navigate('EnergyArcDetail', { focusDailyData, focusEmaDailyData, moodDailyData })}
                    />
                </View>

                {/* ====== 强化的 Section Header: 当下行动 ====== */}
                <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>当下行动</Text>
                    <View style={styles.sectionActionRow}>
                        <Bounceable onPress={onAdd} scaleTo={0.88} style={styles.sectionBtn}>
                            <Ionicons name="add" size={18} color="#111111" />
                        </Bounceable>
                    </View>
                </View>

                {/* ====== 潮汐流 (Tidal Flow) ====== */}
                <View>
                    <View style={{ marginBottom: 6 }}>
                        {selectedActions.length > 0 ? (() => {
                            // Split into timed & untimed
                            const timed = timedActions;
                            const untimed = untimedActions;

                            // Current time string "HH:mm"
                            const now = new Date();
                            const nowStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                            const isToday = selectedDate === todayStr;

                            // Determine where the "now" marker goes
                            let nowInsertIdx = -1;
                            if (isToday && timed.length > 0) {
                                nowInsertIdx = timed.findIndex(a => a.start_time > nowStr);
                                if (nowInsertIdx === -1) nowInsertIdx = timed.length; // all past
                            }

                            const timedElements = [];

                            timed.forEach((a, i) => {
                                // Insert "now" marker before this action if needed
                                if (isToday && nowInsertIdx === i) {
                                    timedElements.push(
                                        <View key="__now__" style={tidalStyles.nowRow}>
                                            <View style={tidalStyles.nowDotOuter}>
                                                <View style={tidalStyles.nowDotInner} />
                                            </View>
                                            <View style={tidalStyles.nowLine} />
                                            <Text style={tidalStyles.nowLabel}>{nowStr} 现在</Text>
                                        </View>
                                    );
                                }

                                const isPast = isToday && a.start_time < nowStr;
                                const showTop = i > 0 || (isToday && nowInsertIdx === 0);
                                const showBottom = i < timed.length - 1 || (isToday && nowInsertIdx === timed.length);
                                timedElements.push(
                                    <TidalEnergyRow
                                        key={a.id}
                                        action={a}
                                        isPast={isPast}
                                        showTimelineTop={showTop}
                                        showTimelineBottom={showBottom}
                                        onPress={onOpenPlanDetail}
                                        onEnergyFill={handleEnergyFill}
                                        calcDuration={calcDuration}
                                        selectedDate={selectedDate}
                                        onScrollLock={handleScrollLock}
                                        onCancelCheckIn={handleCancelCheckIn}
                                    />
                                );
                            });

                            // "Now" marker at the very end (all actions are past)
                            if (isToday && nowInsertIdx === timed.length && timed.length > 0) {
                                timedElements.push(
                                    <View key="__now__" style={tidalStyles.nowRow}>
                                        <View style={tidalStyles.nowDotOuter}>
                                            <View style={tidalStyles.nowDotInner} />
                                        </View>
                                        <View style={tidalStyles.nowLine} />
                                        <Text style={tidalStyles.nowLabel}>{nowStr} 现在</Text>
                                    </View>
                                );
                            }

                            return (
                                <>
                                    {/* 有时间的行动（潮汐流） */}
                                    {timedElements}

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
                                <Text style={styles.emptySubtitle}>搭起第一个场域，把复杂的生活分门别类</Text>
                                <Bounceable onPress={onAdd} scaleTo={0.95} style={styles.emptyCtaBtn}>
                                    <Text style={styles.emptyCtaText}>+ 安排行动</Text>
                                </Bounceable>
                            </View>
                        )}
                    </View>
                </View>

                {/* ====== 今日日记 ====== */}
                <GlassCard style={styles.glassCardFlex}>
                    <Bounceable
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
                        style={styles.cardBounceableFlex}
                    >
                        <View style={styles.cardHeaderRow}>
                            <Ionicons name="book" size={13} color="#34C759" style={styles.cardIconMr4} />
                            <Text style={styles.cardHeaderLabel}>{isSelectedToday ? '今日日记' : `${dateHeader.month}${dateHeader.day}日`}</Text>
                        </View>
                        <Text style={styles.diaryPreviewText} numberOfLines={3}>
                            {todayDiary?.content
                                ? todayDiary.content.replace(/<[^>]*>/g, '').substring(0, 60)
                                : isSelectedToday
                                    ? (checkedCount > 0
                                        ? '是什么让今天有光？'
                                        : new Date().getHours() < 14
                                            ? '今天从什么开始？'
                                            : '今天经历了什么')
                                    : `记录${dateHeader.month}${dateHeader.day}日的想法…`}
                        </Text>
                    </Bounceable>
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

                        {/* ── 目标卡片列表（预计算 + React.memo 子组件）── */}
                        {panoramaData.map(pd => (
                            <PanoramaGoalCard
                                key={pd.id}
                                goal={pd.goal}
                                color={pd.color}
                                currentStage={pd.currentStage}
                                projectCount={pd.projectCount}
                                nextAction={pd.nextAction}
                                progress={pd.progress}
                                progressPercent={pd.progressPercent}
                                boardCards={pd.boardCards}
                                goalBoard={pd.goalBoard}
                                onPress={onOpenPlanDetail}
                                onBoardPress={async (goal) => {
                                    const board = await getOrCreateGoalBoard(goal.id, goal.title);
                                    if (board) navigation.navigate('Whiteboard', { board });
                                }}
                                panoramaEntryStyles={panoramaEntryStyles}
                                styles={styles}
                            />
                        ))}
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
