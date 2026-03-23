/**
 * WhiteboardCard — 白板中的卡片
 *
 * 两种模式：
 * 普通模式：点击=打开详情，长按=拖拽移动
 * 编辑模式：点击=选中/反选，长按=打开详情，四边有连接端口可拖拽连线
 *
 * 拖拽逻辑通过 useCardDrag Hook 统一处理。
 */

import React, { useState, useCallback } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import useCardDrag from '../hooks/useCardDrag';
import PortDot, { getPortPositions } from './PortDot';

const CARD_W = 170;
const CARD_H_MIN = 90;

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
    const ac = useAdaptiveColors('thoughts');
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
                    { backgroundColor: ac.cardBg, shadowColor: ac.shadow, borderColor: ac.cardBorder },
                    elevated && styles.cardUp,
                    selected && [styles.cardSelected, { shadowColor: '#6366F1' }],
                    highlighted && styles.cardHighlighted,
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                {item.color && <View style={[styles.bar, { backgroundColor: item.color }]} />}
                <View style={styles.body}>
                    <Text style={[styles.title, { color: ac.text1 }]} numberOfLines={2}>{item.title || '无题'}</Text>
                    {preview ? <Text style={[styles.preview, { color: ac.text2 }]} numberOfLines={3}>{preview}</Text> : null}
                    {item.date && <Text style={[styles.date, { color: ac.text3 }]}>{item.date}</Text>}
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

const styles = StyleSheet.create({
    card: {
        position: 'absolute', width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: 16,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04, shadowRadius: 12, elevation: 4,
        borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
    },
    cardUp: {
        shadowOpacity: 0.12, shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 }, elevation: 12,
    },
    cardSelected: {
        borderColor: 'rgba(99,102,241,0.6)', borderWidth: 1.5,
        shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    },
    cardHighlighted: {
        borderColor: 'rgba(99,102,241,0.3)', borderWidth: 1.5,
    },
    bar: { height: 4, width: '100%' },
    body: { padding: 14 },
    title: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 15, lineHeight: 22, marginBottom: 4 },
    preview: { fontSize: 12, lineHeight: 17, marginBottom: 6 },
    date: { fontSize: 10, marginTop: 4 },
});

export { getPortPositions, CARD_W };
export default WhiteboardCard;
