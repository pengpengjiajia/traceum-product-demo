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
    latestNote = null,   // { content, created_at } 或 null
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
                    styles.cardOuter,
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                {/* ── 第3层：氛围光 ── */}
                <View style={[styles.shadowLayer3, {
                    shadowColor: selected ? '#007AFF' : (ac.shadow || '#000'),
                    shadowOpacity: elevated ? 0.06 : (selected ? 0.08 : 0.02),
                    shadowRadius: elevated ? 30 : (selected ? 16 : 10),
                }]} />
                {/* ── 第2层：弥散光 ── */}
                <View style={[styles.shadowLayer2, {
                    shadowColor: selected ? '#007AFF' : (ac.shadow || '#000'),
                    shadowOpacity: elevated ? 0.08 : (selected ? 0.06 : 0.03),
                    shadowRadius: elevated ? 12 : (selected ? 6 : 4),
                }]} />
                {/* ── 第1层：本影 + 内容 ── */}
                <View style={[
                    styles.card,
                    { backgroundColor: ac.cardBg, borderColor: ac.cardBorder },
                    selected && { borderColor: 'rgba(0, 122, 255, 0.6)', borderWidth: 1.5 },
                    {
                        shadowColor: selected ? '#007AFF' : (ac.shadow || '#000'),
                        shadowOpacity: elevated ? 0.12 : (selected ? 0.08 : 0.05),
                        shadowRadius: elevated ? 6 : 2,
                    },
                ]}>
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
                        {latestNote?.title ? (
                            <View style={styles.noteRow}>
                                <View style={styles.noteAccent} />
                                <Text style={styles.notePreview} numberOfLines={1}>
                                    {latestNote.title}
                                </Text>
                            </View>
                        ) : null}
                    </View>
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
                    zoomScaleRef={zoomScaleRef}
                />
            ))}
        </>
    );
};

const getStatusColor = (status) => {
    switch (status) {
        case '正在使用': return { backgroundColor: 'rgba(28, 28, 30, 0.06)' };
        case '已告别': return { backgroundColor: 'rgba(142, 142, 147, 0.1)' };
        case '冷却期': return { backgroundColor: 'rgba(142, 142, 147, 0.08)' };
        default: return { backgroundColor: 'rgba(0, 122, 255, 0.08)' };
    }
};

const getStatusTextColor = (status) => {
    switch (status) {
        case '正在使用': return { color: '#1C1C1E' };
        case '已告别': return { color: '#8E8E93' };
        case '冷却期': return { color: '#8E8E93' };
        default: return { color: '#007AFF' };
    }
};

// 去除 Markdown 语法标记，只保留纯文字
const stripMarkdown = (text) => {
    if (!text) return '';
    return text
        .replace(/#+\s*/g, '')         // 标题
        .replace(/\*\*(.+?)\*\*/g, '$1') // 粗体
        .replace(/\*(.+?)\*/g, '$1')    // 斜体
        .replace(/^[-*+]\s+/gm, '')     // 列表
        .replace(/@[^\s@]+/g, '')       // @提及
        .replace(/\[(.+?)\]\(.+?\)/g, '$1') // 链接
        .trim();
};

const styles = StyleSheet.create({
    // 外壳：仅负责定位 + 允许阴影溢出
    cardOuter: {
        position: 'absolute', width: CARD_W, overflow: 'visible',
    },
    // 第3层：氛围光（绝对定位，铺满外壳）
    shadowLayer3: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        borderRadius: 20, borderCurve: 'continuous',
        backgroundColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
    },
    // 第2层：弥散光
    shadowLayer2: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        borderRadius: 20, borderCurve: 'continuous',
        backgroundColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
    },
    // 第1层：本影 + 内容容器
    card: {
        width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: 20, borderCurve: 'continuous',
        shadowOffset: { width: 0, height: 0 },
        elevation: 4,
        borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
    },
    imageWrap: { width: CARD_W, height: CARD_W },
    image: { width: '100%', height: '100%' },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    placeholderText: { fontSize: 28 },
    info: { padding: 10 },
    title: { fontSize: 13, lineHeight: 18, marginBottom: 3 },
    subtitle: { fontSize: 10, marginBottom: 4 },
    statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginTop: 2 },
    statusText: { fontSize: 9, fontWeight: '600' },
    noteRow: {
        flexDirection: 'row', alignItems: 'center',
        marginTop: 7,
    },
    noteAccent: {
        width: 2, height: 12, borderRadius: 1,
        backgroundColor: 'rgba(99,102,241,0.4)',
        marginRight: 5,
    },
    notePreview: {
        flex: 1,
        fontSize: 10, lineHeight: 14,
        color: 'rgba(0,0,0,0.4)',
        fontStyle: 'italic',
    },
});

export { CARD_W as ENTITY_CARD_W };
export default EntityWhiteboardCard;
