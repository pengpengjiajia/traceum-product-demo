/**
 * WhiteboardCard — 白板中的卡片
 *
 * 两种模式：
 * 普通模式：点击=打开详情，长按=拖拽移动
 * 编辑模式：点击=选中/反选，长按=打开详情，四边有连接端口可拖拽连线
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { View, Text, Animated, PanResponder, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';

const CARD_W = 170;
const CARD_H_MIN = 90;
const LONG_PRESS_MS = 200;
const MOVE_CANCEL = 5;
const PORT_VISUAL = 8;
const PORT_HIT = 30; // 端口点击热区

// 端口位置计算（相对于卡片左上角）
const getPortPositions = (w = CARD_W, h = CARD_H_MIN) => ({
    top: { x: w / 2, y: 0 },
    bottom: { x: w / 2, y: h },
    left: { x: 0, y: h / 2 },
    right: { x: w, y: h / 2 },
});

const WhiteboardCard = ({
    item,
    initialX = 0,
    initialY = 0,
    onDragEnd,
    onDragMove,
    onPress,
    onSelect,
    setScrollEnabled,
    editMode = false,
    selected = false,
    highlighted = false,
    onPortDragStart,
    onPortDragMove,
    onPortDragEnd,
    onHeightChange,
}) => {
    // ===== 位置 =====
    const posRef = useRef({ x: initialX, y: initialY });
    const [posState, setPosState] = useState({ x: initialX, y: initialY });
    const [elevated, setElevated] = useState(false);
    const [zIdx, setZIdx] = useState(1);
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // ── Ref-Sync：避免 PanResponder 闭包过期 ──
    const itemRef = useRef(item);
    itemRef.current = item;
    const onPressRef = useRef(onPress);
    onPressRef.current = onPress;
    const onDragEndRef = useRef(onDragEnd);
    onDragEndRef.current = onDragEnd;
    const onDragMoveRef = useRef(onDragMove);
    onDragMoveRef.current = onDragMove;
    const onSelectRef = useRef(onSelect);
    onSelectRef.current = onSelect;
    const setScrollEnabledRef = useRef(setScrollEnabled);
    setScrollEnabledRef.current = setScrollEnabled;

    // 父组件更新位置时同步（如分组拖拽后 loadAll 带来新坐标）
    useEffect(() => {
        if (!isDragging.current) {
            posRef.current = { x: initialX, y: initialY };
            setPosState({ x: initialX, y: initialY });
        }
    }, [initialX, initialY]);

    const isDragging = useRef(false);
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

    // ===== 普通模式 PanResponder =====
    const normalPan = useRef(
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
                const nx = startPos.current.x + gs.dx;
                const ny = startPos.current.y + gs.dy;
                posRef.current = { x: nx, y: ny };
                setPosState({ x: nx, y: ny });
                onDragMoveRef.current?.(itemRef.current.id, nx, ny);
            },
            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) {
                    const fx = startPos.current.x + gs.dx;
                    const fy = startPos.current.y + gs.dy;
                    posRef.current = { x: fx, y: fy };
                    setPosState({ x: fx, y: fy });
                    onDragEndRef.current?.(itemRef.current.id, fx, fy);
                    deactivateDrag();
                } else if (!didMove.current) {
                    onPressRef.current?.(itemRef.current);
                }
            },
            onPanResponderTerminate: () => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) deactivateDrag();
            },
        })
    ).current;

    // ===== 编辑模式 PanResponder =====
    // 编辑模式：点击=选中，长按200ms=拖拽移动（与普通模式一致）
    const editPan = useRef(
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
                const nx = startPos.current.x + gs.dx;
                const ny = startPos.current.y + gs.dy;
                posRef.current = { x: nx, y: ny };
                setPosState({ x: nx, y: ny });
                onDragMoveRef.current?.(itemRef.current.id, nx, ny);
            },
            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) {
                    const fx = startPos.current.x + gs.dx;
                    const fy = startPos.current.y + gs.dy;
                    posRef.current = { x: fx, y: fy };
                    setPosState({ x: fx, y: fy });
                    onDragEndRef.current?.(itemRef.current.id, fx, fy);
                    deactivateDrag();
                } else if (!didMove.current) {
                    onSelectRef.current?.(itemRef.current.id);
                    Haptics.selectionAsync();
                }
            },
            onPanResponderTerminate: () => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) deactivateDrag();
            },
        })
    ).current;

    const preview = item.content
        ? item.content.replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 60)
        : '';

    const ports = getPortPositions(CARD_W, cardHeight);

    const handleLayout = useCallback((e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0) {
            setCardHeight(h);
            onHeightChange?.(item.id, h);
        }
    }, [item.id, onHeightChange]);

    return (
        <>
            <Animated.View
                {...(editMode ? editPan.panHandlers : normalPan.panHandlers)}
                onLayout={handleLayout}
                style={[
                    styles.card,
                    elevated && styles.cardUp,
                    selected && styles.cardSelected,
                    highlighted && styles.cardHighlighted,
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                {item.color && <View style={[styles.bar, { backgroundColor: item.color }]} />}
                <View style={styles.body}>
                    <Text style={styles.title} numberOfLines={2}>{item.title || '无题'}</Text>
                    {preview ? <Text style={styles.preview} numberOfLines={3}>{preview}</Text> : null}
                    {item.date && <Text style={styles.date}>{item.date}</Text>}
                </View>
            </Animated.View>

            {/* 编辑模式下的端口 */}
            {editMode && Object.entries(ports).map(([side, pos]) => (
                <PortDot
                    key={`${item.id}-${side}`}
                    cardId={item.id}
                    side={side}
                    cardX={posState.x}
                    cardY={posState.y}
                    portX={pos.x}
                    portY={pos.y}
                    onPortDragStart={onPortDragStart}
                    onPortDragMove={onPortDragMove}
                    onPortDragEnd={onPortDragEnd}
                    setScrollEnabled={setScrollEnabled}
                />
            ))}
        </>
    );
};

