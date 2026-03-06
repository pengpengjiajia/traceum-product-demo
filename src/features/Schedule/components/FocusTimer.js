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
    View, Text, Modal, TouchableOpacity, ScrollView,
    Alert, TextInput, Dimensions, SafeAreaView,
    Animated, PanResponder, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { saveFocusSession, getTodayFocusStats } from '@shared/database';
import { getSoulAttribute } from '@shared/theme/constants';
import s from './FocusTimer.styles';
import { WheelPicker } from './FocusWheelPicker';
import RetroactiveForm from './RetroactiveForm';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// 时间选项（分钟）：1, 5, 10, 15, 20 ... 120
const MINUTE_OPTIONS = [1];
for (let i = 5; i <= 120; i += 5) MINUTE_OPTIONS.push(i);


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

export default FocusTimer;
