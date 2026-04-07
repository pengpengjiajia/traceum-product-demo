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
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { getSoulAttribute } from '@shared/theme/constants';
import useCardDrag from '../hooks/useCardDrag';
import PortDot, { getPortPositions } from './PortDot';

const CARD_W = 160;
const CARD_H_MIN = 80;

/** 去除 Markdown 语法标记，只保留纯文字 */
const stripMarkdown = (text) => {
    if (!text) return '';
    return text
        .replace(/^#{1,6}\s+/gm, '')     // # headings
        .replace(/\*\*(.+?)\*\*/g, '$1')  // **bold**
        .replace(/\*(.+?)\*/g, '$1')      // *italic*
        .replace(/~~(.+?)~~/g, '$1')      // ~~strike~~
        .replace(/`([^`]+)`/g, '$1')      // `code`
        .replace(/^[-*+]\s+/gm, '')       // list items
        .replace(/^\d+\.\s+/gm, '')       // numbered lists
        .replace(/^>\s+/gm, '')           // blockquotes
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // [link](url)
        .replace(/@(\S+)/g, '$1')         // @mentions
        .replace(/\n{2,}/g, ' ')          // collapse newlines
        .trim();
};

// 类型标签
const TYPE_CONFIG = {
    goal:    { label: '长期目标', fallbackColor: '#9B8EC4' },
    project: { label: '项目',     fallbackColor: '#8E9AAF' },
    habit:   { label: '行动',     fallbackColor: '#7BAF9E' },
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
    actions = [],
    compactMode = false,
}) => {
    const ac = useAdaptiveColors('thoughts');
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);
    const config = TYPE_CONFIG[planType] || TYPE_CONFIG.goal;
    const cardId = `plan_${item.id}`;

    const soulColor = getSoulAttribute(item?.color_type)?.color || config.fallbackColor;
    const isGoal = planType === 'goal';
    const isProject = planType === 'project';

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

    // ── 阴影参数：Goal 更重的悬浮感，Project 轻悬浮 ──
    const shadowBase = isGoal ? 0.06 : 0.04;
    const shadowElevated = isGoal ? 0.14 : 0.10;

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
                    shadowColor: selected ? soulColor : (isGoal ? soulColor : (ac.shadow || '#000')),
                    shadowOpacity: elevated ? (shadowElevated * 0.3) : (selected ? 0.10 : (isGoal ? 0.04 : 0.02)),
                    shadowRadius: elevated ? 30 : (selected ? 20 : (isGoal ? 14 : 10)),
                }]} />
                {/* ── 第2层：弥散光 ── */}
                <View style={[styles.shadowLayer2, {
                    shadowColor: selected ? soulColor : (isGoal ? soulColor : (ac.shadow || '#000')),
                    shadowOpacity: elevated ? (shadowElevated * 0.4) : (selected ? 0.08 : (isGoal ? 0.03 : 0.02)),
                    shadowRadius: elevated ? 14 : (selected ? 8 : (isGoal ? 6 : 4)),
                }]} />
                {/* ── 第1层：本影 + 内容 ── */}
                <View style={[
                    styles.card,
                    {
                        backgroundColor: ac.cardBg,
                        // Rim Light (S8/S9)
                        borderColor: 'rgba(150, 150, 150, 0.12)',
                        borderBottomColor: 'rgba(0, 0, 0, 0.04)',
                    },
                    selected && { borderColor: soulColor + '80', borderWidth: 1.5 },
                    {
                        shadowColor: selected ? soulColor : (isGoal ? soulColor : (ac.shadow || '#000')),
                        shadowOpacity: elevated ? shadowElevated : (selected ? 0.10 : shadowBase),
                        shadowRadius: elevated ? 6 : (isGoal ? 3 : 2),
                    },
                ]}>
                    {/* Goal: 灵魂色染底（12%）+ 渐变感 */}
                    {isGoal && (
                        <View style={[StyleSheet.absoluteFillObject, {
                            backgroundColor: soulColor + '1F',
                            borderRadius: 20,
                        }]} />
                    )}
                    {/* Project: 极淡灵魂色底板（4%） */}
                    {isProject && (
                        <View style={[StyleSheet.absoluteFillObject, {
                            backgroundColor: soulColor + '0A',
                            borderRadius: 20,
                        }]} />
                    )}

                    {/* 灵魂色左竖条：Goal 4px，Project 3px */}
                    <View style={[styles.soulBar, {
                        backgroundColor: soulColor,
                        width: isGoal ? 4 : 3,
                    }]} />

                    <View style={styles.body}>
                        {/* 类型标签 — Goal: 灵魂色药丸; Project/Habit: 灰色 */}
                        {isGoal ? (
                            <View style={[styles.typePill, { backgroundColor: soulColor + '1A' }]}>
                                <Text style={[styles.typePillText, { color: soulColor }]}>{config.label}</Text>
                            </View>
                        ) : (
                            <Text style={[styles.typeLabel, isProject && { color: soulColor + 'CC' }]}>{config.label}</Text>
                        )}
                        <Text style={[styles.title, { color: ac.text1 }]} numberOfLines={2}>{item.title || '未命名'}</Text>
                        {!!item.content && !compactMode && (
                            <Text style={[styles.contentPreview, { color: ac.text3 || '#999' }]} numberOfLines={2}>
                                {stripMarkdown(item.content)}
                            </Text>
                        )}
                        {isProject && !compactMode && item.progress != null && item.progress > 0 && (
                            <View style={[styles.progressBar, { backgroundColor: soulColor + '18' }]}>
                                <View style={[styles.progressFill, { width: `${Math.min(item.progress, 100)}%`, backgroundColor: soulColor }]} />
                            </View>
                        )}
                        {!compactMode && item.status && item.status !== 'todo' && (
                            <View style={[styles.statusBadge, { backgroundColor: soulColor + '12' }]}>
                                <Text style={[styles.statusText, { color: soulColor }]}>
                                    {item.status === 'done' ? '✓ 已完成' : item.status}
                                </Text>
                            </View>
                        )}
                        {/* Action 内嵌只读列表（compactMode / panorama） */}
                        {compactMode && actions.length > 0 && (
                            <View style={styles.actionList}>
                                {actions.slice(0, 4).map(a => (
                                    <View key={a.id} style={styles.actionItem}>
                                        <View style={[styles.actionDot, { backgroundColor: soulColor + '80' }]} />
                                        <Text style={[styles.actionText, { color: ac.text2 }]} numberOfLines={1}>{a.title}</Text>
                                    </View>
                                ))}
                                {actions.length > 4 && (
                                    <Text style={[styles.actionMore, { color: soulColor + '99' }]}>+{actions.length - 4} 项</Text>
                                )}
                            </View>
                        )}
                    </View>

                    {/* Inner Bevel 微倒角（物理厚度暗示） */}
                    <View style={styles.innerBevel} pointerEvents="none" />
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
                    zoomScaleRef={zoomScaleRef}
                />
            ))}
        </>
    );
};

const styles = StyleSheet.create({
    cardOuter: {
        position: 'absolute', width: CARD_W, overflow: 'visible',
    },
    shadowLayer3: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        borderRadius: 20, borderCurve: 'continuous',
        backgroundColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
    },
    shadowLayer2: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        borderRadius: 20, borderCurve: 'continuous',
        backgroundColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
    },
    card: {
        width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: 20, borderCurve: 'continuous',
        shadowOffset: { width: 0, height: 0 },
        elevation: 4,
        borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
        flexDirection: 'row',
    },
    soulBar: { alignSelf: 'stretch' },
    body: { flex: 1, padding: 12, paddingBottom: 10 },
    // Goal: 灵魂色药丸标签
    typePill: {
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
        marginBottom: 5,
    },
    typePillText: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
    // Project/Habit: 默认灰色标签
    typeLabel: { fontSize: 10, fontWeight: '600', color: '#8E8E93', marginBottom: 4, letterSpacing: 0.3 },
    title: { fontSize: 15, lineHeight: 20, marginBottom: 4 },
    contentPreview: { fontSize: 11, lineHeight: 15, marginBottom: 6 },
    progressBar: { height: 3, borderRadius: 1.5, marginBottom: 6, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 1.5 },
    statusBadge: {
        alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3,
        borderRadius: 8, marginTop: 4,
    },
    statusText: { fontSize: 9, fontWeight: '600' },
    // Action 内嵌列表
    actionList: { marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(60,60,67,0.06)', paddingTop: 6 },
    actionItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
    actionDot: { width: 4, height: 4, borderRadius: 2, marginRight: 6 },
    actionText: { fontSize: 10, flex: 1 },
    actionMore: { fontSize: 9, fontWeight: '600', marginTop: 2 },
    // Inner Bevel
    innerBevel: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 20, borderCurve: 'continuous',
        borderTopWidth: StyleSheet.hairlineWidth * 2,
        borderTopColor: 'rgba(255,255,255,0.7)',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(0,0,0,0.05)',
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
    },
});

export { CARD_W as PLAN_CARD_W };
export default PlanWhiteboardCard;
