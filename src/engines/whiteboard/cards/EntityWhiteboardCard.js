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
import { HOME_TEXT, READING } from "@shared/theme";
import useCardDrag from '../hooks/useCardDrag';
import PortDot, { getPortPositions } from './PortDot';
import {
    getWhiteboardCardBorderStyle,
    getWhiteboardCardShadow,
    getWhiteboardCardSurface,
    WHITEBOARD_CARD_RADIUS,
} from "./whiteboardCardChrome";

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
    zoomScaleValue = 1,
    latestNote = null,   // { content, created_at } 或 null
}) => {
    const ac = useAdaptiveColors('thoughts');
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);
    const { surfaceColor, washColor, borderColor, borderTopColor, borderBottomColor } = getWhiteboardCardSurface(ac);
    const titleColor = ac.isDark ? ac.text1 : READING.body.color;
    const subtitleColor = ac.isDark ? ac.text2 : HOME_TEXT.micro.color;
    const notePreviewColor = ac.isDark ? ac.text1 : READING.body.color;

    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: () => onPress?.(item),
        onSelect, setScrollEnabled, editMode,
        itemId: `entity_${item.id}`,
    });

    const hasImage = item.image && item.image.trim().length > 0;
    const statusLabel = item.status || '';
    const shadowStyle = getWhiteboardCardShadow({ selected, elevated, accentColor: '#007AFF' });
    const borderStyle = getWhiteboardCardBorderStyle({
        borderColor,
        borderTopColor,
        borderBottomColor,
        selected,
        selectedBorderColor: 'rgba(0, 122, 255, 0.6)',
        zoomScale: zoomScaleValue,
    });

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
                    shadowStyle,
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                <View style={[
                    styles.card,
                    { backgroundColor: surfaceColor },
                    borderStyle,
                ]}>
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: surfaceColor }]} />
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: washColor }]} />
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
                        <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>{item.title || '无名实体'}</Text>
                        {item.subtitle ? (
                            <Text style={[styles.subtitle, { color: subtitleColor }]} numberOfLines={1}>{item.subtitle}</Text>
                        ) : null}
                        {statusLabel ? (
                            <View style={[styles.statusBadge, getStatusColor(statusLabel)]}>
                                <Text style={[styles.statusText, getStatusTextColor(statusLabel)]}>{statusLabel}</Text>
                            </View>
                        ) : null}
                        {latestNote?.title ? (
                            <View style={styles.noteRow}>
                                <View style={styles.noteAccent} />
                                <Text style={[styles.notePreview, { color: notePreviewColor }]} numberOfLines={1}>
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

const styles = StyleSheet.create({
    // 外壳：仅负责定位 + 允许阴影溢出
    cardOuter: {
        position: 'absolute', width: CARD_W, overflow: 'visible',
        borderRadius: WHITEBOARD_CARD_RADIUS,
    },
    // 第1层：本影 + 内容容器
    card: {
        width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: WHITEBOARD_CARD_RADIUS, borderCurve: 'continuous',
        overflow: 'hidden',
    },
    imageWrap: { width: CARD_W, height: CARD_W },
    image: { width: '100%', height: '100%' },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    placeholderText: { fontSize: 28 },
    info: { padding: 10 },
    title: {
        fontSize: HOME_TEXT.caption.fontSize,
        lineHeight: HOME_TEXT.caption.lineHeight,
        fontWeight: READING.body.fontWeight,
        letterSpacing: READING.body.letterSpacing,
        marginBottom: 3,
    },
    subtitle: {
        fontSize: HOME_TEXT.micro.fontSize,
        lineHeight: HOME_TEXT.micro.lineHeight,
        fontWeight: HOME_TEXT.micro.fontWeight,
        letterSpacing: HOME_TEXT.micro.letterSpacing,
        marginBottom: 4,
    },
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
        fontSize: HOME_TEXT.caption.fontSize,
        lineHeight: HOME_TEXT.caption.lineHeight,
        fontWeight: READING.body.fontWeight,
        letterSpacing: READING.body.letterSpacing,
    },
});

export { CARD_W as ENTITY_CARD_W };
export default React.memo(EntityWhiteboardCard);
