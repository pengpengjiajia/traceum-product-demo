/**
 * BoardGroupFrame — 白板分组框
 * 长按 200ms → 振动 → 拖拽整个分组框（内部卡片跟随）
 * 点击空白 → 删除分组
 *
 * 手势逻辑完全复用 WhiteboardCard 的 normalPan 模式
 */

import React, { useRef, useState, useCallback } from 'react';
import { View, Text, Alert, Animated, PanResponder, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';

const LONG_PRESS_MS = 200;
const MOVE_CANCEL = 5;

const BoardGroupFrame = ({ group, onDelete, onDragEnd, onDragMove, setScrollEnabled }) => {
    const posRef = useRef({ x: group.x, y: group.y });
    const [posState, setPosState] = useState({ x: group.x, y: group.y });
    const [elevated, setElevated] = useState(false);
    const isDragging = useRef(false);
    const didMove = useRef(false);
    const startPos = useRef({ x: 0, y: 0 });
    const longPressTimer = useRef(null);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    // 用 ref 保存 prop 回调，避免 PanResponder 闭包陷阱
    const cbRef = useRef({ onDragEnd, onDelete, onDragMove });
    cbRef.current = { onDragEnd, onDelete, onDragMove };

    const groupRef = useRef(group);
    groupRef.current = group;

    // *** 与 WhiteboardCard 完全相同的 activateDrag / deactivateDrag ***
    // 注意：直接引用 setScrollEnabled（同 WhiteboardCard），不走 cbRef
    const activateDrag = useCallback(() => {
        isDragging.current = true;
        startPos.current = { ...posRef.current };
        setScrollEnabled?.(false);
        setElevated(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.spring(scaleAnim, {
            toValue: 1.02, useNativeDriver: true, speed: 20, bounciness: 0,
        }).start();
    }, [scaleAnim, setScrollEnabled]);

    const deactivateDrag = useCallback(() => {
        isDragging.current = false;
        setScrollEnabled?.(true);
        setElevated(false);
        Animated.spring(scaleAnim, {
            toValue: 1, useNativeDriver: true, speed: 16, bounciness: 4,
        }).start();
    }, [scaleAnim, setScrollEnabled]);

    // ===== PanResponder — 完全复用 WhiteboardCard 的 normalPan =====
    const framePan = useRef(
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
                const nx = startPos.current.x + gs.dx;
                const ny = startPos.current.y + gs.dy;
                posRef.current = { x: nx, y: ny };
                setPosState({ x: nx, y: ny });
                // 实时通知父组件拖拽偏移，用于移动成员卡片
                const g = groupRef.current;
                cbRef.current.onDragMove?.(g.id, nx - g.x, ny - g.y);
            },
            onPanResponderRelease: (_, gs) => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) {
                    const fx = startPos.current.x + gs.dx;
                    const fy = startPos.current.y + gs.dy;
                    const g = groupRef.current;
                    const dx = fx - g.x;
                    const dy = fy - g.y;
                    posRef.current = { x: fx, y: fy };
                    setPosState({ x: fx, y: fy });
                    cbRef.current.onDragEnd?.(g.id, fx, fy, dx, dy);
                    deactivateDrag();
                } else if (!didMove.current) {
                    const g = groupRef.current;
                    Alert.alert('删除分组', `删除分组「${g.title}」？卡片不会被删除。`, [
                        { text: '取消', style: 'cancel' },
                        { text: '删除', style: 'destructive', onPress: () => cbRef.current.onDelete?.(g.id) },
                    ]);
                }
            },
            onPanResponderTerminate: () => {
                clearTimeout(longPressTimer.current);
                if (isDragging.current) deactivateDrag();
            },
        })
    ).current;

    return (
        <Animated.View
            {...framePan.panHandlers}
            style={[styles.frame, {
                left: posState.x,
                top: posState.y,
                width: group.width,
                height: group.height,
                zIndex: elevated ? 998 : 0,
                transform: [{ scale: scaleAnim }],
            }]}
        >
            {/* 标题栏 — 纯展示 */}
            <View style={styles.titleBar}>
                <Text style={styles.title}>{group.title || '未命名'}</Text>
                <Text style={styles.dragHint}>⋮⋮ 长按拖动</Text>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    frame: {
        position: 'absolute',
        overflow: 'visible',
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: 'rgba(99,102,241,0.3)',
        borderRadius: 16,
        backgroundColor: 'rgba(99,102,241,0.04)',
    },
    titleBar: {
        position: 'absolute',
        top: -16,
        left: 12,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#EEF0FA',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 16,
        gap: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    title: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 14,
        color: '#4F46E5',
    },
    dragHint: {
        fontSize: 10,
        color: 'rgba(99,102,241,0.4)',
        letterSpacing: -0.5,
    },
});

export default BoardGroupFrame;
