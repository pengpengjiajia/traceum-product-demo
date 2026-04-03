/**
 * DraggablePillRow — 可长按拖动排序的胶囊标签行（横向滚动）
 *
 * 编辑模式：isEditing=true 时
 *  - flexWrap 多行排列（屏幕外 pill 平移到下一行）
 *  - 每个 pill 右上角显示 ✕ 删除按钮
 *  - 末尾追加 ＋ 添加按钮
 *  - 点击 pill → 直接选中显示对应内容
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
    Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';
import { getSoulAttribute } from '@shared/theme/constants';

if (Platform.OS === 'android') {
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const PILL_H = 36;
const PILL_GAP = 12;

const AnimatedPill = React.memo(({
    pill, isActive, isDragging, canEdit, canDelete, isDisabled,
    getPressScale, dragPan, dragScale,
    handlePillLayout, handlePillPress, handleLongPress, handlePressIn, handlePressOut, handleDelete, onRename,
    isDark,
    isPlaceholder = false,
    isOverlay = false,
    dragStartLayoutRef
}) => {
    const pillPressScale = getPressScale(pill.id);
    const glowAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;

    useEffect(() => {
        Animated.timing(glowAnim, {
            toValue: isActive ? 1 : 0,
            duration: isActive ? 200 : 150,
            useNativeDriver: false,
        }).start();
    }, [isActive]);

    const animatedShadowOpacity = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.06, 0.35],
    });
    const animatedShadowRadius = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [3, 10],
    });
    const pillColor = pill.color_type ? getSoulAttribute(pill.color_type).color : '#6B6B8D';
    const animatedBgColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.15)', pillColor],
    });
    const animatedTextColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? '#1C1C1E' : '#7B8A92', '#FFFFFF'],
    });
    const animatedShadowColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['#000000', pillColor],
    });
    const animatedBorderColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)', pillColor + '80'],
    });
    const animatedBorderBottomColor = glowAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)', pillColor + '33'],
    });

    return (
        <Animated.View
            onLayout={(e) => {
                if (!isOverlay) handlePillLayout(pill.id, e);
            }}
            style={[
                isOverlay && dragStartLayoutRef?.current && {
                    position: 'absolute',
                    top: dragStartLayoutRef.current.y,
                    left: dragStartLayoutRef.current.x,
                    width: dragStartLayoutRef.current.width,
                    zIndex: 999,
                },
                {
                    opacity: isPlaceholder ? 0 : 1,
                    transform: [
                        ...(isOverlay ? dragPan.getTranslateTransform() : []),
                        { scale: (isOverlay || isDragging)
                            ? Animated.multiply(dragScale, pillPressScale)
                            : pillPressScale },
                    ],
                },
                isOverlay && { zIndex: 100 },
            ]}
        >
            <Animated.View style={{
                borderRadius: PILL_H / 2,
                borderCurve: 'continuous',
                shadowColor: animatedShadowColor,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: Animated.multiply(animatedShadowOpacity, 0.3),
                shadowRadius: Animated.multiply(animatedShadowRadius, 2.5),
                elevation: 1,
            }}>
                <Animated.View style={{
                    borderRadius: PILL_H / 2,
                    borderCurve: 'continuous',
                    shadowColor: animatedShadowColor,
                    shadowOffset: { width: 0, height: 0 },
                    shadowOpacity: Animated.multiply(animatedShadowOpacity, 0.4),
                    shadowRadius: Animated.multiply(animatedShadowRadius, 1.2),
                }}>
                    <Animated.View
                        style={[
                            {
                                borderRadius: PILL_H / 2,
                                borderCurve: 'continuous',
                                shadowColor: animatedShadowColor,
                                shadowOffset: { width: 0, height: 0 },
                                shadowOpacity: animatedShadowOpacity,
                                shadowRadius: animatedShadowRadius,
                            },
                            isOverlay && {
                                shadowOpacity: 0.25,
                                shadowRadius: 16,
                                shadowOffset: { width: 0, height: 4 },
                                elevation: 10,
                            },
                        ]}
                    >
                        <Animated.View
                            style={[
                                styles.pill,
                                canEdit && styles.pillEditing,
                                {
                                    borderRadius: PILL_H / 2,
                                    borderWidth: StyleSheet.hairlineWidth,
                                    borderColor: animatedBorderColor,
                                    borderBottomColor: animatedBorderBottomColor,
                                    borderCurve: 'continuous',
                                }
                            ]}
                        >
                            <BlurView
                                intensity={isActive ? 0 : (isDark ? 40 : 25)}
                                tint={isDark ? 'light' : 'default'}
                                style={StyleSheet.absoluteFill}
                            />
                            <Animated.View
                                style={[
                                    StyleSheet.absoluteFill,
                                    { backgroundColor: animatedBgColor },
                                ]}
                            />
                            <Animated.View
                                style={[
                                    StyleSheet.absoluteFill,
                                    {
                                        borderRadius: PILL_H / 2,
                                        borderWidth: StyleSheet.hairlineWidth,
                                        borderTopWidth: StyleSheet.hairlineWidth * 2,
                                        borderTopColor: glowAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [
                                                isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                                                'rgba(255,255,255,0.25)' 
                                            ]
                                        }),
                                        borderBottomColor: glowAnim.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [
                                                isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)',
                                                'rgba(0,0,0,0.15)'
                                            ]
                                        }),
                                        borderLeftColor: 'transparent',
                                        borderRightColor: 'transparent',
                                        borderCurve: 'continuous',
                                    }
                                ]}
                                pointerEvents="none"
                            />
                            <Pressable
                                onPress={() => handlePillPress(pill)}
                                onLongPress={() => canEdit && handleLongPress(pill.id)}
                                onPressIn={() => handlePressIn(pill.id)}
                                onPressOut={() => handlePressOut(pill.id)}
                                delayLongPress={400}
                                style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
                            >
                                <Animated.Text style={[
                                    styles.pillText,
                                    { color: animatedTextColor, fontWeight: isActive ? '700' : '600' },
                                ]}>
                                    {pill.label}
                                </Animated.Text>
                            </Pressable>
                        </Animated.View>
                    </Animated.View>
                </Animated.View>
            </Animated.View>

            {canEdit && !isPlaceholder && (
                <Bounceable
                    onPress={() => {
                        const actions = [
                            {
                                text: '重命名',
                                onPress: () => {
                                    Alert.prompt(
                                        '重命名分类',
                                        null,
                                        (newTitle) => {
                                            if (newTitle && newTitle.trim()) {
                                                onRename?.(pill.id, newTitle.trim());
                                            }
                                        },
                                        'plain-text',
                                        pill.label,
                                    );
                                },
                            },
                        ];
                        if (canDelete) {
                            actions.push({
                                text: '删除',
                                style: 'destructive',
                                onPress: () => handleDelete(pill),
                            });
                        }
                        actions.push({ text: '取消', style: 'cancel' });
                        Alert.alert(pill.label, null, actions);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{ position: 'absolute', top: -6, right: -6, zIndex: 10 }}
                    contentStyle={styles.deleteBadge}
                >
                    <BlurView intensity={30} tint="default" style={StyleSheet.absoluteFill} />
                    <Ionicons name="pencil" size={10} color="#1C1C1E" />
                </Bounceable>
            )}
        </Animated.View>
    );
});

const DraggablePillRow = React.memo(({
    pills = [],
    activeId,
    onPress,
    onReorder,
    isEditing = false,
    moveMode = false,
    leafIds,
    onDelete,
    onAdd,
    onRename,
    onDragStart,
    onDragEnd,
    page,
    style,
}) => {
    const ac = useAdaptiveColors(page || undefined);
    const isDark = ac.isDark;
    // ─── Layout tracking ───
    const pillLayouts = useRef({});
    const scrollRef = useRef(null);

    // ─── Press scale (tactile bounce per pill) ───
    const pressScales = useRef({});
    const getPressScale = useCallback((id) => {
        if (!pressScales.current[id]) {
            pressScales.current[id] = new Animated.Value(1);
        }
        return pressScales.current[id];
    }, []);



    // ─── Drag state (Ref-Sync) ───
    const [draggingId, setDraggingId] = useState(null);
    const [orderedPills, setOrderedPills] = useState(pills);
    const draggingIdRef = useRef(null);
    const orderedPillsRef = useRef(pills);
    const dragPan = useRef(new Animated.ValueXY()).current;
    const dragScale = useRef(new Animated.Value(1)).current;

    const dragStartLayoutRef = useRef(null);
    const lastDropIdxRef = useRef(-1);

    // Sync pills prop
    useEffect(() => {
        setOrderedPills(pills);
        orderedPillsRef.current = pills;
    }, [pills]);

    // ─── Measure pills ───
    const handlePillLayout = useCallback((id, e) => {
        const { x, y, width, height } = e.nativeEvent.layout;
        pillLayouts.current[id] = { x, y, width, height };
    }, []);

    // ─── Find drop index (2D Euclidean Distance) ───
    const findDropIndex = useCallback((draggedId, dx, dy) => {
        const plist = orderedPillsRef.current;
        const startLayout = dragStartLayoutRef.current || pillLayouts.current[draggedId];
        if (!startLayout) return plist.findIndex(p => p.id === draggedId);

        const touchX = startLayout.x + startLayout.width / 2 + dx;
        const touchY = startLayout.y + startLayout.height / 2 + dy;

        let closestIdx = -1;
        let minDistance = Infinity;

        for (let i = 0; i < plist.length; i++) {
            const pid = plist[i].id;
            const layout = pillLayouts.current[pid];
            if (!layout) continue;

            const targetCenterX = layout.x + layout.width / 2;
            const targetCenterY = layout.y + layout.height / 2;

            const distSq = Math.pow(touchX - targetCenterX, 2) + Math.pow(touchY - targetCenterY, 2);
            if (distSq < minDistance) {
                minDistance = distSq;
                closestIdx = i;
            }
        }
        return closestIdx !== -1 ? closestIdx : plist.length - 1;
    }, []);

    // ─── Commit drag ───
    const commitDrag = useCallback(() => {
        const id = draggingIdRef.current;
        const wasDragging = !!id;
        draggingIdRef.current = null;

        // Re-enable scroll
        scrollRef.current?.setNativeProps?.({ scrollEnabled: true });

        let targetDx = 0;
        let targetDy = 0;
        if (id && dragStartLayoutRef.current && pillLayouts.current[id]) {
            const startNode = dragStartLayoutRef.current;
            const finalNode = pillLayouts.current[id];
            targetDx = finalNode.x - startNode.x;
            targetDy = finalNode.y - startNode.y;
        }

        Animated.parallel([
            Animated.spring(dragScale, {
                toValue: 1, useNativeDriver: true, speed: 20, bounciness: 6,
            }),
            Animated.spring(dragPan, {
                toValue: { x: targetDx, y: targetDy }, useNativeDriver: true, speed: 20, bounciness: 6,
            }),
        ]).start(() => {
            setDraggingId(null);
            onDragEnd?.();
            if (wasDragging && onReorder) {
                onReorder(orderedPillsRef.current.map(p => p.id));
            }
        });
    }, [onReorder, dragPan, dragScale]);

    // ─── PanResponder (only active during drag) ───
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            // capture 阶段拦截：longPress 后 Pressable 仍持有响应器，
            // 只有 capture 才能在 Pressable 处理 move 之前抢到手势
            onMoveShouldSetPanResponderCapture: (_, gs) => {
                return !!draggingIdRef.current && (Math.abs(gs.dx) > 2 || Math.abs(gs.dy) > 2);
            },
            onPanResponderMove: (_, gs) => {
                if (!draggingIdRef.current) return;
                dragPan.setValue({ x: gs.dx, y: gs.dy });

                const dropIdx = findDropIndex(draggingIdRef.current, gs.dx, gs.dy);
                if (dropIdx !== lastDropIdxRef.current) {
                    lastDropIdxRef.current = dropIdx;
                    try { Haptics.selectionAsync(); } catch (e) {}
                }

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

    const handleLongPress = useCallback((id) => {
        onDragStart?.();
        dragStartLayoutRef.current = pillLayouts.current[id];
        lastDropIdxRef.current = -1;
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

    // ─── Press handler（编辑/正常模式统一：点击即选中） ───
    const handlePillPress = useCallback((pill) => {
        onPress?.(pill.id);
    }, [onPress]);

    // ─── Tactile bounce（弹簧缩放 + 触觉反馈，与实体卡片一致） ───
    const handlePressIn = useCallback((id) => {
        try { Haptics.selectionAsync(); } catch (e) {}
        Animated.spring(getPressScale(id), {
            toValue: 0.92,
            useNativeDriver: true,
            speed: 40,
            bounciness: 0,
        }).start();
    }, [getPressScale]);

    const handlePressOut = useCallback((id) => {
        Animated.spring(getPressScale(id), {
            toValue: 1,
            useNativeDriver: true,
            speed: 24,
            bounciness: 4,
        }).start();
    }, [getPressScale]);

    const handleDelete = useCallback((pill) => {
        Alert.alert(
            '确认删除',
            `删除「${pill.label}」将清空其中所有内容，且不可恢复。`,
            [
                { text: '取消', style: 'cancel' },
                { text: '删除', style: 'destructive', onPress: () => onDelete?.(pill.id) },
            ],
        );
    }, [onDelete]);

    // ─── LayoutAnimation 过渡（位置平移，非翻转/淡入淡出） ───
    const prevEditingRef = useRef(isEditing);
    useEffect(() => {
        if (prevEditingRef.current !== isEditing) {
            LayoutAnimation.configureNext({
                duration: 350,
                update: {
                    type: LayoutAnimation.Types.easeInEaseOut,
                },
                create: {
                    type: LayoutAnimation.Types.easeInEaseOut,
                    property: LayoutAnimation.Properties.opacity,
                },
                delete: {
                    type: LayoutAnimation.Types.easeInEaseOut,
                    property: LayoutAnimation.Properties.opacity,
                },
            });
            prevEditingRef.current = isEditing;
        }
    }, [isEditing]);

    // ─── Render pills (shared between both modes) ───
    const renderPills = () => orderedPills.map((pill) => {
        const isActive = activeId && String(activeId) === String(pill.id);
        const isDragging = pill.id === draggingId;
        const canEdit = isEditing && !pill.locked && !moveMode;
        const canDelete = canEdit && !pill.noDelete;

        return (
            <AnimatedPill
                key={pill.id}
                pill={pill}
                isActive={isActive}
                isDragging={isDragging}
                isPlaceholder={isDragging}
                canEdit={canEdit}
                canDelete={canDelete}
                isDark={isDark}
                dragPan={dragPan}
                dragScale={dragScale}
                getPressScale={getPressScale}
                handlePillLayout={handlePillLayout}
                handlePillPress={handlePillPress}
                handleLongPress={handleLongPress}
                handlePressIn={handlePressIn}
                handlePressOut={handlePressOut}
                handleDelete={handleDelete}
                onRename={onRename}
            />
        );
    });

    // ─── Render ───
    // 统一用 ScrollView，切换 horizontal/scrollEnabled + contentContainerStyle
    // 这样 pill 组件不会被卸载重建，LayoutAnimation 可以正确做位置平移动画
    return (
        <View
            style={[styles.container, style, { overflow: 'visible' }]}
            {...(isEditing && !moveMode ? panResponder.panHandlers : {})}
        >
            <ScrollView
                ref={scrollRef}
                horizontal={!isEditing}
                scrollEnabled={!isEditing}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={isEditing ? styles.rowWrap : styles.row}
                style={{ overflow: 'visible' }}
            >
                {renderPills()}
                {isEditing && onAdd && (
                    <Bounceable
                        onPress={onAdd}
                        style={[
                            styles.pill,
                            {
                                paddingHorizontal: 16,
                                borderStyle: 'dashed',
                                borderColor: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(150,150,150,0.3)',
                                backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)'
                            }
                        ]}
                    >
                        <Ionicons name="add" size={18} color={isDark ? '#AAAAAA' : '#666666'} />
                    </Bounceable>
                )}
                {/* 悬浮替身 (Overlay Pattern) */}
                {isEditing && draggingId && orderedPills.find(p => p.id === draggingId) && (
                    <AnimatedPill
                        key={`overlay-${draggingId}`}
                        pill={orderedPills.find(p => p.id === draggingId)}
                        isActive={false}
                        isDragging={true}
                        canEdit={false}
                        canDelete={false}
                        isDisabled={false}
                        isDark={isDark}
                        dragPan={dragPan}
                        dragScale={dragScale}
                        isOverlay={true}
                        dragStartLayoutRef={dragStartLayoutRef}
                        getPressScale={getPressScale}
                        handlePillLayout={handlePillLayout}
                        handlePillPress={() => {}}
                        handleLongPress={() => {}}
                        handlePressIn={() => {}}
                        handlePressOut={() => {}}
                        handleDelete={() => {}}
                    />
                )}
            </ScrollView>
        </View>
    );
});

