/**
 * PlanWhiteboardCard — 白板上的规划卡片（目标 / 项目）
 *
 * 这张卡需要和规划全景列表保持同一种语义：
 * - 目标 = 摘要节点
 * - 项目 = 可执行单元，内嵌行动预览
 */

import React, { useState, useCallback, useMemo } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import {
    formatCompletedActionCount,
    formatRemainingItemCount,
    getPlanTypeLabel,
} from "@shared/i18n/domainLabels";
import { useLanguage } from "@shared/i18n/LanguageContext";
import { READING } from "@shared/theme";
import { getSoulAttribute } from "@shared/theme/constants";
import useCardDrag from "../hooks/useCardDrag";
import PortDot, { getPortPositions } from "./PortDot";
import {
    getWhiteboardCardBorderStyle,
    getWhiteboardCardShadow,
    getWhiteboardCardSurface,
    WHITEBOARD_CARD_RADIUS,
} from "./whiteboardCardChrome";

const CARD_W = 176;
const CARD_H_MIN = 88;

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
    goal: { fallbackColor: '#8E9AAF' },
    project: { fallbackColor: '#8E9AAF' },
    habit: { fallbackColor: '#7BAF9E' },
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
    zoomScaleValue = 1,
    actions = [],
    compactMode = false,
    visualMode = "default",
}) => {
    const { t } = useLanguage();
    const isPanoramaVisual = visualMode === "panorama";
    const ac = useAdaptiveColors(isPanoramaVisual ? "schedule" : "thoughts");
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);
    const config = TYPE_CONFIG[planType] || TYPE_CONFIG.goal;
    const cardId = `plan_${item.id}`;
    const { surfaceColor, washColor, borderColor, borderTopColor, borderBottomColor } = getWhiteboardCardSurface(ac);
    const previewColor = ac.isDark ? ac.text1 : READING.body.color;

    const soulColor = getSoulAttribute(item?.color_type)?.color || config.fallbackColor;
    const isGoal = planType === "goal";
    const isProject = planType === "project";
    const isDone = item?.status === "done" || item?.status === "farewell";
    const actionSummary = useMemo(() => {
        const total = actions.length;
        const completed = actions.filter((action) => action.status === "done").length;
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
        return { total, completed, progress };
    }, [actions]);
    const previewText = stripMarkdown(item.content || "");

    const handlePress = useCallback(() => {
        onPress?.(item, planType);
    }, [item, onPress, planType]);

    const handleLongPress = useMemo(() => {
        if (!onLongPress) return undefined;
        return () => onLongPress(item, planType);
    }, [item, onLongPress, planType]);

    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: handlePress,
        onLongPress: handleLongPress,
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

    const shadowStyle = getWhiteboardCardShadow({
        selected,
        elevated,
        accentColor: soulColor,
    });
    const borderStyle = getWhiteboardCardBorderStyle({
        borderColor,
        borderTopColor,
        borderBottomColor,
        selected,
        selectedBorderColor: soulColor + "88",
        zoomScale: zoomScaleValue,
    });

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
                    borderStyle,
                    {
                        backgroundColor: surfaceColor,
                    },
                ]}>
                    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: surfaceColor }]} />
                    <View style={[StyleSheet.absoluteFillObject, { backgroundColor: washColor }]} />
                    {isGoal && (
                        <View style={[StyleSheet.absoluteFillObject, {
                            backgroundColor: compactMode ? soulColor + "12" : soulColor + '16',
                            borderRadius: WHITEBOARD_CARD_RADIUS,
                        }]} />
                    )}
                    {isProject && (
                        <View style={[StyleSheet.absoluteFillObject, {
                            backgroundColor: compactMode ? soulColor + "08" : soulColor + '0A',
                            borderRadius: WHITEBOARD_CARD_RADIUS,
                        }]} />
                    )}

                    <View style={[styles.soulBar, {
                        backgroundColor: soulColor,
                        width: isGoal ? 5 : 4,
                    }]} />

                    <View style={styles.body}>
                        <View style={styles.headerRow}>
                            <View style={styles.headerCopy}>
                                <Text style={[styles.typeLabel, { color: isGoal ? soulColor : ac.text2 }]}>
                                    {getPlanTypeLabel(planType, t)}
                                </Text>
                                <Text
                                    style={[
                                        styles.title,
                                        { color: ac.text1 },
                                        isDone && styles.doneTitle,
                                    ]}
                                    numberOfLines={2}
                                >
                                    {item.title || t("common.unnamed", "未命名")}
                                </Text>
                            </View>
                            {isProject && (
                                <View
                                    style={[
                                        styles.countBadge,
                                        { backgroundColor: soulColor + "16" },
                                    ]}
                                >
                                    <Text style={[styles.countText, { color: soulColor }]}>
                                        {actionSummary.total || "·"}
                                    </Text>
                                </View>
                            )}
                        </View>

                        {isGoal && previewText ? (
                            <Text style={[styles.contentPreview, { color: previewColor }]} numberOfLines={3}>
                                {previewText}
                            </Text>
                        ) : null}

                        {isProject && (
                            <Text style={[styles.metaText, { color: ac.text2 }]} numberOfLines={1}>
                                {actionSummary.total > 0
                                    ? formatCompletedActionCount(
                                        t,
                                        actionSummary.completed,
                                        actionSummary.total,
                                    )
                                    : t("planning.noActionsYet", "还没有拆成行动")}
                            </Text>
                        )}

                        {isProject && actionSummary.total > 0 && (
                            <View style={[styles.progressBar, { backgroundColor: soulColor + '14' }]}>
                                <View
                                    style={[
                                        styles.progressFill,
                                        {
                                            width: `${Math.min(actionSummary.progress, 100)}%`,
                                            backgroundColor: soulColor,
                                        },
                                    ]}
                                />
                            </View>
                        )}

                        {(compactMode || isProject) && actions.length > 0 && (
                            <View style={styles.actionList}>
                                {actions.slice(0, compactMode ? 4 : 3).map(a => (
                                    <View key={a.id} style={styles.actionItem}>
                                        <View
                                            style={[
                                                styles.actionDot,
                                                {
                                                    backgroundColor:
                                                        a.status === "done" ? soulColor : soulColor + "70",
                                                    opacity: a.status === "done" ? 0.9 : 0.7,
                                                },
                                            ]}
                                        />
                                        <Text
                                            style={[
                                                styles.actionText,
                                                { color: ac.text2 },
                                                a.status === "done" && styles.actionDoneText,
                                            ]}
                                            numberOfLines={1}
                                        >
                                            {a.title}
                                        </Text>
                                    </View>
                                ))}
                                {actions.length > (compactMode ? 4 : 3) && (
                                    <Text style={[styles.actionMore, { color: soulColor + '99' }]}>
                                        {formatRemainingItemCount(
                                            t,
                                            actions.length - (compactMode ? 4 : 3),
                                        )}
                                    </Text>
                                )}
                            </View>
                        )}

                        {!compactMode && !isGoal && previewText ? (
                            <Text style={[styles.contentPreview, { color: previewColor }]} numberOfLines={2}>
                                {previewText}
                            </Text>
                        ) : null}

                        {item.status && item.status !== 'todo' && !compactMode && (
                            <View style={[styles.statusBadge, { backgroundColor: soulColor + '12' }]}>
                                <Text style={[styles.statusText, { color: soulColor }]}>
                                    {item.status === 'done'
                                        ? t("planning.status.done", "✓ 已完成")
                                        : item.status}
                                </Text>
                            </View>
                        )}
                    </View>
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
        borderRadius: WHITEBOARD_CARD_RADIUS,
    },
    card: {
        width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: WHITEBOARD_CARD_RADIUS, borderCurve: 'continuous',
        overflow: 'hidden',
        flexDirection: 'row',
    },
    soulBar: { alignSelf: 'stretch' },
    body: { flex: 1, padding: 12, paddingBottom: 11 },
    headerRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 8,
    },
    headerCopy: {
        flex: 1,
    },
    countBadge: {
        minWidth: 24,
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
    },
    countText: { fontSize: 11, fontWeight: "600" },
    typeLabel: { fontSize: 10, fontWeight: '600', marginBottom: 4, letterSpacing: 0.3 },
    title: { fontSize: 15, lineHeight: 20, marginBottom: 2, fontWeight: "600" },
    doneTitle: {
        textDecorationLine: "line-through",
        opacity: 0.68,
    },
    metaText: { fontSize: 11, lineHeight: 15, marginTop: 5, marginBottom: 6 },
    contentPreview: {
        fontSize: 13,
        lineHeight: 18,
        fontWeight: READING.body.fontWeight,
        letterSpacing: READING.body.letterSpacing,
        marginTop: 6,
        marginBottom: 2,
    },
    progressBar: { height: 4, borderRadius: 999, marginTop: 4, marginBottom: 8, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 999 },
    statusBadge: {
        alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3,
        borderRadius: 8, marginTop: 4,
    },
    statusText: { fontSize: 9, fontWeight: '600' },
    // Action 内嵌列表
    actionList: {
        marginTop: 8,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(60,60,67,0.08)',
        paddingTop: 7,
    },
    actionItem: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
    actionDot: { width: 4, height: 4, borderRadius: 2, marginRight: 6 },
    actionText: { fontSize: 10, flex: 1 },
    actionDoneText: {
        textDecorationLine: "line-through",
        opacity: 0.65,
    },
    actionMore: { fontSize: 9, fontWeight: '600', marginTop: 2 },
});

export { CARD_W as PLAN_CARD_W };
export default React.memo(PlanWhiteboardCard);
