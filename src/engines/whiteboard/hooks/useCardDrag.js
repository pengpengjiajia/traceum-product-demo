/**
 * useCardDrag — 白板卡片拖拽 Hook
 *
 * 消除 WhiteboardCard / EntityWhiteboardCard 中
 * normalPan / editPan 两个 PanResponder 90% 重复代码。
 *
 * 交互模型：
 *   - 短按 (<200ms) = onPress（打开想法模板 / BioDetail）
 *   - 长按 250ms 不移动 = onLongPress（打开详情弹窗）
 *   - 静止按住 200ms 后再移动 = 拖拽；200ms 前发生滑动则取消卡片拖拽，让白板平移接管
 *
 * 用法：
 *   const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
 *       initialX, initialY, zoomScaleRef,
 *       onDragEnd, onDragMove, onPress, onLongPress, onSelect,
 *       setScrollEnabled, editMode,
 *   });
 *   // <Animated.View {...pan.panHandlers} style={{ left: posState.x, top: posState.y }}>
 */

import { useRef, useState, useCallback, useEffect } from 'react';
import { Animated, PanResponder } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WHITEBOARD_GESTURE } from '../whiteboardGestureConfig';

const LONG_PRESS_MS = WHITEBOARD_GESTURE.NODE_LONG_PRESS_MS;
const LONG_PRESS_ACTION_MS = WHITEBOARD_GESTURE.CARD_LONG_PRESS_ACTION_MS;
const MOVE_CANCEL = WHITEBOARD_GESTURE.NODE_MOVE_CANCEL_PX;

export default function useCardDrag({
    initialX = 0,
    initialY = 0,
    zoomScaleRef,         // Reanimated SharedValue — 读 .value 获取当前 scale
    onDragEnd,
    onDragMove,
    onPress,
    onLongPress,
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
    const dragFeedbackActive = useRef(false);

    // ── Ref-Sync ──
    const onPressRef = useRef(onPress);     onPressRef.current = onPress;
    const onLongPressRef = useRef(onLongPress); onLongPressRef.current = onLongPress;
    const onSelectRef = useRef(onSelect);   onSelectRef.current = onSelect;
    const onDragEndRef = useRef(onDragEnd); onDragEndRef.current = onDragEnd;
    const onDragMoveRef = useRef(onDragMove); onDragMoveRef.current = onDragMove;
    const setScrollEnabledRef = useRef(setScrollEnabled);
    setScrollEnabledRef.current = setScrollEnabled;
    // zoomScaleRef 是稳定的 SharedValue 对象，无需包在 ref 里
    const editModeRef = useRef(editMode);    editModeRef.current = editMode;
    const itemIdRef = useRef(itemId);        itemIdRef.current = itemId;

    // 父组件更新位置时同步
    const isDragging = useRef(false);
    const longPressHandled = useRef(false); // 长按已触发，阻止 onPress
    useEffect(() => {
        if (!isDragging.current) {
            posRef.current = { x: initialX, y: initialY };
            setPosState({ x: initialX, y: initialY });
        }
    }, [initialX, initialY]);

    const didMove = useRef(false);
    const gestureCancelled = useRef(false);
    const startPos = useRef({ x: 0, y: 0 });
    const gestureActive = useRef(false);
    const longPressTimer = useRef(null);
    const longPressActionTimer = useRef(null);

    const showDragFeedback = useCallback(() => {
        if (dragFeedbackActive.current) return;
        dragFeedbackActive.current = true;
        setElevated(true);
        setZIdx(999);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.spring(scaleAnim, {
            toValue: 1.05, useNativeDriver: true, speed: 20, bounciness: 0,
        }).start();
    }, [scaleAnim]);

    const activateDrag = useCallback((options = {}) => {
        isDragging.current = true;
        startPos.current = { ...posRef.current };
        setScrollEnabledRef.current?.(false);
        if (!options.silent) {
            showDragFeedback();
        }
    }, [showDragFeedback]);

    const deactivateDrag = useCallback(() => {
        isDragging.current = false;
        dragFeedbackActive.current = false;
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
                gestureActive.current = true;
                isDragging.current = false;
                didMove.current = false;
                gestureCancelled.current = false;
                longPressHandled.current = false;
                dragFeedbackActive.current = false;
                // 200ms: 准备拖拽；有长按动作且未移动时先静默等待 250ms 的详情触发。
                longPressTimer.current = setTimeout(() => {
                    if (!gestureActive.current || gestureCancelled.current || didMove.current) return;
                    if (!onLongPressRef.current || editModeRef.current || didMove.current) {
                        activateDrag();
                    } else {
                        activateDrag({ silent: true });
                    }
                }, LONG_PRESS_MS);
                // 250ms: 如果仍未移动 → 触发 onLongPress，取消拖拽
                longPressActionTimer.current = setTimeout(() => {
                    if (!gestureActive.current) return;
                    if (!didMove.current && onLongPressRef.current && !editModeRef.current) {
                        longPressHandled.current = true;
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                        onLongPressRef.current(itemIdRef.current);
                        // 取消拖拽
                        clearTimeout(longPressTimer.current);
                        isDragging.current = false;
                        setScrollEnabledRef.current?.(true);
                    }
                }, LONG_PRESS_ACTION_MS);
            },
            onPanResponderTerminationRequest: () => !isDragging.current,
            onPanResponderMove: (_, gs) => {
                const movedEnough = Math.abs(gs.dx) > MOVE_CANCEL || Math.abs(gs.dy) > MOVE_CANCEL;
                if (!isDragging.current) {
                    if (movedEnough) {
                        gestureCancelled.current = true;
                        gestureActive.current = false;
                        clearTimeout(longPressTimer.current);
                        clearTimeout(longPressActionTimer.current);
                        didMove.current = true;
                    }
                    return;
                }
                if (!didMove.current && !movedEnough) return;
                if (movedEnough) {
                    didMove.current = true;
                }
                clearTimeout(longPressActionTimer.current);
                showDragFeedback();
                const z = zoomScaleRef?.value ?? 1;
                const nx = startPos.current.x + gs.dx / z;
                const ny = startPos.current.y + gs.dy / z;
                posRef.current = { x: nx, y: ny };
                setPosState({ x: nx, y: ny });
                onDragMoveRef.current?.(itemIdRef.current, nx, ny);
            },
            onPanResponderRelease: (_, gs) => {
                gestureActive.current = false;
                clearTimeout(longPressTimer.current);
                clearTimeout(longPressActionTimer.current);
                if (gestureCancelled.current) {
                    gestureCancelled.current = false;
                    didMove.current = false;
                    setScrollEnabledRef.current?.(true);
                    return;
                }
                if (longPressHandled.current) {
                    if (isDragging.current) deactivateDrag();
                    return;
                }
                if (isDragging.current && didMove.current) {
                    const z = zoomScaleRef?.value ?? 1;
                    const fx = startPos.current.x + gs.dx / z;
                    const fy = startPos.current.y + gs.dy / z;
                    posRef.current = { x: fx, y: fy };
                    setPosState({ x: fx, y: fy });
                    onDragEndRef.current?.(itemIdRef.current, fx, fy);
                    deactivateDrag();
                } else if (isDragging.current) {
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
                gestureActive.current = false;
                gestureCancelled.current = false;
                clearTimeout(longPressTimer.current);
                clearTimeout(longPressActionTimer.current);
                if (isDragging.current) deactivateDrag();
                else setScrollEnabledRef.current?.(true);
            },
        })
    ).current;

    return { pan, posRef, posState, elevated, zIdx, scaleAnim, isDragging };
}
