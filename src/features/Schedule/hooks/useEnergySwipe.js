/**
 * useEnergySwipe — 能量条滑动交互 Hook
 *
 * 交互流：
 *   1. 右滑 → 聚光灯展开 → 释放 → 打卡 → 聚光灯原地淡出(opacity)
 *   2. 长按已打卡行 → 聚光灯重新显现 → 可左滑取消
 *   3. 长按后松开不滑 → 聚光灯再淡出
 *
 * @param {Object} opts
 * @param {Object}   opts.action        - 行动对象
 * @param {boolean}  opts.checked       - 是否已打卡
 * @param {string}   opts.selectedDate  - 当前日期
 * @param {Function} opts.onEnergyFill  - 拖拽打卡回调 (actionId, minutes)
 * @param {Function} opts.onPress       - 点击回调 (action, type)
 * @param {Function} opts.onScrollLock  - 锁定滚动回调 (locked)
 * @param {Function} opts.onCancelCheckIn - 取消打卡回调 (action, date)
 */

import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { updateHabitMood } from '@shared/database';
import { getTodayDate } from "@shared/utils/date";

const THRESHOLD = 10;
const CANCEL_DISTANCE = 60;
const LONG_PRESS_MS = 400;
const CANCEL_ZONE_RATIO = 0.9; // 右滑超过 90% → 进入取消区

