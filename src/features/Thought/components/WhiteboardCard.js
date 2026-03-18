/**
 * WhiteboardCard — 白板中的卡片
 *
 * 两种模式：
 * 普通模式：点击=打开详情，长按=拖拽移动
 * 编辑模式：点击=选中/反选，长按=打开详情，四边有连接端口可拖拽连线
 *
 * 拖拽逻辑通过 useCardDrag Hook 统一处理。
 */

import React, { useRef, useState, useCallback } from 'react';
import { View, Text, Animated, PanResponder, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import useCardDrag from '../hooks/useCardDrag';

const CARD_W = 170;
const CARD_H_MIN = 90;
const PORT_VISUAL = 8;
const PORT_HIT = 30;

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
    zoomScaleRef,
}) => {
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);

    // 统一拖拽（替代之前的 normalPan + editPan 两个 PanResponder）
    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: (id) => onPress?.(item),
        onSelect, setScrollEnabled, editMode,
        itemId: item.id,
    });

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
                {...pan.panHandlers}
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
