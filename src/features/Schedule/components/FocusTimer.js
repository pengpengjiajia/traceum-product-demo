/**
 * FocusTimer.js
 * 
 * 专注计时器 — SoloPro 风格
 * 设置界面：深色主题 + 滚轮选时 + 横滑关联行动
 * 计时界面：全屏沉浸 + 圆环进度
 * 完成：自动打卡 + 可选感悟记录
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    View, Text, StyleSheet, Modal, TouchableOpacity,
    Alert, TextInput, Dimensions, SafeAreaView,
    ScrollView, FlatList, Animated, PanResponder, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { saveFocusSession, getTodayFocusStats } from '@shared/database';
import { getSoulAttribute } from '@shared/theme/constants';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 时间选项（分钟）：1, 5, 10, 15, 20 ... 120
const MINUTE_OPTIONS = [1];
for (let i = 5; i <= 120; i += 5) MINUTE_OPTIONS.push(i);

const ITEM_HEIGHT = 50;
const VISIBLE_ITEMS = 3;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

// 番茄钟预设
const POMODORO_PRESETS = [
    { label: '经典', work: 25, rest: 5, sets: 4 },
    { label: '长专注', work: 45, rest: 10, sets: 3 },
    { label: '深度', work: 60, rest: 15, sets: 2 },
    { label: '短专注', work: 15, rest: 3, sets: 6 },
];

const formatTime = (totalSeconds) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

// =============================================
// 滚轮选择器组件
// =============================================
const WheelPicker = ({ selectedValue, onValueChange }) => {
    const scrollRef = useRef(null);
    const initialIndex = MINUTE_OPTIONS.indexOf(selectedValue);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        if (scrollRef.current && !hasScrolledRef.current) {
            const offset = Math.max(0, initialIndex) * ITEM_HEIGHT;
            setTimeout(() => {
                scrollRef.current?.scrollTo({ y: offset, animated: false });
                hasScrolledRef.current = true;
            }, 50);
        }
    }, [initialIndex]);

    const handleMomentumEnd = useCallback((e) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, MINUTE_OPTIONS.length - 1));
        if (MINUTE_OPTIONS[clampedIndex] !== selectedValue) {
            onValueChange(MINUTE_OPTIONS[clampedIndex]);
            Haptics.selectionAsync();
        }
    }, [selectedValue, onValueChange]);

    return (
        <View style={wheelStyles.container}>
            {/* 选中区域高亮 */}
            <View style={wheelStyles.highlight} pointerEvents="none" />
            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumEnd}
                contentContainerStyle={{
                    paddingVertical: ITEM_HEIGHT * 1,
                }}
            >
                {MINUTE_OPTIONS.map((min) => {
                    const isSelected = min === selectedValue;
                    return (
                        <View key={min} style={wheelStyles.item}>
                            <Text style={[
                                wheelStyles.itemText,
                                isSelected && wheelStyles.itemTextSelected,
                                !isSelected && wheelStyles.itemTextDim,
                            ]}>
                                {min}
                            </Text>
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
};

const wheelStyles = StyleSheet.create({
    container: {
        height: WHEEL_HEIGHT,
        width: 140,
        alignSelf: 'center',
        position: 'relative',
    },
    highlight: {
        position: 'absolute',
        top: ITEM_HEIGHT * 1,
        left: 0,
        right: 0,
        height: ITEM_HEIGHT,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 12,
        zIndex: 1,
    },
    item: {
        height: ITEM_HEIGHT,
        justifyContent: 'center',
        alignItems: 'center',
    },
    itemText: {
        fontSize: 32,
        fontWeight: '300',
        color: 'rgba(255,255,255,0.2)',
        fontVariant: ['tabular-nums'],
    },
    itemTextSelected: {
        color: '#FFFFFF',
        fontWeight: '400',
        fontSize: 36,
    },
    itemTextDim: {
        fontSize: 28,
    },
});

// =============================================
// 通用滚轮选择器（支持任意数据）
// =============================================
const HOURS = Array.from({ length: 24 }, (_, i) => i);             // 0-23
const MINUTES_FULL = Array.from({ length: 12 }, (_, i) => i * 5);  // 0,5,10...55

const GenericWheelPicker = ({ data, selectedValue, onValueChange, formatLabel }) => {
    const scrollRef = useRef(null);
    const initialIndex = data.indexOf(selectedValue);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        if (scrollRef.current && !hasScrolledRef.current) {
            const offset = Math.max(0, initialIndex) * ITEM_HEIGHT;
            setTimeout(() => {
                scrollRef.current?.scrollTo({ y: offset, animated: false });
                hasScrolledRef.current = true;
            }, 50);
        }
    }, [initialIndex]);

    // 当 selectedValue 从外部变更时（如切换 start/end），重新滚动到正确位置
    useEffect(() => {
        if (scrollRef.current && hasScrolledRef.current) {
            const idx = data.indexOf(selectedValue);
            if (idx >= 0) {
                scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: true });
            }
        }
    }, [selectedValue]);

    const handleMomentumEnd = useCallback((e) => {
        const y = e.nativeEvent.contentOffset.y;
        const index = Math.round(y / ITEM_HEIGHT);
        const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
        if (data[clampedIndex] !== selectedValue) {
            onValueChange(data[clampedIndex]);
            Haptics.selectionAsync();
        }
    }, [selectedValue, onValueChange, data]);

    return (
        <View style={wheelStyles.container}>
            <View style={wheelStyles.highlight} pointerEvents="none" />
            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                onMomentumScrollEnd={handleMomentumEnd}
                contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * 1 }}
            >
                {data.map((val) => {
                    const isSelected = val === selectedValue;
                    const label = formatLabel ? formatLabel(val) : String(val);
                    return (
                        <View key={val} style={wheelStyles.item}>
                            <Text style={[
                                wheelStyles.itemText,
                                isSelected && wheelStyles.itemTextSelected,
                                !isSelected && wheelStyles.itemTextDim,
                            ]}>
                                {label}
                            </Text>
                        </View>
                    );
                })}
            </ScrollView>
        </View>
    );
};

