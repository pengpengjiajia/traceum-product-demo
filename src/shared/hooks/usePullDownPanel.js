/**
 * usePullDownPanel — 下拉弹出面板 Hook（两段式）
 *
 * ScrollView 顶部过度下拉 → 面板弹出
 *
 * 两段式交互：
 *   Stage 1: 轻拉 (>80px)  → 单行横滚模式（panelAnim → STAGE1_MAX）
 *   Stage 2: 继续拉 (>150px) → 多行网格完全展开（panelAnim → STAGE2_MAX）
 *   面板已打开时再下拉 → 收起
 *
 * 返回值新增 expandLevel: 0=收起, 1=单行, 2=完全展开
 */

import { useRef, useCallback, useState } from 'react';
import { Animated } from 'react-native';
import * as Haptics from 'expo-haptics';

const THRESHOLD_1 = 80;     // 第一段阈值
const THRESHOLD_2 = 150;    // 第二段阈值
const STAGE1_MAX = 120;     // 单行横滚高度
const STAGE2_MAX = 340;     // 多行网格完全展开高度

export default function usePullDownPanel() {
    const panelAnim = useRef(new Animated.Value(0)).current;
    const isOpenRef = useRef(false);
    const expandLevelRef = useRef(0); // 0=closed, 1=stage1, 2=stage2
    const [expandLevel, setExpandLevel] = useState(0);
    const hinted1Ref = useRef(false);
    const hinted2Ref = useRef(false);
    const trackValue = useRef(0);

    // ─── 跟踪滚动 ───
    const onScroll = useCallback((e) => {
        const offsetY = e.nativeEvent.contentOffset.y;

        if (isOpenRef.current) return; // 面板已开 → 不跟踪

        if (offsetY < 0) {
            const pull = Math.abs(offsetY);
            const clamped = Math.min(pull, STAGE2_MAX);
            panelAnim.setValue(clamped);
            trackValue.current = clamped;

            // 第一段触觉提示
            if (pull > THRESHOLD_1 && !hinted1Ref.current) {
                hinted1Ref.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            if (pull <= THRESHOLD_1) {
                hinted1Ref.current = false;
            }

            // 第二段触觉提示
            if (pull > THRESHOLD_2 && !hinted2Ref.current) {
                hinted2Ref.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            }
            if (pull <= THRESHOLD_2) {
                hinted2Ref.current = false;
            }
        } else {
            if (trackValue.current > 0) {
                panelAnim.setValue(0);
                trackValue.current = 0;
                hinted1Ref.current = false;
                hinted2Ref.current = false;
            }
        }
    }, [panelAnim]);

    // ─── 松手决策 ───
    const onScrollEndDrag = useCallback((e) => {
        const offsetY = e.nativeEvent.contentOffset.y;

        if (isOpenRef.current) {
            // 面板已打开 → 再下拉即收起
            if (offsetY < -20) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                isOpenRef.current = false;
                expandLevelRef.current = 0;
                setExpandLevel(0);
                Animated.spring(panelAnim, {
                    toValue: 0,
                    useNativeDriver: false,
                    speed: 20,
                    bounciness: 4,
                }).start();
            }
            return;
        }

        // 面板未打开
        const pull = Math.abs(offsetY);

        if (pull > THRESHOLD_2) {
            // 超过第二阈值 → 完全展开
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            isOpenRef.current = true;
            expandLevelRef.current = 2;
            setExpandLevel(2);
            Animated.spring(panelAnim, {
                toValue: STAGE2_MAX,
                useNativeDriver: false,
                speed: 14,
                bounciness: 6,
            }).start();
        } else if (pull > THRESHOLD_1) {
            // 超过第一阈值 → 单行模式
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            isOpenRef.current = true;
            expandLevelRef.current = 1;
            setExpandLevel(1);
            Animated.spring(panelAnim, {
                toValue: STAGE1_MAX,
                useNativeDriver: false,
                speed: 14,
                bounciness: 6,
            }).start();
        } else if (trackValue.current > 0) {
            // 未超阈值 → 弹回
            Animated.spring(panelAnim, {
                toValue: 0,
                useNativeDriver: false,
                speed: 20,
                bounciness: 0,
            }).start(() => {
                trackValue.current = 0;
            });
        }
        hinted1Ref.current = false;
        hinted2Ref.current = false;
    }, [panelAnim]);

    // ─── 手动关闭 ───
    const close = useCallback(() => {
        isOpenRef.current = false;
        expandLevelRef.current = 0;
        setExpandLevel(0);
        Animated.spring(panelAnim, {
            toValue: 0,
            useNativeDriver: false,
            speed: 20,
            bounciness: 4,
        }).start();
    }, [panelAnim]);

    // ─── 切换展开等级（从 stage1 手动切到 stage2） ───
    const toggleExpand = useCallback(() => {
        if (expandLevelRef.current === 1) {
            expandLevelRef.current = 2;
            setExpandLevel(2);
            Animated.spring(panelAnim, {
                toValue: STAGE2_MAX,
                useNativeDriver: false,
                speed: 14,
                bounciness: 4,
            }).start();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else if (expandLevelRef.current === 2) {
            expandLevelRef.current = 1;
            setExpandLevel(1);
            Animated.spring(panelAnim, {
                toValue: STAGE1_MAX,
                useNativeDriver: false,
                speed: 14,
                bounciness: 4,
            }).start();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
    }, [panelAnim]);

    return {
        panelAnim,
        isOpen: isOpenRef,
        expandLevel,     // 0=收起, 1=单行, 2=完全展开
        onScroll,
        onScrollEndDrag,
        close,
        toggleExpand,    // 手动切换展开等级
    };
}