DraggablePillRow.displayName = 'DraggablePillRow';

const styles = StyleSheet.create({
    container: {
        paddingBottom: 8,
        paddingTop: 4,
        overflow: 'visible',
    },
    row: {
        flexDirection: 'row',
        gap: PILL_GAP,
        paddingHorizontal: 20, // 将原本 container 的 padding 移到内部滚动容器，让阴影在两端也有多余滚动空间
    },
    rowWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: PILL_GAP,
        paddingHorizontal: 20,
    },
    pillOuter: {
        // 阴影载体：overflow 默认 visible，shadow 不被裁切
        borderRadius: PILL_H / 2, // 与胶囊高度严格匹配，确保左右弧线完全对称
        borderCurve: 'continuous',
    },
    pill: {
        height: PILL_H,
        paddingHorizontal: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: PILL_H / 2,
        overflow: 'hidden',
        // 毛玻璃容器：bg 由 BlurView + 颜色叠加层控制
        backgroundColor: 'transparent', 
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150, 150, 150, 0.12)',
    },
    pillActive: {
        backgroundColor: '#6B6B8D',
        borderColor: 'rgba(107, 107, 141, 0.3)',
        // 聚光灯效果 — 柔和同色光晕
        shadowColor: '#6B6B8D',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 6,
    },
    // pillPressed 已被弹簧缩放动画替代，不再需要
    pillDragging: {
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },
    pillEditing: {
        // 编辑模式下的小微调（未来可加动画）
    },
    pillText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#7B8A92',
    },
    pillTextActive: {
        color: '#FFFFFF',
        fontWeight: '700',
    },
    deleteBadge: {
        borderRadius: 10,
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(150,150,150,0.12)',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.06,
        shadowRadius: 2,
    },
    addPill: {
        height: PILL_H,
        paddingHorizontal: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: PILL_H / 2,
    },
});

export default DraggablePillRow;
