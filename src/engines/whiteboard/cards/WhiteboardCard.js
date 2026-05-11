/**
 * WhiteboardCard — 白板中的卡片
 *
 * 两种模式：
 * 普通模式：点击=打开详情，长按=拖拽移动
 * 编辑模式：点击=选中/反选，长按=打开详情，四边有连接端口可拖拽连线
 *
 * 视觉规范：悬浮胶囊三层结构（sys-ui-design/resources/components.md）
 * - 内容层统一使用静态 surface + wash；不再让 iOS / Android 分裂成两套材质
 * - 第2层：颜色叠加（opacity ≤ 0.6）
 * - 第3层：内容
 * - 阴影：未选中=灰色小投影，选中=紫色光晕
 */

import React, { useState, useCallback, useMemo } from "react";
import { View, Text, Animated, StyleSheet } from "react-native";
import { Image } from "expo-image";
import useAdaptiveColors from "@shared/hooks/useAdaptiveColors";
import { HOME_TEXT, READING } from "@shared/theme";
import useCardDrag from "../hooks/useCardDrag";
import PortDot, { getPortPositions } from "./PortDot";
import {
    getWhiteboardTextPreview,
    isWhiteboardImageOnlyCard,
    parseWhiteboardImageUris,
} from "../whiteboardMedia";
import {
    getWhiteboardCardBorderStyle,
    getWhiteboardCardShadow,
    getWhiteboardCardSurface,
    WHITEBOARD_CARD_RADIUS,
    WHITEBOARD_CARD_SELECTED_BORDER,
} from "./whiteboardCardChrome";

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
    zoomScaleValue = 1,
}) => {
    const ac = useAdaptiveColors("thoughts");
    const [cardHeight, setCardHeight] = useState(CARD_H_MIN);
    const { surfaceColor, washColor, borderColor, borderTopColor, borderBottomColor } = getWhiteboardCardSurface(ac);
    const titleColor = ac.isDark ? ac.text1 : "#1A1A1A";
    const previewColor = ac.isDark ? ac.text1 : READING.body.color;
    const dateColor = ac.isDark ? ac.text3 : HOME_TEXT.micro.color;

    const { pan, posState, elevated, zIdx, scaleAnim } = useCardDrag({
        initialX, initialY, zoomScaleRef,
        onDragEnd, onDragMove,
        onPress: () => onPress?.(item),
        onSelect, setScrollEnabled, editMode,
        itemId: item.id,
    });

    const preview = getWhiteboardTextPreview(item.content);
    const imageUris = useMemo(() => parseWhiteboardImageUris(item.images), [item.images]);
    const firstImageUri = imageUris[0] || null;
    const isImageOnlyCard = isWhiteboardImageOnlyCard(item, imageUris, preview);

    const ports = getPortPositions(CARD_W, cardHeight);

    const handleLayout = useCallback((e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 0) {
            setCardHeight(h);
            onHeightChange?.(item.id, h);
        }
    }, [item.id, onHeightChange]);

    // 双状态阴影（P0 规范）
    const shadowStyle = getWhiteboardCardShadow({ selected, elevated, accentColor: "#007AFF" });
    const borderStyle = getWhiteboardCardBorderStyle({
        borderColor,
        borderTopColor,
        borderBottomColor,
        selected,
        selectedBorderColor: WHITEBOARD_CARD_SELECTED_BORDER,
        zoomScale: zoomScaleValue,
    });

    return (
        <>
            {/* 外层：阴影载体（overflow: visible） */}
            <Animated.View
                {...pan.panHandlers}
                style={[
                    styles.cardOuter,
                    shadowStyle,
                    highlighted && { borderRadius: WHITEBOARD_CARD_RADIUS, borderWidth: 1.5, borderColor: "rgba(99,102,241,0.3)" },
                    { left: posState.x, top: posState.y, zIndex: zIdx, transform: [{ scale: scaleAnim }] },
                ]}
            >
                {/* 内层：overflow:hidden 裁切毛玻璃 */}
                <View
                    style={[
                        styles.cardInner,
                        isImageOnlyCard && styles.photoCardInner,
                        borderStyle,
                        {
                          backgroundColor: surfaceColor,
                        },
                    ]}
                    onLayout={handleLayout}
                >
                    {/* 第1层：统一静态 surface */}
                    <View
                        style={[
                            StyleSheet.absoluteFill,
                            {
                                backgroundColor: surfaceColor,
                            },
                        ]}
                    />
                    {/* 第2层：轻洗色，两个端保持同一轮廓感 */}
                    <View
                        style={[
                            StyleSheet.absoluteFill,
                            {
                                backgroundColor: washColor,
                                opacity: 1,
                            },
                        ]}
                    />
                    {/* 第3层：内容 */}
                    {isImageOnlyCard ? (
                        <Image
                            source={{ uri: firstImageUri }}
                            style={styles.photoImage}
                            contentFit="cover"
                        />
                    ) : (
                        <>
                            {item.color && <View style={[styles.bar, { backgroundColor: item.color }]} />}
                            {firstImageUri ? (
                                <Image
                                    source={{ uri: firstImageUri }}
                                    style={styles.inlineImage}
                                    contentFit="cover"
                                />
                            ) : null}
                            <View style={styles.body}>
                                <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>
                                    {item.title || "无题"}
                                </Text>
                                {preview ? (
                                    <Text style={[styles.preview, { color: previewColor }]} numberOfLines={3}>
                                        {preview}
                                    </Text>
                                ) : null}
                                {item.date && (
                                    <Text style={[styles.date, { color: dateColor }]}>{item.date}</Text>
                                )}
                            </View>
                        </>
                    )}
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
        position: "absolute", width: CARD_W, minHeight: CARD_H_MIN,
        borderRadius: WHITEBOARD_CARD_RADIUS,
        elevation: 0,
    },
    // 内层：overflow:hidden，裁切 BlurView
    cardInner: {
        borderRadius: WHITEBOARD_CARD_RADIUS,
        overflow: "hidden",
        minHeight: CARD_H_MIN,
    },
    photoCardInner: {
        minHeight: 0,
        aspectRatio: 1,
    },
    bar: { height: 4, width: "100%" },
    photoImage: {
        width: "100%",
        height: "100%",
    },
    inlineImage: {
        width: "100%",
        height: 112,
    },
    body: {
        paddingHorizontal: 14,
        paddingTop: 13,
        paddingBottom: 12,
    },
    title: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: HOME_TEXT.cardTitle.fontWeight,
        letterSpacing: 0,
        marginBottom: 5,
    },
    preview: {
        fontSize: 13,
        lineHeight: 20,
        fontWeight: READING.body.fontWeight,
        letterSpacing: READING.body.letterSpacing,
        marginBottom: 7,
    },
    date: {
        fontSize: HOME_TEXT.micro.fontSize,
        lineHeight: HOME_TEXT.micro.lineHeight,
        fontWeight: HOME_TEXT.micro.fontWeight,
        letterSpacing: HOME_TEXT.micro.letterSpacing,
        fontVariant: ["tabular-nums"],
        marginTop: 2,
    },
});

export { getPortPositions, CARD_W };
export default React.memo(WhiteboardCard);
