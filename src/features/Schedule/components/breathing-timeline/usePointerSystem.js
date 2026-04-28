/**
 * usePointerSystem.js — 意识指针：位置 + 手势
 *
 * 职责边界（仅这些，不多不少）：
 *   1. effectiveMins — 当前有效时间（拖拽 > 当前时间）
 *   2. pointerY — 指针 Y 坐标（= dayTimeToY(effectiveMins, awakeDayRange)）
 *   3. PanResponder — 拖拽手势（跟手指 + dayYToTime 逆映射）
 *   4. 布局追踪 — 收集行动 onLayout，仅用于边界触感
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
    toMins, toTimeStr,
} from './BreathingTimeline.constants';
import { buildAnchors, dayTimeToY, dayYToTime } from './timeMapping';

export default function usePointerSystem({
    timedActions,
    nowStr,
    timelineHeight,
    timeRange,
    onScrollLock,
    onPointerTap,
}) {
    // ================================================================
    // ★ 拖拽状态
    // ================================================================
    const pointerDragY = useRef(new Animated.Value(0)).current;
    const [dragMins, setDragMins] = useState(null);
    const isDraggingPointer = useRef(false);
    const dragTimeRef = useRef(null);
    const dragStartYRef = useRef(null);
    const dragAbsYRef = useRef(null);
    const dragPrevYRef = useRef(null);
    const dragRafId = useRef(null);
    const lastDragUpdateRef = useRef(0);
    const dragSafetyClearRef = useRef(null);

    // ================================================================
    // ★ effectiveMins — 唯一时间真相源
    //   优先级：拖拽 > 当前时间
    // ================================================================
    const effectiveMins = useMemo(() => {
        if (dragMins != null) return dragMins;
        return toMins(nowStr);
    }, [dragMins, nowStr]);

    const dragTimeStr = useMemo(
        () => (dragMins == null ? null : toTimeStr(dragMins)),
        [dragMins],
    );



    // ================================================================
    // ★ 布局追踪
    // ================================================================
    const actionLayoutsRef = useRef({});
    const containerHeightRef = useRef(timelineHeight || 0);
    const [layoutVersion, setLayoutVersion] = useState(0);

    const handleContainerLayout = useCallback((e) => {
        containerHeightRef.current = e.nativeEvent.layout.height;
        if (!isDraggingPointer.current) setLayoutVersion(v => v + 1);
    }, []);

    useEffect(() => {
        if (timelineHeight && timelineHeight !== containerHeightRef.current) {
            containerHeightRef.current = timelineHeight;
            if (!isDraggingPointer.current) setLayoutVersion(v => v + 1);
        }
    }, [timelineHeight]);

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
    const anchors = useMemo(() => {
        void layoutVersion;
        return buildAnchors(timedActions, actionLayoutsRef.current);
    }, [timedActions, layoutVersion]);

    // ================================================================
    // ★ pointerY — 指针 Y 坐标
    // ================================================================
    const nowMins = useMemo(() => toMins(nowStr), [nowStr]);

    const pointerY = useMemo(() => {
        void layoutVersion;
        const containerH = containerHeightRef.current || timelineHeight || 0;
        if (!containerH) return null;
        return dayTimeToY(effectiveMins, containerH, timeRange);
    }, [
        effectiveMins,
        timelineHeight,
        timeRange,
        layoutVersion,
    ]);

    const pointerYRef = useRef(0);
    useEffect(() => {
        const nextPointerY = pointerY ?? 0;
        pointerYRef.current = nextPointerY;
        if (isDraggingPointer.current && dragAbsYRef.current != null) {
            pointerDragY.setValue(dragAbsYRef.current - nextPointerY);
        }
    }, [pointerDragY, pointerY]);

    // ================================================================
    // ★ Ref-Sync（PanResponder 闭包需要）— 仅必要的
    // ================================================================
    const onScrollLockRef = useRef(onScrollLock);
    const onPointerTapRef = useRef(onPointerTap);
    const anchorsRef = useRef(anchors);
    const timeRangeRef = useRef(timeRange);
    const nowStrRef = useRef(nowStr);
    const timelineHeightRef = useRef(timelineHeight);
    useEffect(() => { onScrollLockRef.current = onScrollLock; }, [onScrollLock]);
    useEffect(() => { onPointerTapRef.current = onPointerTap; }, [onPointerTap]);
    useEffect(() => { anchorsRef.current = anchors; }, [anchors]);
    useEffect(() => { timeRangeRef.current = timeRange; }, [timeRange]);
    useEffect(() => { nowStrRef.current = nowStr; }, [nowStr]);
    useEffect(() => { timelineHeightRef.current = timelineHeight; }, [timelineHeight]);

    const getRestingPointerY = useCallback(() => {
        const nextBaseMins = toMins(nowStrRef.current);
        return dayTimeToY(
            nextBaseMins,
            containerHeightRef.current || timelineHeightRef.current || 500,
            timeRangeRef.current,
        );
    }, []);

    const shouldClaimPointerDrag = useCallback((_, gs) => {
        return Math.abs(gs.dy) > DRAG_THRESHOLD && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.5;
    }, []);

    // ================================================================
    // ★ PanResponder — 跟手指 + 清醒日 Rail 逆映射
    // ================================================================
    const pointerPanResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: shouldClaimPointerDrag,
            onMoveShouldSetPanResponderCapture: shouldClaimPointerDrag,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                pointerDragY.stopAnimation();
                pointerDragY.setValue(0);
                isDraggingPointer.current = true;
                const startY = pointerYRef.current;
                dragStartYRef.current = startY;
                dragAbsYRef.current = startY;
                dragTimeRef.current = null;
                dragPrevYRef.current = null;
                lastDragUpdateRef.current = 0;
                if (dragSafetyClearRef.current) {
                    clearTimeout(dragSafetyClearRef.current);
                    dragSafetyClearRef.current = null;
                }
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onScrollLockRef.current?.(true);
            },
            onPanResponderMove: (_, gs) => {
                if (!isDraggingPointer.current) return;
                const dragStartY = dragStartYRef.current ?? pointerYRef.current;
                const containerH = containerHeightRef.current || 500;
                const absY = Math.max(0, Math.min(containerH, dragStartY + gs.dy));
                dragAbsYRef.current = absY;
                pointerDragY.setValue(absY - pointerYRef.current);

                // ★ 时间 = dayYToTime（清醒日 Rail 的直接逆映射）
                const currentAnchors = anchorsRef.current;
                const mins = dayYToTime(absY, containerH, timeRangeRef.current);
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

                // 节流 setState (150ms)
                const tsNow = Date.now();
                if (tsNow - lastDragUpdateRef.current > 150) {
                    lastDragUpdateRef.current = tsNow;
                    if (dragRafId.current) cancelAnimationFrame(dragRafId.current);
                    dragRafId.current = requestAnimationFrame(() => setDragMins(mins));
                }
            },
            onPanResponderRelease: (_, gs) => {
                if (dragRafId.current) { cancelAnimationFrame(dragRafId.current); dragRafId.current = null; }
                onScrollLockRef.current?.(false);
                if (isDraggingPointer.current) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    const releaseY = dragAbsYRef.current ?? pointerYRef.current;
                    const nextBaseY = getRestingPointerY();
                    pointerDragY.setValue(releaseY - nextBaseY);
                    Animated.spring(pointerDragY, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }).start();
                } else if (Math.abs(gs.dx) < 10 && Math.abs(gs.dy) < 10) {
                    onPointerTapRef.current?.();
                }
                isDraggingPointer.current = false;
                dragStartYRef.current = null;
                dragAbsYRef.current = null;
                dragPrevYRef.current = null;
                setDragMins(null);
                dragSafetyClearRef.current = setTimeout(() => {
                    setDragMins(null);
                    dragSafetyClearRef.current = null;
                }, 300);
            },
            onPanResponderTerminate: () => {
                if (dragRafId.current) { cancelAnimationFrame(dragRafId.current); dragRafId.current = null; }
                onScrollLockRef.current?.(false);
                const releaseY = dragAbsYRef.current ?? pointerYRef.current;
                const nextBaseY = getRestingPointerY();
                pointerDragY.setValue(releaseY - nextBaseY);
                isDraggingPointer.current = false;
                dragStartYRef.current = null;
                dragAbsYRef.current = null;
                dragPrevYRef.current = null;
                setDragMins(null);
                Animated.spring(pointerDragY, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }).start();
                dragSafetyClearRef.current = setTimeout(() => {
                    setDragMins(null);
                    dragSafetyClearRef.current = null;
                }, 300);
            },
        })
    ).current;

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