// ===== 端口圆点（独立 PanResponder） =====
const PortDot = ({ cardId, side, cardX, cardY, portX, portY, onPortDragStart, onPortDragMove, onPortDragEnd, setScrollEnabled }) => {
    const absX = cardX + portX;
    const absY = cardY + portY;

    // 用 ref 保存最新值，避免 PanResponder 闭包陷阱
    const posRef = useRef({ absX, absY });
    posRef.current = { absX, absY };

    const cbRef = useRef({ onPortDragStart, onPortDragMove, onPortDragEnd, setScrollEnabled });
    cbRef.current = { onPortDragStart, onPortDragMove, onPortDragEnd, setScrollEnabled };

    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                const { absX: ax, absY: ay } = posRef.current;
                cbRef.current.setScrollEnabled?.(false);
                cbRef.current.onPortDragStart?.(cardId, side, ax, ay);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            },
            onPanResponderMove: (_, gs) => {
                const { absX: ax, absY: ay } = posRef.current;
                cbRef.current.onPortDragMove?.(ax + gs.dx, ay + gs.dy);
            },
            onPanResponderRelease: (_, gs) => {
                const { absX: ax, absY: ay } = posRef.current;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.onPortDragEnd?.(ax + gs.dx, ay + gs.dy);
            },
            onPanResponderTerminate: () => {
                const { absX: ax, absY: ay } = posRef.current;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.onPortDragEnd?.(ax, ay);
            },
        })
    ).current;

    return (
        <View
            {...pan.panHandlers}
            style={[styles.portHit, {
                left: absX - PORT_HIT / 2,
                top: absY - PORT_HIT / 2,
            }]}
        >
            <View style={styles.portDot} />
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        position: 'absolute', width: CARD_W, minHeight: CARD_H_MIN,
        backgroundColor: '#FFF', borderRadius: 16,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04, shadowRadius: 12, elevation: 4,
        borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden',
    },
    cardUp: {
        shadowOpacity: 0.12, shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 }, elevation: 12,
    },
    cardSelected: {
        borderColor: 'rgba(99,102,241,0.6)', borderWidth: 1.5,
        shadowColor: '#6366F1', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    },
    cardHighlighted: {
        borderColor: 'rgba(99,102,241,0.3)', borderWidth: 1.5,
    },
    bar: { height: 4, width: '100%' },
    body: { padding: 14 },
    title: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 15, color: '#1C1C1E', lineHeight: 22, marginBottom: 4 },
    preview: { fontSize: 12, color: '#6B7280', lineHeight: 17, marginBottom: 6 },
    date: { fontSize: 10, color: '#9CA3AF', marginTop: 4 },
    portHit: {
        position: 'absolute', width: PORT_HIT, height: PORT_HIT,
        alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    },
    portDot: {
        width: PORT_VISUAL, height: PORT_VISUAL, borderRadius: PORT_VISUAL / 2,
        backgroundColor: '#818CF8',
        borderWidth: 1.5, borderColor: '#FFF',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15, shadowRadius: 2,
    },
});

export { getPortPositions, CARD_W };
export default WhiteboardCard;