export default function useEnergySwipe({
    action, checked, selectedDate,
    onEnergyFill, onPress, onScrollLock, onCancelCheckIn,
}) {
    // ── Animated 驱动 ──
    const fillWidth = useRef(new Animated.Value(0)).current;
    const fillOpacity = useRef(new Animated.Value(1)).current;    // ★ 新增：控制淡出
    const rowWidth = useRef(0);
    const startX = useRef(0);
    const wasDrag = useRef(false);
    const lastTickMin = useRef(0);
    const currentMinutes = useRef(0);
    const currentRatio = useRef(0);
    const dragCheckedRef = useRef(false);
    const cancelIntent = useRef(false);
    const longPressTimer = useRef(null);       // ★ 长按计时器
    const longPressActivated = useRef(false);  // ★ 是否已触发长按

    const [displayMinutes, setDisplayMinutes] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [isInCancelZone, setIsInCancelZone] = useState(false);

    // ── 最大分钟数 ──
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
    useEffect(() => () => {
        if (moodTimer.current) clearTimeout(moodTimer.current);
        if (longPressTimer.current) clearTimeout(longPressTimer.current);
    }, []);

    const handleMoodSelect = useCallback(async (mood) => {
        if (moodTimer.current) clearTimeout(moodTimer.current);
        const dateStr = selectedDate || getTodayDate();
        await updateHabitMood(action.id, dateStr, mood);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Animated.timing(moodFade, { toValue: 0, duration: 200, useNativeDriver: true })
            .start(() => setShowMoodPicker(false));
    }, [action.id, selectedDate, moodFade]);

    // ── 淡出聚光灯 ──
    const fadeOutFill = useCallback((delay = 0) => {
        setTimeout(() => {
            Animated.timing(fillOpacity, {
                toValue: 0, duration: 600, useNativeDriver: false,
            }).start();
        }, delay);
    }, [fillOpacity]);

    // ── 手势处理器 ──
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
            currentRatio.current = 0;
            cancelIntent.current = false;
            longPressActivated.current = false;

            // ★ 已打卡 → 启动长按计时器
            if (checked) {
                if (longPressTimer.current) clearTimeout(longPressTimer.current);
                longPressTimer.current = setTimeout(() => {
                    longPressActivated.current = true;
                    // 聚光灯重新显现
                    fillWidth.setValue(rowWidth.current);
                    Animated.timing(fillOpacity, {
                        toValue: 1, duration: 250, useNativeDriver: false,
                    }).start();
                    setIsDragging(true);
                    onScrollLock?.(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }, LONG_PRESS_MS);
            }
        },
        onResponderMove: (evt) => {
            const dx = evt.nativeEvent.pageX - startX.current;

            // 移动了 → 取消长按计时（变成普通拖拽）
            if (Math.abs(dx) > THRESHOLD && longPressTimer.current && !longPressActivated.current) {
                clearTimeout(longPressTimer.current);
                longPressTimer.current = null;
            }

            if (Math.abs(dx) > THRESHOLD && rowWidth.current > 0) {
                // ★ 长按激活后的拖拽（左滑取消）
                if (longPressActivated.current) {
                    if (dx < 0) {
                        const absDx = Math.abs(dx);
                        const ratio = Math.max(0, 1 - absDx / (rowWidth.current * 0.4));
                        fillWidth.setValue(ratio * rowWidth.current);
                        currentRatio.current = ratio;
                        if (absDx > CANCEL_DISTANCE && !cancelIntent.current) {
                            cancelIntent.current = true;
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        } else if (absDx <= CANCEL_DISTANCE && cancelIntent.current) {
                            cancelIntent.current = false;
                        }
                    }
                    return;
                }

                // 正常模式（未打卡）
                if (!wasDrag.current) {
                    wasDrag.current = true;
                    setIsDragging(true);
                    onScrollLock?.(true);
                    fillOpacity.setValue(1);  // 确保不透明
                }
                if (dx > 0) {
                    // 向右拖→填充能量
                    const ratio = Math.min(1, dx / rowWidth.current);
                    const mins = Math.max(1, Math.round(ratio * maxMinutes));
                    fillWidth.setValue(ratio * rowWidth.current);
                    currentMinutes.current = mins;
                    currentRatio.current = ratio;
                    cancelIntent.current = false;

                    // ★ 已打卡 + 滑到最右 10% → 进入取消区
                    if (checked && ratio >= CANCEL_ZONE_RATIO) {
                        if (!cancelIntent.current) {
                            cancelIntent.current = true;
                            setIsInCancelZone(true);
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        }
                    } else {
                        if (cancelIntent.current) {
                            cancelIntent.current = false;
                            setIsInCancelZone(false);
                        }
                        const tick5 = Math.floor(mins / 5);
                        if (tick5 !== lastTickMin.current) {
                            lastTickMin.current = tick5;
                            setDisplayMinutes(mins);
                            Haptics.selectionAsync();
                        }
                    }
                }
            }
        },
        onResponderRelease: async () => {
            onScrollLock?.(false);
            // 清理长按计时器
            if (longPressTimer.current) {
                clearTimeout(longPressTimer.current);
                longPressTimer.current = null;
            }

            // ★ 长按激活后释放
            if (longPressActivated.current) {
                longPressActivated.current = false;
                if (cancelIntent.current) {
                    // 左滑取消打卡
                    cancelIntent.current = false;
                    fillWidth.setValue(0);
                    fillOpacity.setValue(1);
                    setIsDragging(false);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    if (onCancelCheckIn) await onCancelCheckIn(action, selectedDate);
                } else {
                    // 没滑 → 聚光灯再淡出
                    setIsDragging(false);
                    fadeOutFill(0);
                }
                return;
            }

            if (wasDrag.current) {
                // ★ 已打卡 + 滑到取消区 → 取消打卡
                if (cancelIntent.current && checked) {
                    cancelIntent.current = false;
                    setIsInCancelZone(false);
                    fillWidth.setValue(0);
                    fillOpacity.setValue(1);
                    setIsDragging(false);
                    setDisplayMinutes(0);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    if (onCancelCheckIn) await onCancelCheckIn(action, selectedDate);
                    return;
                }
                // 右滑打卡
                if (currentMinutes.current > 0) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    const mins = currentMinutes.current;
                    setIsDragging(false);
                    setIsInCancelZone(false);
                    setDisplayMinutes(0);
                    dragCheckedRef.current = true;
                    if (onEnergyFill) await onEnergyFill(action.id, mins);
                    // ★ 聚光灯保持 500ms → opacity 淡出
                    fadeOutFill(500);
                    setShowMoodPicker(true);
                    Animated.timing(moodFade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
                    moodTimer.current = setTimeout(() => {
                        Animated.timing(moodFade, { toValue: 0, duration: 200, useNativeDriver: true })
                            .start(() => setShowMoodPicker(false));
                    }, 4000);
                    return;
                }
            }
            fillWidth.setValue(0);
            setIsDragging(false);
            setIsInCancelZone(false);
            setDisplayMinutes(0);
            if (!wasDrag.current && !checked) onPress(action, 'habit');
            // 已打卡 + 短按（非长按）→ 也进入详情
            if (!wasDrag.current && checked) onPress(action, 'habit');
        },
        onResponderTerminate: async () => {
            onScrollLock?.(false);
            if (longPressTimer.current) {
                clearTimeout(longPressTimer.current);
                longPressTimer.current = null;
            }
            if (longPressActivated.current) {
                longPressActivated.current = false;
                if (cancelIntent.current) {
                    cancelIntent.current = false;
                    fillWidth.setValue(0);
                    fillOpacity.setValue(1);
                    setIsDragging(false);
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    if (onCancelCheckIn) await onCancelCheckIn(action, selectedDate);
                } else {
                    setIsDragging(false);
                    fadeOutFill(0);
                }
                return;
            }
            fillWidth.setValue(0);
            setIsDragging(false);
            setDisplayMinutes(0);
        },
    }), [action, maxMinutes, onPress, onEnergyFill, moodFade, fillWidth, fillOpacity, onScrollLock, onCancelCheckIn, checked, selectedDate, fadeOutFill]);

    // ── checked 变化同步 ──
    useEffect(() => {
        if (checked && dragCheckedRef.current) {
            dragCheckedRef.current = false; // 拖拽打卡 → 保持位置（靠 fadeOutFill 消退）
        } else if (!checked) {
            fillWidth.setValue(0);
            fillOpacity.setValue(1);  // 重置透明度，为下次拖拽做准备
        }
    }, [checked, fillOpacity, fillWidth]);

    // ── onLayout 回调 ──
    const onRowLayout = useCallback((e) => {
        rowWidth.current = e.nativeEvent.layout.width;
    }, []);

    return {
        fillWidth, fillOpacity, isDragging, displayMinutes, isInCancelZone,
        showMoodPicker, moodFade, handleMoodSelect,
        panHandlers, onRowLayout,
    };
}
