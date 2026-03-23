/**
 * PlanWhiteboardCard — 白板上的规划卡片（目标/项目/行动）
 *
 * 支持三种规划类型，各有不同颜色标识：
 *   goal    → 紫色（长期目标/愿景）
 *   project → 蓝色（项目）
 *   habit   → 绿色（行动/习惯）
 *
 * 拥有四向连接端口，可与其他任何卡片连线。
 */

import React, { useState, useCallback } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import useCardDrag from '../hooks/useCardDrag';
import PortDot, { getPortPositions } from './PortDot';

const CARD_W = 160;
const CARD_H_MIN = 80;

const TYPE_CONFIG = {
    goal: { icon: 'flag-outline', color: '#8B5CF6', bgColor: 'rgba(139,92,246,0.06)', label: '长期目标' },
    project: { icon: 'layers-outline', color: '#3B82F6', bgColor: 'rgba(59,130,246,0.06)', label: '项目' },
    habit: { icon: 'flash-outline', color: '#10B981', bgColor: 'rgba(16,185,129,0.06)', label: '行动' },
};

const PlanWhiteboardCard = ({
    item,
    planType = 'goal', // 'goal' | 'project' | 'habit'
    initialX = 0,
    initialY = 0,
    onDragEnd,
    onDragMove,
    onPress,
    onLongPress,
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
    const config = TYPE_CONFIG[planType] || TYPE_CONFIG.goal;
    const cardId = `plan_${item.id}`;

    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: () => onPress?.(item, planType),
        onLongPress: () => onLongPress?.(item, planType),
        onSelect, setScrollEnabled, editMode,
        itemId: cardId,
    });

    const ports = getPortPositions(CARD_W, cardHeight);

    const handleLayout = useCallback((e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0) {
            setCardHeight(h);
            onHeightChange?.(cardId, h);
        }
    }, [cardId, onHeightChange]);

    return (
        <>
            <Animated.View
                {...pan.panHandlers}
                onLayout={handleLayout}
                style={[
                    styles.card,
                    { backgroundColor: ac.cardBg, shadowColor: ac.shadow, borderColor: ac.cardBorder },
                    elevated && styles.cardUp,
                    selected && [styles.cardSelected, { borderColor: config.color + '99', shadowColor: config.color }],
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                {/* Surface tint */}
                <View style={[StyleSheet.absoluteFill, { backgroundColor: config.bgColor }]} />

                {/* 顶部色带 */}
                <View style={[styles.bar, { backgroundColor: config.color }]} />

                <View style={styles.body}>
                    <View style={styles.typeRow}>
                        <Ionicons name={config.icon} size={12} color={config.color} />
                        <Text style={[styles.typeLabel, { color: config.color }]}>{config.label}</Text>
                    </View>
                    <Text style={[styles.title, { color: ac.text1 }]} numberOfLines={2}>{item.title || '未命名'}</Text>
                    {item.status && item.status !== 'todo' && (
                        <View style={[styles.statusBadge, { backgroundColor: config.color + '18' }]}>
                            <Text style={[styles.statusText, { color: config.color }]}>
                                {item.status === 'done' ? '已完成' : item.status}
                            </Text>
                        </View>
                    )}
                </View>
            </Animated.View>

            {/* 编辑模式下的四向端口 */}
            {editMode && Object.entries(ports).map(([side, pos]) => (
                <PortDot
                    key={`${cardId}-${side}`}
                    cardId={cardId}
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
        borderWidth: 1.5,
        shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
    },
    bar: { height: 4, width: '100%', zIndex: 1 },
    body: { padding: 12, zIndex: 1 },
    typeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 4 },
    typeLabel: { fontSize: 10, fontWeight: '600' },
    title: { fontFamily: 'NotoSerifSC_700Bold', fontSize: 14, lineHeight: 20, marginBottom: 4 },
    statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginTop: 2 },
    statusText: { fontSize: 9, fontWeight: '600' },
});

export { CARD_W as PLAN_CARD_W };
export default PlanWhiteboardCard;
