/**
 * EntityWhiteboardCard — 白板上的实体卡片
 *
 * 仓库分类白板专用。与 WhiteboardCard（想法卡片）共存。
 * 显示实体图片缩略图 + 标题 + 子分类标签 + 状态。
 * 编辑模式下显示四向连接端口（与想法卡片一致）。
 *
 * 拖拽逻辑通过 useCardDrag Hook 统一处理。
 */

import React, { useState, useCallback } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import useCardDrag from '../hooks/useCardDrag';
import PortDot, { getPortPositions } from './PortDot';

const CARD_W = 150;
const CARD_H_MIN = 120;

const EntityWhiteboardCard = ({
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
    onPortDragStart,
    onPortDragMove,
    onPortDragEnd,
    onHeightChange,
    zoomScaleRef,
}) => {
    const ac = useAdaptiveColors('thoughts');
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);

    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: () => onPress?.(item),
        onSelect, setScrollEnabled, editMode,
        itemId: `entity_${item.id}`,
    });

    const hasImage = item.image && item.image.trim().length > 0;
    const statusLabel = item.status || '';

    const ports = getPortPositions(CARD_W, cardHeight);

    const handleLayout = useCallback((e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0) {
            setCardHeight(h);
            onHeightChange?.(`entity_${item.id}`, h);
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
                    selected && styles.cardSelected,
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                <View style={[styles.imageWrap, { backgroundColor: ac.pageBg }]}>
                    {hasImage ? (
                        <Image source={item.image} style={styles.image} contentFit="contain" />
                    ) : (
                        <View style={[styles.placeholder, { backgroundColor: ac.pageBg }]}>
                            <Text style={styles.placeholderText}>📦</Text>
                        </View>
                    )}
                </View>

                <View style={styles.info}>
                    <Text style={[styles.title, { color: ac.text1 }]} numberOfLines={2}>{item.title || '无名实体'}</Text>
                    {item.subtitle ? (
                        <Text style={[styles.subtitle, { color: ac.text2 }]} numberOfLines={1}>{item.subtitle}</Text>
                    ) : null}
                    {statusLabel ? (
                        <View style={[styles.statusBadge, getStatusColor(statusLabel)]}>
                            <Text style={[styles.statusText, getStatusTextColor(statusLabel)]}>{statusLabel}</Text>
                        </View>
                    ) : null}
                </View>
            </Animated.View>

            {/* 编辑模式下的四向端口 */}
            {editMode && Object.entries(ports).map(([side, pos]) => (
                <PortDot
                    key={`entity_${item.id}-${side}`}
                    cardId={`entity_${item.id}`}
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

const getStatusColor = (status) => {
    switch (status) {
        case '正在使用': return { backgroundColor: 'rgba(52, 199, 89, 0.1)' };
        case '已告别': return { backgroundColor: 'rgba(142, 142, 147, 0.1)' };
        case '冷却期': return { backgroundColor: 'rgba(255, 149, 0, 0.1)' };
        default: return { backgroundColor: 'rgba(99, 102, 241, 0.08)' };
    }
};

const getStatusTextColor = (status) => {
    switch (status) {
        case '正在使用': return { color: '#34C759' };
        case '已告别': return { color: '#8E8E93' };
        case '冷却期': return { color: '#FF9500' };
        default: return { color: '#6366F1' };
    }
};

const styles = StyleSheet.create({
    card: {
        position: 'absolute', width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: 16,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06, shadowRadius: 12, elevation: 4,
        borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
    },
    cardUp: {
        shadowOpacity: 0.14, shadowRadius: 24,
        shadowOffset: { width: 0, height: 12 }, elevation: 12,
    },
    cardSelected: {
        borderColor: 'rgba(245, 158, 11, 0.6)', borderWidth: 1.5,
        shadowColor: '#F59E0B', shadowOpacity: 0.12, shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
    },
    imageWrap: { width: CARD_W, height: CARD_W },
    image: { width: '100%', height: '100%' },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    placeholderText: { fontSize: 28 },
    info: { padding: 10 },
    title: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 13, lineHeight: 18, marginBottom: 3 },
    subtitle: { fontSize: 10, marginBottom: 4 },
    statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginTop: 2 },
    statusText: { fontSize: 9, fontWeight: '600' },
});

export { CARD_W as ENTITY_CARD_W };
export default EntityWhiteboardCard;
