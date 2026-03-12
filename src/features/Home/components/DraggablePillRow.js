/**
 * DraggablePillRow — 可长按拖动排序的胶囊标签行（横向滚动）
 *
 * 手势分层设计：
 * ┌──────────────────────────────────────────────┐
 * │ ScrollView  ← 处理横向滑动                    │
 * │  ┌──────┐ ┌──────┐ ┌──────┐                  │
 * │  │ Pill │ │ Pill │ │ Pill │  ← Pressable      │
 * │  │ tap  │ │ long │ │      │     tap / longPress│
 * │  └──────┘ └──────┘ └──────┘                  │
 * └──────────────────────────────────────────────┘
 *
 * - 普通滑动 → ScrollView 原生处理，不干扰
 * - 短按     → Pressable onPress → 切换筛选
 * - 长按     → 进入拖拽模式，禁用 ScrollView，PanResponder 接管
 *
 * 性能：Ref-Sync（遵循铁律）
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
    View,
    Text,
    PanResponder,
    Animated,
    StyleSheet,
    LayoutAnimation,
    UIManager,
    Platform,
    ScrollView,
    Pressable,
} from 'react-native';
import * as Haptics from 'expo-haptics';

if (Platform.OS === 'android') {
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const PILL_H = 36;
const PILL_GAP = 12;

const DraggablePillRow = React.memo(({
    pills = [],
    activeId,
    onPress,
    onReorder,
    style,
}) => {
    // ─── Layout tracking ───
    const pillLayouts = useRef({});
    const scrollRef = useRef(null);

    // ─── Drag state (Ref-Sync) ───
    const [draggingId, setDraggingId] = useState(null);
    const [orderedPills, setOrderedPills] = useState(pills);
    const draggingIdRef = useRef(null);
    const orderedPillsRef = useRef(pills);
    const dragPan = useRef(new Animated.ValueXY()).current;
    const dragScale = useRef(new Animated.Value(1)).current;

    // Sync pills prop
    useEffect(() => {
        setOrderedPills(pills);
        orderedPillsRef.current = pills;
    }, [pills]);

    // ─── Measure pills ───
    const handlePillLayout = useCallback((id, e) => {
        const { x, width } = e.nativeEvent.layout;
        pillLayouts.current[id] = { x, width };
    }, []);

    // ─── Find drop index ───
    const findDropIndex = useCallback((draggedId, dx) => {
        const plist = orderedPillsRef.current;
        const startLayout = pillLayouts.current[draggedId];
        if (!startLayout) return plist.findIndex(p => p.id === draggedId);

        const touchCenter = startLayout.x + startLayout.width / 2 + dx;
        for (let i = 0; i < plist.length; i++) {
            const layout = pillLayouts.current[plist[i].id];
            if (!layout) continue;
            if (touchCenter < layout.x + layout.width / 2) return i;
        }
        return plist.length - 1;
    }, []);

    // ─── Commit drag ───
    const commitDrag = useCallback(() => {
        const wasDragging = !!draggingIdRef.current;
        draggingIdRef.current = null;

        // Re-enable scroll
        scrollRef.current?.setNativeProps?.({ scrollEnabled: true });

        Animated.parallel([
            Animated.spring(dragScale, {
                toValue: 1, useNativeDriver: true, speed: 20, bounciness: 6,
            }),
            Animated.spring(dragPan, {
                toValue: { x: 0, y: 0 }, useNativeDriver: true, speed: 20, bounciness: 6,
            }),
        ]).start(() => {
            setDraggingId(null);
            if (wasDragging && onReorder) {
                onReorder(orderedPillsRef.current.map(p => p.id));
            }
        });
    }, [onReorder, dragPan, dragScale]);

    // ─── PanResponder (only active during drag) ───
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, gs) => {
                return !!draggingIdRef.current && (Math.abs(gs.dx) > 2);
            },
            onPanResponderMove: (_, gs) => {
                if (!draggingIdRef.current) return;
                dragPan.setValue({ x: gs.dx, y: 0 });

                const dropIdx = findDropIndex(draggingIdRef.current, gs.dx);
                const plist = [...orderedPillsRef.current];
                const curIdx = plist.findIndex(p => p.id === draggingIdRef.current);
                if (curIdx !== dropIdx && curIdx >= 0) {
                    const [moved] = plist.splice(curIdx, 1);
                    plist.splice(dropIdx, 0, moved);
                    orderedPillsRef.current = plist;
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                    setOrderedPills(plist);
                }
            },
            onPanResponderRelease: () => commitDrag(),
            onPanResponderTerminate: () => commitDrag(),
        }),
    ).current;

    // ─── Long-press activates drag ───
    const handleLongPress = useCallback((id) => {
        draggingIdRef.current = id;
        setDraggingId(id);
        dragPan.setValue({ x: 0, y: 0 });

        // Disable ScrollView scroll
        scrollRef.current?.setNativeProps?.({ scrollEnabled: false });

        Animated.spring(dragScale, {
            toValue: 1.1, useNativeDriver: true, speed: 20, bounciness: 8,
        }).start();

        try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (e) {}
    }, [dragPan, dragScale]);

    // ─── Render ───
    return (
        <View
            style={[styles.container, style]}
            {...panResponder.panHandlers}
        >
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.row}
            >
                {orderedPills.map((pill) => {
                    const isActive = pill.id === activeId;
                    const isDragging = pill.id === draggingId;

                    return (
                        <Animated.View
                            key={pill.id}
                            onLayout={(e) => handlePillLayout(pill.id, e)}
                            style={[
                                isDragging && {
                                    transform: [
                                        ...dragPan.getTranslateTransform(),
                                        { scale: dragScale },
                                    ],
                                    zIndex: 100,
                                },
                            ]}
                        >
                            <Pressable
                                onPress={() => onPress?.(pill.id)}
                                onLongPress={() => handleLongPress(pill.id)}
                                delayLongPress={400}
                                style={({ pressed }) => [
                                    styles.pill,
                                    isActive && styles.pillActive,
                                    isDragging && styles.pillDragging,
                                    pressed && !isDragging && styles.pillPressed,
                                ]}
                            >
                                <Text style={[
                                    styles.pillText,
                                    isActive && styles.pillTextActive,
                                ]}>
                                    {pill.label}
                                </Text>
                            </Pressable>
                        </Animated.View>
                    );
                })}
            </ScrollView>
        </View>
    );
});

DraggablePillRow.displayName = 'DraggablePillRow';

const styles = StyleSheet.create({
    container: {
        paddingHorizontal: 20,
        paddingBottom: 12,
        paddingTop: 4,
    },
    row: {
        flexDirection: 'row',
        gap: PILL_GAP,
        paddingRight: 20,
    },
    pill: {
        height: PILL_H,
        paddingHorizontal: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 24,
        backgroundColor: '#FFFFFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 1,
    },
    pillActive: {
        backgroundColor: '#2D2D31',
    },
    pillPressed: {
        opacity: 0.7,
    },
    pillDragging: {
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },
    pillText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#73737A',
    },
    pillTextActive: {
        color: '#FFF',
    },
});

export default DraggablePillRow;
