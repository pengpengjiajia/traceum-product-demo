/**
 * useTimeRiverExplore — 时间河流探索交互层
 *
 * 从 TimeRiver.js 抽离：
 *   - 长按探索状态机 (Idle → Exploring → Linger → Idle)
 *   - 单 PanResponder（统一 tap + 长按 + 拖拽）
 *   - 探索游标动画 (fade in/out)
 *   - 寄生珠命中检测
 *   - xToDateInfo 坐标→日期映射
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { PanResponder, Animated, LayoutAnimation, Easing } from 'react-native';
import * as Haptics from 'expo-haptics';

const EXPLORE_LONG_PRESS_MS = 400;
const EXPLORE_DRAG_THRESHOLD = 6;
const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/**
 * useTimeRiverExplore — 探索交互 Hook
 */
export default function useTimeRiverExplore({
    realPts,
    textureHitTargets,
    dateWindow,
    coords,
    isWeekNavActive,
    // Callbacks
    onPress,
    onDayPress,
    onScrollLock,
    onExploreTime,
    onPearlPress,
}) {
    const { PAD_X, colW, stepX } = coords;

    // ── 探索状态 ──
    const [isExploring, setIsExploring] = useState(false);
    const [exploreX, setExploreX] = useState(0);
    const [exploreDate, setExploreDate] = useState(null);
    const [explorePearl, setExplorePearl] = useState(null);
    const exploreLongPressTimer = useRef(null);
    const exploreLingerTimer = useRef(null);
    const exploreActivated = useRef(false);
    const lastExploreDateRef = useRef(null);

    // ── 探索游标淡入淡出 ──
    const exploreOpacityAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(exploreOpacityAnim, {
            toValue: isExploring ? 1 : 0,
            duration: isExploring ? 200 : 300,
            useNativeDriver: true,
            easing: isExploring ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
        }).start();
    }, [isExploring, exploreOpacityAnim]);

    const exploreStartX = useRef(0);
    const wasDragRef = useRef(false);

    // ── 日期格式化 ──
    const formatExploreDate = useCallback((dateStr) => {
        if (!dateStr) return '';
        const [, m, d] = dateStr.split('-');
        const dt = new Date(dateStr + 'T00:00:00');
        return `${parseInt(m)}/${parseInt(d)} ${WEEKDAY_NAMES[dt.getDay()]}`;
    }, []);

    // ── X → { dateStr, dayIdx, dayProgress } ──
    const xToDateInfo = useCallback((locationX) => {
        const idx = isWeekNavActive
            ? Math.floor(locationX / colW)
            : Math.round(locationX / stepX);
        const clamped = Math.min(Math.max(idx, 0), dateWindow.length - 1);
        const dayStartX = isWeekNavActive ? clamped * colW : clamped * stepX - stepX / 2;
        const dayEndX = isWeekNavActive ? (clamped + 1) * colW : clamped * stepX + stepX / 2;
        const dayProgress = Math.max(0, Math.min(1, (locationX - dayStartX) / Math.max(dayEndX - dayStartX, 1)));
        return {
            date: dateWindow[clamped]?.date || null,
            dayIdx: clamped,
            dayProgress,
        };
    }, [isWeekNavActive, colW, stepX, dateWindow]);

    // ── Ref-Sync：所有回调通过 ref 读取，避免 PanResponder 闭包陈旧 ──
    const onPressRef = useRef(onPress);
    const onDayPressRef = useRef(onDayPress);
    const onScrollLockRef = useRef(onScrollLock);
    const onExploreTimeRef = useRef(onExploreTime);
    const onPearlPressRef = useRef(onPearlPress);
    const textureHitTargetsRef = useRef(textureHitTargets);
    const xToDateInfoRef = useRef(xToDateInfo);
    useEffect(() => { onPressRef.current = onPress; }, [onPress]);
    useEffect(() => { onDayPressRef.current = onDayPress; }, [onDayPress]);
    useEffect(() => { onScrollLockRef.current = onScrollLock; }, [onScrollLock]);
    useEffect(() => { onExploreTimeRef.current = onExploreTime; }, [onExploreTime]);
    useEffect(() => { onPearlPressRef.current = onPearlPress; }, [onPearlPress]);
    useEffect(() => { textureHitTargetsRef.current = textureHitTargets; }, [textureHitTargets]);
    useEffect(() => { xToDateInfoRef.current = xToDateInfo; }, [xToDateInfo]);

    // ── 寄生珠命中检测 ──
    const findNearestPearl = (lx) => {
        const hits = textureHitTargetsRef.current;
        if (!hits || hits.length === 0) return null;
        let nearest = null;
        let minD = 12; // 12px hitbox
        for (const t of hits) {
            const d = Math.abs(t.x - PAD_X - lx);
            if (d < minD) {
                minD = d;
                nearest = t;
            }
        }
        return nearest;
    };

    // ── 悬浮卡片点击处理（清除探索状态 + 跳转） ──
    const handlePearlCardPress = useCallback(() => {
        if (exploreLingerTimer.current) {
            clearTimeout(exploreLingerTimer.current);
            exploreLingerTimer.current = null;
        }
        setIsExploring(false);
        const pearl = explorePearl;
        setExplorePearl(null);
        onPearlPressRef.current?.(pearl);
    }, [explorePearl]);

    // ── PanResponder ──
    const explorePanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderTerminationRequest: () => !exploreActivated.current,
            onPanResponderGrant: (evt) => {
                const lx = evt.nativeEvent.locationX;
                exploreStartX.current = lx;
                wasDragRef.current = false;
                exploreActivated.current = false;
                lastExploreDateRef.current = null;

                if (exploreLongPressTimer.current) clearTimeout(exploreLongPressTimer.current);
                if (exploreLingerTimer.current) {
                    clearTimeout(exploreLingerTimer.current);
                    exploreLingerTimer.current = null;
                }
                exploreLongPressTimer.current = setTimeout(() => {
                    exploreActivated.current = true;
                    const info = xToDateInfoRef.current(lx);
                    lastExploreDateRef.current = info.date;
                    setIsExploring(true);
                    setExploreX(lx);
                    setExploreDate(info.date);
                    setExplorePearl(findNearestPearl(lx));
                    onScrollLockRef.current?.(true);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    if (info.date) {
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        onDayPressRef.current?.(info.date);
                        onExploreTimeRef.current?.(Math.round(info.dayProgress * 1440));
                    }
                }, EXPLORE_LONG_PRESS_MS);
            },
            onPanResponderMove: (evt, gestureState) => {
                const lx = evt.nativeEvent.locationX;
                const dx = Math.abs(lx - exploreStartX.current);
                const dy = Math.abs(gestureState.dy);

                if ((dx > EXPLORE_DRAG_THRESHOLD || dy > EXPLORE_DRAG_THRESHOLD) && !exploreActivated.current) {
                    if (exploreLongPressTimer.current) {
                        clearTimeout(exploreLongPressTimer.current);
                        exploreLongPressTimer.current = null;
                    }
                    wasDragRef.current = true;
                    return;
                }

                if (exploreActivated.current) {
                    const info = xToDateInfoRef.current(lx);
                    setExploreX(lx);
                    setExploreDate(info.date);
                    setExplorePearl(findNearestPearl(lx));
                    onExploreTimeRef.current?.(Math.round(info.dayProgress * 1440));
                    if (info.date && info.date !== lastExploreDateRef.current) {
                        lastExploreDateRef.current = info.date;
                        Haptics.selectionAsync();
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        onDayPressRef.current?.(info.date);
                    }
                }
            },
            onPanResponderRelease: (evt) => {
                if (exploreLongPressTimer.current) {
                    clearTimeout(exploreLongPressTimer.current);
                    exploreLongPressTimer.current = null;
                }

                if (exploreActivated.current) {
                    exploreActivated.current = false;
                    onScrollLockRef.current?.(false);
                    onExploreTimeRef.current?.(null);
                    if (exploreLingerTimer.current) clearTimeout(exploreLingerTimer.current);
                    exploreLingerTimer.current = setTimeout(() => {
                        setIsExploring(false);
                        setExplorePearl(null);
                        exploreLingerTimer.current = null;
                    }, 2000);
                    return;
                }

                if (!wasDragRef.current) {
                    onPressRef.current?.();
                }
            },
            onPanResponderTerminate: () => {
                if (exploreLongPressTimer.current) {
                    clearTimeout(exploreLongPressTimer.current);
                    exploreLongPressTimer.current = null;
                }
                if (exploreActivated.current) {
                    exploreActivated.current = false;
                    onScrollLockRef.current?.(false);
                    onExploreTimeRef.current?.(null);
                    if (exploreLingerTimer.current) clearTimeout(exploreLingerTimer.current);
                    exploreLingerTimer.current = setTimeout(() => {
                        setIsExploring(false);
                        setExplorePearl(null);
                        exploreLingerTimer.current = null;
                    }, 2000);
                }
            },
        })
    ).current;

    return {
        isExploring,
        exploreX,
        exploreDate,
        explorePearl,
        exploreOpacityAnim,
        explorePanResponder,
        formatExploreDate,
        xToDateInfo,
        handlePearlCardPress,
    };
}
