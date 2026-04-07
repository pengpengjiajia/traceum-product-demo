/**
 * WhiteboardCard — 白板中的卡片
 *
 * 两种模式：
 * 普通模式：点击=打开详情，长按=拖拽移动
 * 编辑模式：点击=选中/反选，长按=打开详情，四边有连接端口可拖拽连线
 *
 * 视觉规范：悬浮胶囊三层结构（sys-ui-design/resources/components.md）
 * - 第1层：BlurView 毛玻璃
 * - 第2层：颜色叠加（opacity ≤ 0.6）
 * - 第3层：内容
 * - 阴影：未选中=灰色小投影，选中=紫色光晕
 */

import React, { useState, useCallback } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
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

    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: () => onPress?.(item),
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

    // 双状态阴影（P0 规范）
    const shadowStyle = selected
        ? { shadowColor: '#007AFF', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.45, shadowRadius: 18 }
        : elevated
            ? { shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 20 }
            : { shadowColor: '#1C1C1E', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.09, shadowRadius: 8 };

    return (
        <>
            {/* 外层：阴影载体（overflow: visible） */}
            <Animated.View
                {...pan.panHandlers}
                style={[
                    styles.cardOuter,
                    shadowStyle,
                    highlighted && { borderRadius: 20, borderWidth: 1.5, borderColor: 'rgba(99,102,241,0.3)' },
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                {/* 内层：overflow:hidden 裁切毛玻璃 */}
                <View
                    style={[
                        styles.cardInner,
                        selected && { borderColor: 'rgba(99,102,241,0.5)', borderWidth: 1.5 },
                    ]}
                    onLayout={handleLayout}
                >
                    {/* 第1层：毛玻璃 */}
                    <BlurView
                        intensity={ac.isDark ? 40 : 22}
                        tint={ac.isDark ? 'dark' : 'light'}
                        style={StyleSheet.absoluteFill}
                    />
                    {/* 第2层：颜色叠加 */}
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: ac.cardBg, opacity: 0.60 }]} />
                    {/* 第3层：内容 */}
                    {item.color && <View style={[styles.bar, { backgroundColor: item.color }]} />}
                    <View style={styles.body}>
                        <Text style={[styles.title, { color: ac.text1 }]} numberOfLines={2}>
                            {item.title || '无题'}
                        </Text>
                        {preview ? (
                            <Text style={[styles.preview, { color: ac.text2 }]} numberOfLines={3}>
                                {preview}
                            </Text>
                        ) : null}
                        {item.date && (
                            <Text style={[styles.date, { color: ac.text3 }]}>{item.date}</Text>
                        )}
                    </View>
                </View>
            </Animated.View>

            {/* 编辑模式端口 */}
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
                    zoomScaleRef={zoomScaleRef}
                />
            ))}
        </>
    );
};

const styles = StyleSheet.create({
    // 外层：overflow:visible，shadow 载体
    cardOuter: {
        position: 'absolute', width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: 20,
        elevation: 4,
    },
    // 内层：overflow:hidden，裁切 BlurView
    cardInner: {
        borderRadius: 20,
        overflow: 'hidden',
        minHeight: CARD_H_MIN,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150, 150, 150, 0.12)',
    },
    bar: { height: 4, width: '100%' },
    body: { padding: 14 },
    title: { fontSize: 15, lineHeight: 22, marginBottom: 4 },
    preview: { fontSize: 13, lineHeight: 17, marginBottom: 6 },
    date: { fontSize: 10, marginTop: 4 },
});

export { getPortPositions, CARD_W };
export default WhiteboardCard;
