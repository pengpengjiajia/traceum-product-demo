/**
 * StickyNote — 白板便签
 * 轻量可拖拽文本块，长按删除
 */

import React, { useRef, useState, useCallback } from 'react';
import { Text, Animated, PanResponder, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WHITEBOARD_GESTURE } from '@engines/whiteboard/whiteboardGestureConfig';
import { useLanguage } from "@shared/i18n";

const NOTE_W = 140;
const NOTE_H = 80;
const LONG_PRESS_MS = WHITEBOARD_GESTURE.NODE_LONG_PRESS_MS;
const MOVE_CANCEL = WHITEBOARD_GESTURE.NODE_MOVE_CANCEL_PX;

const COLORS = {
    yellow: { bg: '#FEF9C3', text: '#78350F' },
    blue: { bg: '#DBEAFE', text: '#1E3A8A' },
    green: { bg: '#D1FAE5', text: '#064E3B' },
    pink: { bg: '#FCE7F3', text: '#831843' },
};

const StickyNote = ({
    note,
    onDragEnd,
    onDelete,
    onEdit,
    setScrollEnabled,
    zoomScaleRef,
}) => {
    const { t } = useLanguage();
    const posRef = useRef({ x: note.x, y: note.y });
    const [posState, setPosState] = useState({ x: note.x, y: note.y });
    const [elevated, setElevated] = useState(false);
    const isDragging = useRef(false);
    const didMove = useRef(false);
    const startPos = useRef({ x: 0, y: 0 });
    const longPressTimer = useRef(null);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const activateDrag = useCallback(() => {
        isDragging.current = true;
        startPos.current = { ...posRef.current };
        setScrollEnabled?.(false);
        setElevated(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.spring(scaleAnim, {
            toValue: 1.05, useNativeDriver: true, speed: 20, bounciness: 0,
        }).start();
    }, [scaleAnim, setScrollEnabled]);

    const deactivateDrag = useCallback(() => {
        isDragging.current = false;
        setElevated(false);
        setScrollEnabled?.(true);
        Animated.spring(scaleAnim, {
            toValue: 1, useNativeDriver: true, speed: 16, bounciness: 4,
        }).start();
    }, [scaleAnim, setScrollEnabled]);

    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                isDragging.current = false;
                didMove.current = false;
                longPressTimer.current = setTimeout(() => activateDrag(), LONG_PRESS_MS);
            },
            onPanResponderTerminationRequest: () => !isDragging.current,
            onPanResponderMove: (_, gs) => {
                if (!isDragging.current) {
                    if (Math.abs(gs.dx) > MOVE_CANCEL || Math.abs(gs.dy) > MOVE_CANCEL) {
                        clearTimeout(longPressTimer.current);
                        didMove.current = true;
                    }
                    return;
                }
                didMove.current = true;
                const z = zoomScaleRef?.current || zoomScaleRef?.value || 1;
                const nx = startPos.current.x + gs.dx / z;
                const ny = startPos.current.y + gs.dy / z;
                posRef.current = { x: nx, y: ny };
                setPosState({ x: nx, y: ny });
            },
            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) {
                    const z = zoomScaleRef?.current || zoomScaleRef?.value || 1;
                    const fx = startPos.current.x + gs.dx / z;
                    const fy = startPos.current.y + gs.dy / z;
                    posRef.current = { x: fx, y: fy };
                    setPosState({ x: fx, y: fy });
                    onDragEnd?.(note.id, fx, fy);
                    deactivateDrag();
                } else if (!didMove.current) {
                    // 点击 → 编辑
                    onEdit?.(note);
                }
            },
            onPanResponderTerminate: () => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) deactivateDrag();
            },
        })
    ).current;

    const c = COLORS[note.color] || COLORS.yellow;

    return (
        <Animated.View
            {...pan.panHandlers}
            style={[
                styles.note,
                { backgroundColor: c.bg },
                elevated && styles.noteUp,
                { left: posState.x, top: posState.y, transform: [{ scale: scaleAnim }] },
            ]}
        >
            <Text style={[styles.noteText, { color: c.text }]} numberOfLines={4}>
                {note.text || t("whiteboard.stickyNote.editPlaceholder", "点击编辑")}
            </Text>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    note: {
        position: 'absolute', width: NOTE_W, minHeight: NOTE_H,
        borderRadius: 20, padding: 14,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.04, shadowRadius: 8,
    },
    noteUp: {
        shadowOpacity: 0.12, shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
    },
    noteText: { fontSize: 15, lineHeight: 22, fontWeight: '500' },
});

export default React.memo(StickyNote);
