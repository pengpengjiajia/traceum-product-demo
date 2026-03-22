/**
 * useCardDrag — 白板卡片拖拽 Hook
 *
 * 消除 WhiteboardCard / EntityWhiteboardCard 中
 * normalPan / editPan 两个 PanResponder 90% 重复代码。
 *
 * 用法：
 *   const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
 *       initialX, initialY, zoomScaleRef,
 *       onDragEnd, onDragMove, onPress, onSelect,
 *       setScrollEnabled, editMode,
 *   });
 *   // <Animated.View {...pan.panHandlers} style={{ left: posState.x, top: posState.y }}>
 */

import { useRef, useState, useCallback, useEffect } from 'react';
import { Animated, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';

const LONG_PRESS_MS = 200;
const MOVE_CANCEL = 5;

export default function useCardDrag({
    initialX = 0,
    initialY = 0,
    zoomScaleRef,
    onDragEnd,
    onDragMove,
    onPress,
    onSelect,
    setScrollEnabled,
    editMode = false,
    itemId,
}) {
    const posRef = useRef({ x: initialX, y: initialY });
    const [posState, setPosState] = useState({ x: initialX, y: initialY });
    const [elevated, setElevated] = useState(false);
    const [zIdx, setZIdx] = useState(1);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // ── Ref-Sync ──
    const onPressRef = useRef(onPress);     onPressRef.current = onPress;
    const onSelectRef = useRef(onSelect);   onSelectRef.current = onSelect;
    const onDragEndRef = useRef(onDragEnd); onDragEndRef.current = onDragEnd;
    const onDragMoveRef = useRef(onDragMove); onDragMoveRef.current = onDragMove;
    const setScrollEnabledRef = useRef(setScrollEnabled);
    setScrollEnabledRef.current = setScrollEnabled;
    const zoomRef = useRef(zoomScaleRef);    zoomRef.current = zoomScaleRef;
    const editModeRef = useRef(editMode);    editModeRef.current = editMode;
    const itemIdRef = useRef(itemId);        itemIdRef.current = itemId;

    // 父组件更新位置时同步
    const isDragging = useRef(false);
    useEffect(() => {
        if (!isDragging.current) {
            posRef.current = { x: initialX, y: initialY };
            setPosState({ x: initialX, y: initialY });
        }
    }, [initialX, initialY]);

    const didMove = useRef(false);
    const startPos = useRef({ x: 0, y: 0 });
    const longPressTimer = useRef(null);

    const activateDrag = useCallback(() => {
        isDragging.current = true;
        startPos.current = { ...posRef.current };
        setScrollEnabledRef.current?.(false);
        setElevated(true);
        setZIdx(999);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.spring(scaleAnim, {
            toValue: 1.05, useNativeDriver: true, speed: 20, bounciness: 0,
        }).start();
    }, [scaleAnim]);

    const deactivateDrag = useCallback(() => {
        isDragging.current = false;
        setElevated(false);
        setScrollEnabledRef.current?.(true);
        Animated.spring(scaleAnim, {
            toValue: 1, useNativeDriver: true, speed: 16, bounciness: 4,
        }).start(() => setZIdx(1));
    }, [scaleAnim]);

    // ===== 统一 PanResponder =====
    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                isDragging.current = false;
                didMove.current = false;
                longPressTimer.current = setTimeout(() => activateDrag(), LONG_PRESS_MS);
            },
            onPanResponderTerminationRequest: () => !isDragging.current,
            onPanResponderMove: (_, gs) => {
                if (!isDragging.current) {
                    if (Math.abs(gs.dx) > MOVE_CANCEL || Math.abs(gs.dy) > MOVE_CANCEL) {
                        clearTimeout(longPressTimer.current);
                        didMove.current = true;
                    }
                    return;
                }
                didMove.current = true;
                const z = zoomRef.current?.current || 1;
                const nx = startPos.current.x + gs.dx / z;
                const ny = startPos.current.y + gs.dy / z;
                posRef.current = { x: nx, y: ny };
                setPosState({ x: nx, y: ny });
                onDragMoveRef.current?.(itemIdRef.current, nx, ny);
            },
            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) {
                    const z = zoomRef.current?.current || 1;
                    const fx = startPos.current.x + gs.dx / z;
                    const fy = startPos.current.y + gs.dy / z;
                    posRef.current = { x: fx, y: fy };
                    setPosState({ x: fx, y: fy });
                    onDragEndRef.current?.(itemIdRef.current, fx, fy);
                    deactivateDrag();
                } else if (!didMove.current) {
                    // 编辑模式：点击=选中；普通模式：点击=打开
                    if (editModeRef.current) {
                        onSelectRef.current?.(itemIdRef.current);
                        Haptics.selectionAsync();
                    } else {
                        onPressRef.current?.(itemIdRef.current);
                    }
                }
            },
            onPanResponderTerminate: () => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) deactivateDrag();
            },
        })
    ).current;

    return { pan, posRef, posState, elevated, zIdx, scaleAnim, isDragging };
}