const pad2 = (n) => String(n).padStart(2, '0');

// =============================================
// 补录表单组件（双卡片式）
// =============================================
const RetroactiveForm = ({ retroStart, retroEnd, onChangeStart, onChangeEnd, themeColor }) => {

    const diffMs = retroEnd.getTime() - retroStart.getTime();
    const diffMinutes = Math.max(0, Math.round(diffMs / 60000));

    const adjustTime = (target, field, delta) => {
        const setter = target === 'start' ? onChangeStart : onChangeEnd;
        const d = new Date(target === 'start' ? retroStart : retroEnd);
        if (field === 'hour') d.setHours(d.getHours() + delta);
        else d.setMinutes(d.getMinutes() + delta * 5);
        setter(d);
    };

    const adjustDay = (delta) => {
        // 同时调整开始和结束
        const ds = new Date(retroStart);
        ds.setDate(ds.getDate() + delta);
        onChangeStart(ds);
        const de = new Date(retroEnd);
        de.setDate(de.getDate() + delta);
        onChangeEnd(de);
    };

    const formatDateLabel = (d) => {
        const today = new Date();
        const isToday = d.toDateString() === today.toDateString();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const isYesterday = d.toDateString() === yesterday.toDateString();
        const month = d.getMonth() + 1;
        const day = d.getDate();
        if (isToday) return `今天 ${month}/${day}`;
        if (isYesterday) return `昨天 ${month}/${day}`;
        return `${month}月${day}日`;
    };

    const TimeCard = ({ label, date, target }) => (
        <View style={retroStyles.card}>
            <Text style={retroStyles.cardLabel}>{label}</Text>
            <View style={retroStyles.timeRow}>
                {/* 小时 */}
                <View style={retroStyles.timeUnit}>
                    <TouchableOpacity onPress={() => adjustTime(target, 'hour', 1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-up" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                    <Text style={retroStyles.timeDigit}>{pad2(date.getHours())}</Text>
                    <TouchableOpacity onPress={() => adjustTime(target, 'hour', -1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                </View>
                <Text style={retroStyles.colon}>:</Text>
                {/* 分钟 */}
                <View style={retroStyles.timeUnit}>
                    <TouchableOpacity onPress={() => adjustTime(target, 'minute', 1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-up" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                    <Text style={retroStyles.timeDigit}>{pad2(Math.round(date.getMinutes() / 5) * 5)}</Text>
                    <TouchableOpacity onPress={() => adjustTime(target, 'minute', -1)} style={retroStyles.arrowBtn}>
                        <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={retroStyles.container}>
            {/* 日期切换 */}
            <View style={retroStyles.dateRow}>
                <TouchableOpacity style={retroStyles.dateArrow} onPress={() => adjustDay(-1)}>
                    <Ionicons name="chevron-back" size={16} color="rgba(255,255,255,0.5)" />
                </TouchableOpacity>
                <Text style={retroStyles.dateLabel}>{formatDateLabel(retroStart)}</Text>
                <TouchableOpacity style={retroStyles.dateArrow} onPress={() => adjustDay(1)}>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.5)" />
                </TouchableOpacity>
            </View>

            {/* 双卡片时间选择 */}
            <View style={retroStyles.cardsRow}>
                <TimeCard label="开始" date={retroStart} target="start" />
                <View style={retroStyles.arrowCenter}>
                    <Ionicons name="arrow-forward" size={20} color="rgba(255,255,255,0.25)" />
                </View>
                <TimeCard label="结束" date={retroEnd} target="end" />
            </View>

            {/* 时长显示 */}
            <View style={retroStyles.durationRow}>
                <Text style={retroStyles.durationLabel}>专注时长</Text>
                <Text style={[retroStyles.durationValue, { color: diffMinutes > 0 ? themeColor : '#FF3B30' }]}>
                    {diffMinutes > 0 ? `${diffMinutes} 分钟` : '时间无效'}
                </Text>
            </View>
        </View>
    );
};

const retroStyles = StyleSheet.create({
    container: {
        paddingHorizontal: 12,
        paddingVertical: 4,
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    dateArrow: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    dateLabel: {
        fontSize: 15,
        color: '#FFFFFF',
        fontWeight: '600',
        marginHorizontal: 16,
        minWidth: 100,
        textAlign: 'center',
    },
    cardsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    card: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 8,
        alignItems: 'center',
    },
    cardLabel: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.4)',
        fontWeight: '500',
        marginBottom: 6,
        letterSpacing: 0.5,
    },
    timeRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    timeUnit: {
        alignItems: 'center',
    },
    arrowBtn: {
        width: 36,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
    },
    timeDigit: {
        fontSize: 32,
        fontWeight: '300',
        color: '#FFFFFF',
        fontVariant: ['tabular-nums'],
        minWidth: 48,
        textAlign: 'center',
    },
    colon: {
        fontSize: 28,
        fontWeight: '300',
        color: 'rgba(255,255,255,0.3)',
        marginHorizontal: 2,
    },
    arrowCenter: {
        paddingHorizontal: 2,
        paddingTop: 18,
    },
    durationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.1)',
        marginTop: 10,
    },
    durationLabel: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.4)',
    },
    durationValue: {
        fontSize: 18,
        fontWeight: '700',
    },
});

