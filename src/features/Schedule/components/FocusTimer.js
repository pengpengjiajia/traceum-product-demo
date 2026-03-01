/**
 * FocusTimer.js
 * 
 * 专注计时器 — 行动的「此在模式」
 * 支持正计时（自由专注）和倒计时（目标时长）两种模式
 * 完成时自动打卡 + 可选感悟记录
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, StyleSheet, Modal, TouchableOpacity,
    Alert, TextInput, Dimensions, SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { saveFocusSession, getTodayFocusStats } from '@shared/database';
import { getSoulAttribute } from '@shared/theme/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const RING_SIZE = SCREEN_WIDTH * 0.6;
const RING_STROKE = 8;

// 默认倒计时时长选项（分钟）
const DURATION_OPTIONS = [15, 25, 30, 45, 60];

/**
 * 格式化秒数为 MM:SS
 */
const formatTime = (totalSeconds) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const FocusTimer = ({
    visible,
    onClose,
    habit,          // 行动对象
    onCheckIn,      // 打卡回调(planId, date, value, unit)
    onComplete,     // 专注完成后刷新回调
}) => {
    // ---- 计时核心状态 ----
    const [mode, setMode] = useState('countdown'); // 'stopwatch' | 'countdown'
    const [targetSeconds, setTargetSeconds] = useState(25 * 60); // 倒计时目标（秒）
    const [elapsed, setElapsed] = useState(0);       // 已流逝秒数
    const [isRunning, setIsRunning] = useState(false);
    const [isFinished, setIsFinished] = useState(false);

    // ---- 感悟 ----
    const [showNoteInput, setShowNoteInput] = useState(false);
    const [note, setNote] = useState('');

    // ---- 今日统计 ----
    const [todayStats, setTodayStats] = useState({ count: 0, totalMinutes: 0 });

    // ---- Ref（避免 setInterval 闭包问题） ----
    const intervalRef = useRef(null);
    const elapsedRef = useRef(0);
    const targetRef = useRef(25 * 60);
    const modeRef = useRef('countdown');

    // 加载今日统计
    useEffect(() => {
        if (visible && habit?.id) {
            getTodayFocusStats(habit.id).then(setTodayStats);
        }
    }, [visible, habit?.id]);

    // 重置状态
    useEffect(() => {
        if (visible) {
            setElapsed(0);
            elapsedRef.current = 0;
            setIsRunning(false);
            setIsFinished(false);
            setShowNoteInput(false);
            setNote('');
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [visible]);

    // 同步 ref
    useEffect(() => { targetRef.current = targetSeconds; }, [targetSeconds]);
    useEffect(() => { modeRef.current = mode; }, [mode]);

    // ---- 计时控制 ----
    const startTimer = useCallback(() => {
        if (isFinished) return;
        setIsRunning(true);
        intervalRef.current = setInterval(() => {
            elapsedRef.current += 1;
            setElapsed(elapsedRef.current);

            // 倒计时模式：到达目标时自动完成
            if (modeRef.current === 'countdown' && elapsedRef.current >= targetRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
                setIsRunning(false);
                setIsFinished(true);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
        }, 1000);
    }, [isFinished]);

    const pauseTimer = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        setIsRunning(false);
    }, []);

    const stopTimer = useCallback(() => {
        if (elapsedRef.current < 60) {
            // 不足 1 分钟，直接丢弃
            Alert.alert('专注时间太短', '不足 1 分钟，不会记录。', [
                { text: '好的', onPress: () => resetAndClose() }
            ]);
            return;
        }
        Alert.alert('结束专注', `已专注 ${formatTime(elapsedRef.current)}，是否保存？`, [
            { text: '不保存', style: 'cancel', onPress: () => resetAndClose() },
            { text: '保存', onPress: () => finishSession() },
        ]);
    }, []);

    const finishSession = useCallback(() => {
        pauseTimer();
        setIsFinished(true);
        setShowNoteInput(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, [pauseTimer]);

    // ---- 保存并关闭 ----
    const saveAndClose = useCallback(async () => {
        const duration = elapsedRef.current;
        if (duration < 60) {
            resetAndClose();
            return;
        }

        // 1. 保存专注记录
        await saveFocusSession(
            habit.id,
            duration,
            modeRef.current === 'countdown' ? targetRef.current : null,
            modeRef.current,
            note.trim() || null,
        );

        // 2. 自动打卡（以分钟为单位）
        if (onCheckIn) {
            const today = new Date().toISOString().split('T')[0];
            const minutes = Math.round(duration / 60);
            await onCheckIn(habit.id, today, minutes, 'min');
        }

        onComplete && onComplete();
        resetAndClose();
    }, [habit, note, onCheckIn, onComplete]);

    const resetAndClose = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;
        elapsedRef.current = 0;
        setElapsed(0);
        setIsRunning(false);
        setIsFinished(false);
        setShowNoteInput(false);
        setNote('');
        onClose();
    }, [onClose]);

    // ---- 显示时间 ----
    const displayTime = mode === 'countdown'
        ? formatTime(Math.max(0, targetSeconds - elapsed))
        : formatTime(elapsed);

    // ---- 圆环进度（0~1） ----
    const progress = mode === 'countdown'
        ? Math.min(1, elapsed / targetSeconds)
        : Math.min(1, elapsed / (60 * 60)); // 正计时以 1 小时为满环

    // ---- 主题色 ----
    const soul = getSoulAttribute(habit?.color_type || 'pure');
    const themeColor = soul?.main || '#007AFF';

    if (!visible) return null;

    return (
        <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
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
                    <Text style={styles.headerTitle} numberOfLines={1}>
                        {habit?.title || '专注'}
                    </Text>
                    <View style={{ width: 28 }} />
                </View>

                {/* 模式切换（仅未开始时可切换） */}
                {!isRunning && elapsed === 0 && !isFinished && (
                    <View style={styles.modeSwitch}>
                        <TouchableOpacity
                            style={[styles.modeBtn, mode === 'countdown' && { backgroundColor: themeColor }]}
                            onPress={() => setMode('countdown')}
                        >
                            <Text style={[styles.modeBtnText, mode === 'countdown' && styles.modeBtnTextActive]}>
                                倒计时
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.modeBtn, mode === 'stopwatch' && { backgroundColor: themeColor }]}
                            onPress={() => setMode('stopwatch')}
                        >
                            <Text style={[styles.modeBtnText, mode === 'stopwatch' && styles.modeBtnTextActive]}>
                                正计时
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* 倒计时时长选择（仅未开始时） */}
                {mode === 'countdown' && !isRunning && elapsed === 0 && !isFinished && (
                    <View style={styles.durationRow}>
                        {DURATION_OPTIONS.map(min => (
                            <TouchableOpacity
                                key={min}
                                style={[
                                    styles.durationBtn,
                                    targetSeconds === min * 60 && { backgroundColor: themeColor, borderColor: themeColor },
                                ]}
                                onPress={() => setTargetSeconds(min * 60)}
                            >
                                <Text style={[
                                    styles.durationBtnText,
                                    targetSeconds === min * 60 && { color: '#FFF' },
                                ]}>
                                    {min}分
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}

                {/* 圆环 + 时间 */}
                <View style={styles.ringContainer}>
                    {/* 背景环 */}
                    <View style={[styles.ring, { borderColor: '#F0F0F5' }]} />
                    {/* 进度环（简化实现：用旋转的半圆切割） */}
                    <View style={[styles.ring, styles.ringProgress, { borderColor: themeColor }]}>
                        <View style={[styles.ringMask, {
                            transform: [{ rotate: `${progress * 360}deg` }],
                            borderColor: themeColor,
                        }]} />
                    </View>
                    {/* 中心时间 */}
                    <View style={styles.ringCenter}>
                        <Text style={[styles.timeText, { color: themeColor }]}>
                            {displayTime}
                        </Text>
                        <Text style={styles.timeLabel}>
                            {mode === 'countdown' ? '剩余' : '已专注'}
                        </Text>
                    </View>
                </View>

                {/* 今日统计 */}
                <View style={styles.todayStats}>
                    <Ionicons name="flame" size={16} color="#FF9500" />
                    <Text style={styles.todayStatsText}>
                        今日已专注 {todayStats.totalMinutes} 分钟（{todayStats.count} 次）
                    </Text>
                </View>

                {/* 感悟输入（完成后显示） */}
                {showNoteInput && (
                    <View style={styles.noteContainer}>
                        <Text style={styles.notePrompt}>
                            这段沉浸中，浮现了什么？
                        </Text>
                        <TextInput
                            style={styles.noteInput}
                            value={note}
                            onChangeText={setNote}
                            placeholder="写下一句话…（可跳过）"
                            placeholderTextColor="#CCC"
                            multiline
                            maxLength={200}
                            autoFocus
                        />
                        <TouchableOpacity
                            style={[styles.saveBtn, { backgroundColor: themeColor }]}
                            onPress={saveAndClose}
                        >
                            <Text style={styles.saveBtnText}>
                                {note.trim() ? '保存感悟并结束' : '跳过，直接结束'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* 控制按钮 */}
                {!showNoteInput && (
                    <View style={styles.controls}>
                        {!isRunning && elapsed === 0 && (
                            <TouchableOpacity
                                style={[styles.mainBtn, { backgroundColor: themeColor }]}
                                onPress={startTimer}
                            >
                                <Ionicons name="play" size={32} color="#FFF" />
                                <Text style={styles.mainBtnText}>开始专注</Text>
                            </TouchableOpacity>
                        )}

                        {isRunning && (
                            <View style={styles.runningControls}>
                                <TouchableOpacity
                                    style={[styles.controlBtn, { backgroundColor: '#FF9500' }]}
                                    onPress={pauseTimer}
                                >
                                    <Ionicons name="pause" size={24} color="#FFF" />
                                    <Text style={styles.controlBtnText}>暂停</Text>
                                </TouchableOpacity>
                                {mode === 'stopwatch' && (
                                    <TouchableOpacity
                                        style={[styles.controlBtn, { backgroundColor: '#34C759' }]}
                                        onPress={finishSession}
                                    >
                                        <Ionicons name="checkmark" size={24} color="#FFF" />
                                        <Text style={styles.controlBtnText}>完成</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity
                                    style={[styles.controlBtn, { backgroundColor: '#FF3B30' }]}
                                    onPress={stopTimer}
                                >
                                    <Ionicons name="stop" size={24} color="#FFF" />
                                    <Text style={styles.controlBtnText}>放弃</Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {!isRunning && elapsed > 0 && !isFinished && (
                            <View style={styles.runningControls}>
                                <TouchableOpacity
                                    style={[styles.controlBtn, { backgroundColor: themeColor }]}
                                    onPress={startTimer}
                                >
                                    <Ionicons name="play" size={24} color="#FFF" />
                                    <Text style={styles.controlBtnText}>继续</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.controlBtn, { backgroundColor: '#34C759' }]}
                                    onPress={finishSession}
                                >
                                    <Ionicons name="checkmark" size={24} color="#FFF" />
                                    <Text style={styles.controlBtnText}>完成</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.controlBtn, { backgroundColor: '#FF3B30' }]}
                                    onPress={stopTimer}
                                >
                                    <Ionicons name="stop" size={24} color="#FFF" />
                                    <Text style={styles.controlBtnText}>放弃</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                )}
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAFBFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#1C1C1E',
        flex: 1,
        textAlign: 'center',
        marginHorizontal: 12,
    },

    // ---- 模式切换 ----
    modeSwitch: {
        flexDirection: 'row',
        alignSelf: 'center',
        backgroundColor: '#F0F0F5',
        borderRadius: 20,
        padding: 3,
        marginTop: 8,
    },
    modeBtn: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 18,
    },
    modeBtnText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '500',
    },
    modeBtnTextActive: {
        color: '#FFF',
    },

    // ---- 时长选择 ----
    durationRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 16,
        gap: 10,
    },
    durationBtn: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E0E0E5',
        backgroundColor: '#FFF',
    },
    durationBtnText: {
        fontSize: 13,
        color: '#666',
        fontWeight: '500',
    },

    // ---- 圆环 ----
    ringContainer: {
        width: RING_SIZE,
        height: RING_SIZE,
        alignSelf: 'center',
        marginTop: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ring: {
        position: 'absolute',
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: RING_SIZE / 2,
        borderWidth: RING_STROKE,
    },
    ringProgress: {
        position: 'absolute',
        width: RING_SIZE,
        height: RING_SIZE,
        borderRadius: RING_SIZE / 2,
        borderWidth: RING_STROKE,
        borderLeftColor: 'transparent',
        borderBottomColor: 'transparent',
        transform: [{ rotate: '-45deg' }],
    },
    ringMask: {
        // 占位，复杂圆环进度条可后续用 SVG 替换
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

    // ---- 今日统计 ----
    todayStats: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 24,
        gap: 6,
    },
    todayStatsText: {
        fontSize: 14,
        color: '#8E8E93',
    },

    // ---- 感悟输入 ----
    noteContainer: {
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

    // ---- 控制按钮 ----
    controls: {
        flex: 1,
        justifyContent: 'flex-end',
        paddingBottom: 60,
        alignItems: 'center',
    },
    mainBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 40,
        paddingVertical: 16,
        borderRadius: 30,
        gap: 10,
    },
    mainBtnText: {
        color: '#FFF',
        fontSize: 18,
        fontWeight: '600',
    },
    runningControls: {
        flexDirection: 'row',
        gap: 16,
    },
    controlBtn: {
        alignItems: 'center',
        paddingHorizontal: 22,
        paddingVertical: 14,
        borderRadius: 20,
        gap: 4,
        minWidth: 80,
    },
    controlBtnText: {
        color: '#FFF',
        fontSize: 12,
        fontWeight: '500',
    },
});

export default FocusTimer;
