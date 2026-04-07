/**
 * usePointerSystem.js — 意识指针：位置 + 手势
 *
 * 职责边界（仅这些，不多不少）：
 *   1. effectiveMins — 当前有效时间（拖拽 > 探索 > 当前时间）
 *   2. pointerY — 指针 Y 坐标（= timeToY(effectiveMins)）
 *   3. PanResponder — 拖拽手势（跟手指 + yToTime 二分搜索）
 *   4. 布局追踪 — 收集行动 onLayout，构建映射锚点
 *
 * 不在这里的东西（归属别处）：
 *   - displayTime / capsuleLabel → TidalFlowSection
 *   - sunriseY / sunsetY → TidalFlowSection
 *   - hintBounce 动画 → NowPointerOverlay
 *   - momentBubble 状态 → TidalFlowSection
 */

import { useMemo, useCallback, useRef, useState, useEffect } from 'react';
import { Animated, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
    DRAG_THRESHOLD,
    toMins, toTimeStr, getEndMins,
} from './BreathingTimeline.constants';
import { buildAnchors, timeToY, yToTime } from './timeMapping';

export default function usePointerSystem({
    timedActions,
    nowStr,
    isToday,
    exploreTimeMins,
    onScrollLock,
    onPointerTap,
    onTimeProgressChange,
}) {
    // ================================================================
    // ★ 拖拽状态
    // ================================================================
    const pointerDragY = useRef(new Animated.Value(0)).current;
    const [dragTimeStr, setDragTimeStr] = useState(null);
    const isDraggingPointer = useRef(false);
    const dragTimeRef = useRef(null);
    const dragPrevYRef = useRef(null);
    const dragRafId = useRef(null);
    const lastDragUpdateRef = useRef(0);
    const dragSafetyClearRef = useRef(null);

    // ================================================================
    // ★ effectiveMins — 唯一时间真相源
    //   优先级：拖拽 > TimeRiver 探索 > 当前时间 > 第一个行动
    // ================================================================
    const effectiveMins = useMemo(() => {
        if (dragTimeStr) return toMins(dragTimeStr);
        if (exploreTimeMins != null) return exploreTimeMins;
        if (isToday) return toMins(nowStr);
        return timedActions.length > 0 ? toMins(timedActions[0].start_time) : 0;
    }, [dragTimeStr, exploreTimeMins, isToday, nowStr, timedActions]);



    // ================================================================
    // ★ 布局追踪
    // ================================================================
    const actionLayoutsRef = useRef({});
    const containerHeightRef = useRef(0);
    const [layoutVersion, setLayoutVersion] = useState(0);

    const handleContainerLayout = useCallback((e) => {
        containerHeightRef.current = e.nativeEvent.layout.height;
        if (!isDraggingPointer.current) setLayoutVersion(v => v + 1);
    }, []);

    // 清理旧布局
    const prevTimedIdsRef = useRef('');
    useEffect(() => {
        const ids = timedActions.map(a => a.id).join(',');
        if (ids !== prevTimedIdsRef.current) {
            prevTimedIdsRef.current = ids;
            const currentIds = new Set(timedActions.map(a => a.id));
            Object.keys(actionLayoutsRef.current).forEach(key => {
                if (!currentIds.has(key)) delete actionLayoutsRef.current[key];
            });
            setLayoutVersion(v => v + 1);
        }
    }, [timedActions]);

    const handlePointerLayout = useCallback((actionId, layout) => {
        actionLayoutsRef.current[actionId] = {
            y: layout.y,
            height: Math.max(layout.height, 1),
        };
        if (!isDraggingPointer.current) setLayoutVersion(v => v + 1);
    }, []);

    // ================================================================
    // ★ anchors — 映射锚点（布局就绪时 non-null）
    // ================================================================
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const anchors = useMemo(() => {
        return buildAnchors(timedActions, actionLayoutsRef.current);
    }, [timedActions, layoutVersion]);

    // ================================================================
    // ★ pointerY — 指针 Y 坐标
    // ================================================================
    const nowMins = useMemo(() => toMins(nowStr), [nowStr]);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const pointerY = useMemo(() => {
        if (!anchors) return null;

        let mins;
        if (exploreTimeMins != null) {
            mins = exploreTimeMins;
        } else if (isToday) {
            let nm = nowMins;
            // 跨午夜修正：仅当最后行动 22:00 后结束且当前凌晨时
            const lastEndMins = Math.max(...anchors.map(a => a.endMins));
            if (nm < 240 && lastEndMins > 1320) nm += 1440;
            mins = nm;
        } else {
            mins = anchors[0].startMins;
        }

        return timeToY(mins, anchors, containerHeightRef.current, nowMins);
    }, [anchors, isToday, nowMins, exploreTimeMins, layoutVersion]);

    const pointerYRef = useRef(0);
    useEffect(() => { pointerYRef.current = pointerY ?? 0; }, [pointerY]);

    // ================================================================
    // ★ Ref-Sync（PanResponder 闭包需要）— 仅必要的
    // ================================================================
    const nowStrRef = useRef(nowStr);
    const onScrollLockRef = useRef(onScrollLock);
    const onPointerTapRef = useRef(onPointerTap);
    const onTimeProgressChangeRef = useRef(onTimeProgressChange);
    const anchorsRef = useRef(anchors);
    useEffect(() => { nowStrRef.current = nowStr; }, [nowStr]);
    useEffect(() => { onScrollLockRef.current = onScrollLock; }, [onScrollLock]);
    useEffect(() => { onPointerTapRef.current = onPointerTap; }, [onPointerTap]);
    useEffect(() => { onTimeProgressChangeRef.current = onTimeProgressChange; }, [onTimeProgressChange]);
    useEffect(() => { anchorsRef.current = anchors; }, [anchors]);

    // ================================================================
    // ★ PanResponder — 跟手指 + 二分搜索时间
    // ================================================================
    const pointerPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, gs) => {
                return Math.abs(gs.dy) > DRAG_THRESHOLD && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.5;
            },
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                pointerDragY.stopAnimation();
                pointerDragY.setValue(0);
                isDraggingPointer.current = false;
                dragTimeRef.current = null;
                dragPrevYRef.current = null;
                lastDragUpdateRef.current = 0;
                if (dragSafetyClearRef.current) {
                    clearTimeout(dragSafetyClearRef.current);
                    dragSafetyClearRef.current = null;
                }
            },
            onPanResponderMove: (_, gs) => {
                if (!isDraggingPointer.current) {
                    if (Math.abs(gs.dy) > DRAG_THRESHOLD) {
                        isDraggingPointer.current = true;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        onScrollLockRef.current?.(true);
                    } else {
                        return;
                    }
                }

                const baseY = pointerYRef.current;
                const containerH = containerHeightRef.current || 500;
                let absY = Math.max(0, Math.min(containerH, baseY + gs.dy));
                pointerDragY.setValue(absY - baseY);

                // ★ 时间 = yToTime（二分搜索 timeToY 的逆）
                const currentAnchors = anchorsRef.current;
                const nm = toMins(nowStrRef.current || '00:00');
                const mins = currentAnchors
                    ? yToTime(absY, currentAnchors, containerH, nm)
                    : nm;
                const timeStr = toTimeStr(mins);

                // 触感（跨越行动边界时）
                if (dragPrevYRef.current !== null && currentAnchors) {
                    for (const anchor of currentAnchors) {
                        const topY = anchor.y, botY = anchor.y + anchor.h;
                        const pY = dragPrevYRef.current;
                        if ((pY < topY && absY >= topY) || (pY > topY && absY <= topY) ||
                            (pY < botY && absY >= botY) || (pY > botY && absY <= botY)) {
                            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            break;
                        }
                    }
                }
                dragPrevYRef.current = absY;
                dragTimeRef.current = timeStr;
                onTimeProgressChangeRef.current?.(mins / 1440);

                // 节流 setState (150ms)
                const tsNow = Date.now();
                if (tsNow - lastDragUpdateRef.current > 150) {
                    lastDragUpdateRef.current = tsNow;
                    if (dragRafId.current) cancelAnimationFrame(dragRafId.current);
                    dragRafId.current = requestAnimationFrame(() => setDragTimeStr(timeStr));
                }
            },
            onPanResponderRelease: (_, gs) => {
                if (dragRafId.current) { cancelAnimationFrame(dragRafId.current); dragRafId.current = null; }
                onScrollLockRef.current?.(false);
                if (isDraggingPointer.current) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Animated.spring(pointerDragY, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }).start();
                } else if (Math.abs(gs.dx) < 10 && Math.abs(gs.dy) < 10) {
                    onPointerTapRef.current?.();
                }
                isDraggingPointer.current = false;
                dragPrevYRef.current = null;
                onTimeProgressChangeRef.current?.(null);
                setDragTimeStr(null);
                dragSafetyClearRef.current = setTimeout(() => {
                    setDragTimeStr(null);
                    dragSafetyClearRef.current = null;
                }, 300);
            },
            onPanResponderTerminate: () => {
                if (dragRafId.current) { cancelAnimationFrame(dragRafId.current); dragRafId.current = null; }
                onScrollLockRef.current?.(false);
                isDraggingPointer.current = false;
                dragPrevYRef.current = null;
                onTimeProgressChangeRef.current?.(null);
                setDragTimeStr(null);
                Animated.spring(pointerDragY, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }).start();
                dragSafetyClearRef.current = setTimeout(() => {
                    setDragTimeStr(null);
                    dragSafetyClearRef.current = null;
                }, 300);
            },
        })
    ).current;

    // ★ 自动模式：非拖拽时同步 TimeRiver
    useEffect(() => {
        if (!isDraggingPointer.current && isToday) {
            onTimeProgressChange?.(toMins(nowStr) / 1440);
        }
    }, [nowStr, isToday, onTimeProgressChange]);

    return {
        // 状态
        pointerY,
        effectiveMins,
        dragTimeStr,
        isDragging: isDraggingPointer,

        // 动画值
        pointerDragY,

        // 回调
        handlePointerLayout,
        handleContainerLayout,
        pointerPanResponder,
        dragTimeRef,

        // 映射数据（供外部计算 sunriseY 等）
        anchors,
        nowMins,
    };
}