// =============================================
// 主组件
// =============================================
const FocusTimer = ({
    visible,
    onClose,
    habit,              // 单个行动（兼容旧调用方式）
    actions = [],       // 今日行动列表（新）
    onCheckIn,
    onComplete,
}) => {
    // ---- 阶段：setup | running ----
    const [phase, setPhase] = useState('setup');

    // ---- 模式 ----
    const [mode, setMode] = useState('countdown'); // 'stopwatch' | 'countdown' | 'pomodoro' | 'retroactive'

    // ---- 计时核心 ----
    const [targetMinutes, setTargetMinutes] = useState(25);
    const [elapsed, setElapsed] = useState(0);
    const [isRunning, setIsRunning] = useState(false);
    const [isFinished, setIsFinished] = useState(false);

    // ---- 关联行动 ----
    const [selectedAction, setSelectedAction] = useState(null);

    // ---- 感悟 ----
    const [showNoteInput, setShowNoteInput] = useState(false);
    const [note, setNote] = useState('');

    // ---- 番茄钟预设 ----
    const [pomodoroPreset, setPomodoroPreset] = useState(0);
    const [pomodoroPhase, setPomodoroPhase] = useState('work'); // 'work' | 'rest'
    const [currentSet, setCurrentSet] = useState(1);

    // ---- 补录 (retroactive) ----
    const [retroStart, setRetroStart] = useState(() => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - 30);
        d.setSeconds(0, 0);
        return d;
    });
    const [retroEnd, setRetroEnd] = useState(() => {
        const d = new Date();
        d.setSeconds(0, 0);
        return d;
    });
    const [retroEditField, setRetroEditField] = useState(null); // 'startDate' | 'startTime' | 'endDate' | 'endTime' | null

    // ---- Ref ----
    const intervalRef = useRef(null);
    const elapsedRef = useRef(0);
    const targetSecondsRef = useRef(25 * 60);
    const modeRef = useRef('countdown');
    const pomodoroPhaseRef = useRef('work');
    const currentSetRef = useRef(1);
    const totalWorkSecondsRef = useRef(0); // 番茄钟累计专注（工作）秒数

    // 可用行动列表
    const availableActions = useMemo(() => {
        if (actions.length > 0) return actions;
        if (habit) return [habit];
        return [];
    }, [actions, habit]);

    // 重置
    useEffect(() => {
        if (visible) {
            setPhase('setup');
            setElapsed(0);
            elapsedRef.current = 0;
            setIsRunning(false);
            setIsFinished(false);
            setShowNoteInput(false);
            setNote('');
            setPomodoroPhase('work');
            pomodoroPhaseRef.current = 'work';
            setCurrentSet(1);
            currentSetRef.current = 1;
            totalWorkSecondsRef.current = 0;
            // 默认选中第一个未完成的行动
            const firstUnchecked = availableActions.find(a => !a._isChecked);
            setSelectedAction(firstUnchecked || availableActions[0] || habit || null);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [visible]);

    // 同步 ref
    useEffect(() => {
        if (mode === 'pomodoro') {
            const preset = POMODORO_PRESETS[pomodoroPreset];
            targetSecondsRef.current = pomodoroPhase === 'work'
                ? preset.work * 60
                : preset.rest * 60;
        } else {
            targetSecondsRef.current = targetMinutes * 60;
        }
    }, [targetMinutes, mode, pomodoroPreset, pomodoroPhase]);
    useEffect(() => { modeRef.current = mode; }, [mode]);

    const targetSeconds = mode === 'pomodoro'
        ? (pomodoroPhase === 'work'
            ? POMODORO_PRESETS[pomodoroPreset].work * 60
            : POMODORO_PRESETS[pomodoroPreset].rest * 60)
        : targetMinutes * 60;

    // ---- 番茄钟阶段切换 ----
    const advancePomodoroPhase = useCallback(() => {
        const preset = POMODORO_PRESETS[pomodoroPreset];
        const phase = pomodoroPhaseRef.current;
        const set = currentSetRef.current;

        if (phase === 'work') {
            // 累计工作时间
            totalWorkSecondsRef.current += preset.work * 60;

            if (set >= preset.sets) {
                // 所有组完成
                return true; // finished
            }
            // 切到休息
            pomodoroPhaseRef.current = 'rest';
            setPomodoroPhase('rest');
            targetSecondsRef.current = preset.rest * 60;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } else {
            // 休息结束 → 下一组工作
            currentSetRef.current += 1;
            setCurrentSet(currentSetRef.current);
            pomodoroPhaseRef.current = 'work';
            setPomodoroPhase('work');
            targetSecondsRef.current = preset.work * 60;
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        // 重置当前阶段计时
        elapsedRef.current = 0;
        setElapsed(0);
        return false; // not finished
    }, [pomodoroPreset]);

    // ---- 计时 ----
    const startTimer = useCallback(() => {
        setPhase('running');
        setIsRunning(true);
        intervalRef.current = setInterval(() => {
            elapsedRef.current += 1;
            setElapsed(elapsedRef.current);

            const m = modeRef.current;
            if (m === 'countdown' && elapsedRef.current >= targetSecondsRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
                setIsRunning(false);
                setIsFinished(true);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } else if (m === 'pomodoro' && elapsedRef.current >= targetSecondsRef.current) {
                // 番茄钟：切换阶段
                const allDone = advancePomodoroPhase();
                if (allDone) {
                    clearInterval(intervalRef.current);
                    intervalRef.current = null;
                    setIsRunning(false);
                    setIsFinished(true);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                }
            }
        }, 1000);
    }, [advancePomodoroPhase]);

    const pauseTimer = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        setIsRunning(false);
    }, []);

    const stopTimer = useCallback(() => {
        if (elapsedRef.current < 60) {
            Alert.alert('专注时间太短', '不足 1 分钟，不会记录。', [
                { text: '好的', onPress: resetAndClose }
            ]);
            return;
        }
        Alert.alert('结束专注', `已专注 ${formatTime(elapsedRef.current)}，是否保存？`, [
            { text: '不保存', style: 'cancel', onPress: resetAndClose },
            { text: '保存', onPress: finishSession },
        ]);
    }, []);

    const finishSession = useCallback(() => {
        pauseTimer();
        setIsFinished(true);
        setShowNoteInput(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, [pauseTimer]);

    const saveAndClose = useCallback(async () => {
        // 番茄钟模式：使用累计工作时间 + 当前阶段已过时间（如果是工作阶段）
        let duration;
        if (modeRef.current === 'pomodoro') {
            duration = totalWorkSecondsRef.current;
            // 如果当前在工作阶段且还没被 advancePomodoroPhase 计入
            if (pomodoroPhaseRef.current === 'work') {
                duration += elapsedRef.current;
            }
        } else {
            duration = elapsedRef.current;
        }
        if (duration < 60) { resetAndClose(); return; }

        const actionToSave = selectedAction || habit;
        if (actionToSave?.id) {
            await saveFocusSession(
                actionToSave.id, duration,
                modeRef.current !== 'stopwatch' ? targetSecondsRef.current : null,
                modeRef.current, note.trim() || null,
            );
            if (onCheckIn) {
                const today = new Date().toISOString().split('T')[0];
                const minutes = Math.round(duration / 60);
                await onCheckIn(actionToSave.id, today, minutes, 'min');
            }
        }
        onComplete?.();
        resetAndClose();
    }, [selectedAction, habit, note, onCheckIn, onComplete]);

    const saveRetroactive = useCallback(async () => {
        const diffMs = retroEnd.getTime() - retroStart.getTime();
        const durationSeconds = Math.round(diffMs / 1000);
        if (durationSeconds < 60) {
            Alert.alert('时间无效', '补录时段不足 1 分钟。');
            return;
        }

        const actionToSave = selectedAction || habit;
        const dateStr = retroStart.toISOString().split('T')[0];

        if (actionToSave?.id) {
            await saveFocusSession(
                actionToSave.id,
                durationSeconds,
                null,
                'retroactive',
                null,
                dateStr,
            );
            if (onCheckIn) {
                const minutes = Math.round(durationSeconds / 60);
                await onCheckIn(actionToSave.id, dateStr, minutes, 'min');
            }
        }
        onComplete?.();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        resetAndClose();
    }, [retroStart, retroEnd, selectedAction, habit, onCheckIn, onComplete]);

    const resetAndClose = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;
        elapsedRef.current = 0;
        setElapsed(0);
        setIsRunning(false);
        setIsFinished(false);
        setShowNoteInput(false);
        setNote('');
        setPhase('setup');
        onClose();
    }, [onClose]);

    // ---- 显示 ----
    const displayTime = (mode === 'stopwatch')
        ? formatTime(elapsed)
        : formatTime(Math.max(0, targetSeconds - elapsed));

    const progress = (mode === 'stopwatch')
        ? Math.min(1, elapsed / 3600)
        : Math.min(1, elapsed / Math.max(1, targetSeconds));

    // 番茄钟阶段标签
    const pomodoroLabel = mode === 'pomodoro'
        ? (pomodoroPhase === 'work'
            ? `第 ${currentSet}/${POMODORO_PRESETS[pomodoroPreset].sets} 组 · 专注`
            : `第 ${currentSet}/${POMODORO_PRESETS[pomodoroPreset].sets} 组 · 休息`)
        : null;

    const themeColor = getSoulAttribute(selectedAction?.color_type || habit?.color_type || 'pure')?.color || '#6366F1';

    if (!visible) return null;

    // =============================================
    // 设置界面（深色主题）
    // =============================================
    if (phase === 'setup') {
        return (
            <Modal visible={visible} animationType="slide" transparent={true}>
                <View style={s.setupOverlay}>
                    <TouchableOpacity style={s.setupBackdrop} activeOpacity={1} onPress={resetAndClose} />
                    <View style={s.setupCard}>
                        {/* 拖拽条 */}
                        <View style={s.dragHandle} />

                        {/* Header */}
                        <View style={s.setupHeader}>
                            <TouchableOpacity onPress={resetAndClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                                <Ionicons name="close" size={22} color="rgba(255,255,255,0.5)" />
                            </TouchableOpacity>
                            <Text style={s.setupTitle}>专注</Text>
                            <View style={{ width: 22 }} />
                        </View>

                        {/* 模式标签 */}
                        <View style={s.modeTabs}>
                            {[
                                { key: 'stopwatch', label: '正计时' },
                                { key: 'countdown', label: '倒计时' },
                                { key: 'pomodoro', label: '番茄钟' },
                                { key: 'retroactive', label: '补录' },
                            ].map(tab => (
                                <TouchableOpacity
                                    key={tab.key}
                                    style={s.modeTab}
                                    onPress={() => setMode(tab.key)}
                                >
                                    <Text style={[
                                        s.modeTabText,
                                        mode === tab.key && s.modeTabTextActive,
                                    ]}>{tab.label}</Text>
                                    {mode === tab.key && <View style={[s.modeTabBar, { backgroundColor: themeColor }]} />}
                                </TouchableOpacity>
                            ))}
                        </View>

                        {/* 内容区 */}
                        <View style={s.setupContent}>
                            {mode === 'countdown' && (
                                <View style={s.wheelArea}>
                                    <WheelPicker selectedValue={targetMinutes} onValueChange={setTargetMinutes} />
                                    <Text style={s.wheelUnit}>分钟</Text>
                                </View>
                            )}
                            {mode === 'stopwatch' && (
                                <View style={s.stopwatchHint}>
                                    <Ionicons name="infinite" size={40} color="rgba(255,255,255,0.12)" />
                                    <Text style={s.stopwatchText}>自由计时，随时结束</Text>
                                </View>
                            )}
                            {mode === 'pomodoro' && (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.pomodoroScroll}>
                                    {POMODORO_PRESETS.map((preset, i) => {
                                        const isActive = pomodoroPreset === i;
                                        const totalMin = preset.work * preset.sets + preset.rest * (preset.sets - 1);
                                        return (
                                            <TouchableOpacity
                                                key={i}
                                                style={[
                                                    s.pomodoroCard,
                                                    isActive && { borderColor: themeColor, backgroundColor: themeColor + '18' },
                                                ]}
                                                onPress={() => setPomodoroPreset(i)}
                                            >
                                                <Text style={[
                                                    s.pomodoroCardTitle,
                                                    isActive && { color: themeColor },
                                                ]}>{preset.label}</Text>
                                                <Text style={s.pomodoroCardSub}>
                                                    {preset.work}' × {preset.sets}组 × {preset.rest}' 休息
                                                </Text>
                                                <Text style={[s.pomodoroCardTotal, isActive && { color: themeColor + 'AA' }]}>
                                                    总计 ≈ {totalMin} 分钟
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            )}
                            {mode === 'retroactive' && (
                                <RetroactiveForm
                                    retroStart={retroStart}
                                    retroEnd={retroEnd}
                                    onChangeStart={setRetroStart}
                                    onChangeEnd={setRetroEnd}
                                    themeColor={themeColor}
                                />
                            )}
                        </View>

                        {/* 关联行动 */}
                        <View style={s.actionSection}>
                            <Text style={s.actionSectionTitle}>
                                {selectedAction ? '• 关联行动' : '• 选择行动'}
                            </Text>
                            {availableActions.length > 0 ? (
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.actionScroll}>
                                    {availableActions.map(action => {
                                        const isSelected = selectedAction?.id === action.id;
                                        const color = getSoulAttribute(action.color_type)?.color || '#6366F1';
                                        return (
                                            <TouchableOpacity
                                                key={action.id}
                                                style={[
                                                    s.actionChip,
                                                    isSelected && { backgroundColor: color + '20', borderColor: color },
                                                    action._isChecked && { opacity: 0.4 },
                                                ]}
                                                onPress={() => setSelectedAction(action)}
                                                activeOpacity={0.7}
                                            >
                                                <View style={[s.actionChipDot, { backgroundColor: color }]} />
                                                <Text style={[
                                                    s.actionChipText,
                                                    isSelected && { color: '#FFF' },
                                                ]} numberOfLines={1}>{action.title}</Text>
                                                {action._isChecked && (
                                                    <Ionicons name="checkmark-circle" size={14} color="#34C759" style={{ marginLeft: 4 }} />
                                                )}
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            ) : (
                                <Text style={s.noActionHint}>暂无今日行动</Text>
                            )}
                        </View>

                        {/* 开始/保存按钮 */}
                        {mode === 'retroactive' ? (
                            <TouchableOpacity
                                style={[s.startBtn, { backgroundColor: themeColor }]}
                                onPress={async () => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                    await saveRetroactive();
                                }}
                                activeOpacity={0.8}
                            >
                                <Ionicons name="checkmark" size={18} color="#FFF" />
                                <Text style={s.startBtnText}>保存补录</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={[s.startBtn, { backgroundColor: themeColor }]}
                                onPress={() => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                    startTimer();
                                }}
                                activeOpacity={0.8}
                            >
                                <Ionicons name="play" size={18} color="#FFF" />
                                <Text style={s.startBtnText}>开始专注</Text>
                            </TouchableOpacity>
                        )}

                        <View style={{ height: 16 }} />
                    </View>
                </View>
            </Modal>
        );
    }

    // =============================================
    // 计时界面
    // =============================================
    return (
        <Modal visible={visible} animationType="fade" presentationStyle="fullScreen">
            <SafeAreaView style={s.runRoot}>
                {/* Header */}
                <View style={s.runHeader}>
                    <TouchableOpacity onPress={() => {
                        if (isRunning || elapsed > 0) {
                            Alert.alert('退出专注？', '当前专注将不会被保存。', [
                                { text: '继续专注', style: 'cancel' },
                                { text: '退出', style: 'destructive', onPress: resetAndClose },
                            ]);
                        } else {
                            resetAndClose();
                        }
                    }}>
                        <Ionicons name="close" size={28} color="#999" />
                    </TouchableOpacity>
                    <Text style={s.runHeaderTitle} numberOfLines={1}>
                        {selectedAction?.title || habit?.title || '专注'}
                    </Text>
                    <View style={{ width: 28 }} />
                </View>

                {/* 圆环 + 时间 */}
                <View style={s.ringContainer}>
                    <View style={s.ringBg} />
                    <View style={[s.ringProgress, {
                        borderColor: themeColor,
                        transform: [{ rotate: `${progress * 360 - 45}deg` }],
                    }]} />
                    <View style={s.ringCenter}>
                        <Text style={[s.timeText, { color: themeColor }]}>
                            {displayTime}
                        </Text>
                        <Text style={s.timeLabel}>
                            {mode === 'pomodoro'
                                ? pomodoroLabel
                                : (mode === 'stopwatch' ? '已专注' : '剩余')}
                        </Text>
                    </View>
                </View>

                {/* 感悟 */}
                {showNoteInput && (
                    <View style={s.noteArea}>
                        <Text style={s.notePrompt}>这段沉浸中，浮现了什么？</Text>
                        <TextInput
                            style={s.noteInput}
                            value={note}
                            onChangeText={setNote}
                            placeholder="写下一句话…（可跳过）"
                            placeholderTextColor="#CCC"
                            multiline
                            maxLength={200}
                            autoFocus
                        />
                        <TouchableOpacity
                            style={[s.saveBtn, { backgroundColor: themeColor }]}
                            onPress={saveAndClose}
                        >
                            <Text style={s.saveBtnText}>
                                {note.trim() ? '保存感悟并结束' : '跳过，直接结束'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* 控制 */}
                {!showNoteInput && (
                    <View style={s.controls}>
                        {isRunning && (
                            <View style={s.runControls}>
                                <TouchableOpacity
                                    style={[s.ctrlBtn, { backgroundColor: '#FF9500' }]}
                                    onPress={pauseTimer}
                                >
                                    <Ionicons name="pause" size={24} color="#FFF" />
                                    <Text style={s.ctrlBtnText}>暂停</Text>
                                </TouchableOpacity>
                                {mode === 'stopwatch' && (
                                    <TouchableOpacity
                                        style={[s.ctrlBtn, { backgroundColor: '#34C759' }]}
                                        onPress={finishSession}
                                    >
                                        <Ionicons name="checkmark" size={24} color="#FFF" />
                                        <Text style={s.ctrlBtnText}>完成</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    style={[s.ctrlBtn, { backgroundColor: '#FF3B30' }]}
                                    onPress={stopTimer}
                                >
                                    <Ionicons name="stop" size={24} color="#FFF" />
                                    <Text style={s.ctrlBtnText}>放弃</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {!isRunning && elapsed === 0 && (
                            <TouchableOpacity
                                style={[s.bigStartBtn, { backgroundColor: themeColor }]}
                                onPress={startTimer}
                            >
                                <Ionicons name="play" size={28} color="#FFF" />
                            </TouchableOpacity>
                        )}

                        {!isRunning && elapsed > 0 && !isFinished && (
                            <View style={s.runControls}>
                                <TouchableOpacity
                                    style={[s.ctrlBtn, { backgroundColor: themeColor }]}
                                    onPress={startTimer}
                                >
                                    <Ionicons name="play" size={24} color="#FFF" />
                                    <Text style={s.ctrlBtnText}>继续</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[s.ctrlBtn, { backgroundColor: '#34C759' }]}
                                    onPress={finishSession}
                                >
                                    <Ionicons name="checkmark" size={24} color="#FFF" />
                                    <Text style={s.ctrlBtnText}>完成</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[s.ctrlBtn, { backgroundColor: '#FF3B30' }]}
                                    onPress={stopTimer}
                                >
                                    <Ionicons name="stop" size={24} color="#FFF" />
                                    <Text style={s.ctrlBtnText}>放弃</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}
            </SafeAreaView>
        </Modal>
    );
};

// =============================================
// 样式
// =============================================
const s = StyleSheet.create({
    // ===== 设置界面 =====
    setupOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    setupBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },
    setupCard: {
        backgroundColor: '#1C1C1E',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingBottom: 20,
    },
    dragHandle: {
        width: 36,
        height: 4,
        borderRadius: 2,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignSelf: 'center',
        marginTop: 10,
        marginBottom: 4,
    },
    setupHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    setupTitle: {
        fontSize: 17,
        fontWeight: '700',
        color: '#FFFFFF',
    },

    // 模式标签
    modeTabs: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 20,
        marginTop: 4,
    },
    modeTab: {
        alignItems: 'center',
        paddingVertical: 8,
        paddingHorizontal: 14,
    },
    modeTabText: {
        fontSize: 14,
        fontWeight: '500',
        color: 'rgba(255,255,255,0.4)',
    },
    modeTabTextActive: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    modeTabBar: {
        width: 20,
        height: 3,
        borderRadius: 1.5,
        marginTop: 6,
    },

    // 内容区
    setupContent: {
        justifyContent: 'center',
        paddingVertical: 16,
        minHeight: 160,
    },

    // 滚轮区
    wheelArea: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    wheelUnit: {
        fontSize: 18,
        fontWeight: '500',
        color: '#6366F1',
        marginLeft: 12,
    },

    // 正计时提示
    stopwatchHint: {
        alignItems: 'center',
        gap: 8,
        paddingVertical: 20,
    },
    stopwatchText: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.35)',
        fontWeight: '400',
    },

    // 番茄钟预设
    pomodoroScroll: {
        paddingHorizontal: 20,
        gap: 10,
    },
    pomodoroCard: {
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        minWidth: 100,
        alignItems: 'center',
    },
    pomodoroCardTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FFF',
        marginBottom: 2,
    },
    pomodoroCardSub: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.4)',
    },
    pomodoroCardTotal: {
        fontSize: 10,
        color: 'rgba(255,255,255,0.25)',
        marginTop: 4,
    },

    // 行动选择区
    actionSection: {
        paddingBottom: 12,
    },
    actionSectionTitle: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.45)',
        marginBottom: 8,
        paddingHorizontal: 20,
    },
    actionScroll: {
        paddingHorizontal: 18,
        gap: 8,
    },
    actionChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 20,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    actionChipDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    actionChipText: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '500',
        maxWidth: 120,
    },
    noActionHint: {
        fontSize: 14,
        color: 'rgba(255,255,255,0.3)',
        textAlign: 'center',
        paddingVertical: 12,
    },

    // 开始按钮
    startBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 24,
        gap: 6,
    },
    startBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFF',
    },

    // ===== 计时界面 =====
    runRoot: {
        flex: 1,
        backgroundColor: '#FAFBFC',
    },
    runHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    runHeaderTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 12,
    },

    // 圆环
    ringContainer: {
        width: SCREEN_WIDTH * 0.6,
        height: SCREEN_WIDTH * 0.6,
        alignSelf: 'center',
        marginTop: 50,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ringBg: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: SCREEN_WIDTH * 0.3,
        borderWidth: 8,
        borderColor: '#F0F0F5',
    },
    ringProgress: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: SCREEN_WIDTH * 0.3,
        borderWidth: 8,
        borderLeftColor: 'transparent',
        borderBottomColor: 'transparent',
    },
    ringCenter: {
        alignItems: 'center',
    },
    timeText: {
        fontSize: 52,
        fontWeight: '200',
        fontVariant: ['tabular-nums'],
        letterSpacing: 2,
    },
    timeLabel: {
        fontSize: 14,
        color: '#999',
        marginTop: 4,
    },

    // 感悟
    noteArea: {
        paddingHorizontal: 24,
        marginTop: 24,
    },
    notePrompt: {
        fontSize: 15,
        color: '#999',
        fontStyle: 'italic',
        textAlign: 'center',
        marginBottom: 12,
    },
    noteInput: {
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 14,
        fontSize: 15,
        color: '#333',
        minHeight: 60,
        textAlignVertical: 'top',
        borderWidth: 1,
        borderColor: '#E8E8ED',
    },
    saveBtn: {
        marginTop: 16,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },

    // 控制
    controls: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: 60,
        alignItems: 'center',
    },
    bigStartBtn: {
        width: 72,
        height: 72,
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
    },
    runControls: {
        flexDirection: 'row',
        gap: 16,
    },
    ctrlBtn: {
        alignItems: 'center',
        paddingHorizontal: 22,
        paddingVertical: 14,
        borderRadius: 20,
        gap: 4,
        minWidth: 80,
    },
    ctrlBtnText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '500',
    },
});

export default FocusTimer;
