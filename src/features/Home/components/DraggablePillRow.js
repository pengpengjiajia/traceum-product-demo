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
    TouchableOpacity,
    Alert,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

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
    isEditing = false,
    onDelete,
    onAdd,
    onRename,
    style,
}) => {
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
            // capture 阶段拦截：longPress 后 Pressable 仍持有响应器，
            // 只有 capture 才能在 Pressable 处理 move 之前抢到手势
            onMoveShouldSetPanResponderCapture: (_, gs) => {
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
        const isActive = pill.id === activeId;
        const isDragging = pill.id === draggingId;
        const canDelete = isEditing && pill.id !== '__all__';
        const pillPressScale = getPressScale(pill.id);

        return (
            <Animated.View
                key={pill.id}
                onLayout={(e) => handlePillLayout(pill.id, e)}
                style={[
                    {
                        transform: [
                            ...(isDragging ? dragPan.getTranslateTransform() : []),
                            { scale: isDragging
                                ? Animated.multiply(dragScale, pillPressScale)
                                : pillPressScale },
                        ],
                    },
                    isDragging && { zIndex: 100 },
                ]}
            >
                <Pressable
                    onPress={() => handlePillPress(pill)}
                    onLongPress={() => isEditing && handleLongPress(pill.id)}
                    onPressIn={() => handlePressIn(pill.id)}
                    onPressOut={() => handlePressOut(pill.id)}
                    delayLongPress={400}
                    style={[
                        styles.pill,
                        isActive && styles.pillActive,
                        isDragging && styles.pillDragging,
                        isEditing && pill.id !== '__all__' && styles.pillEditing,
                    ]}
                >
                    <Text style={[
                        styles.pillText,
                        isActive && styles.pillTextActive,
                    ]}>
                        {pill.label}
                    </Text>

                </Pressable>

                {/* 编辑模式操作按钮（改名 + 删除） */}
                {canDelete && (
                    <TouchableOpacity
                        onPress={() => {
                            Alert.alert(
                                pill.label,
                                null,
                                [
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
                                    {
                                        text: '删除',
                                        style: 'destructive',
                                        onPress: () => handleDelete(pill),
                                    },
                                    { text: '取消', style: 'cancel' },
                                ],
                            );
                        }}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={styles.deleteBadge}
                    >
                        <Ionicons name="pencil" size={10} color="#FFF" />
                    </TouchableOpacity>
                )}
            </Animated.View>
        );
    });

    // ─── Render ───
    // 统一用 ScrollView，切换 horizontal/scrollEnabled + contentContainerStyle
    // 这样 pill 组件不会被卸载重建，LayoutAnimation 可以正确做位置平移动画
    return (
        <View
            style={[styles.container, style, { overflow: 'visible' }]}
            {...(isEditing ? panResponder.panHandlers : {})}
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
                    <TouchableOpacity
                        onPress={onAdd}
                        activeOpacity={0.6}
                        style={styles.addPill}
                    >
                        <Ionicons name="add" size={18} color="#007AFF" />
                    </TouchableOpacity>
                )}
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
    rowWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: PILL_GAP,
    },
    pill: {
        height: PILL_H,
        paddingHorizontal: 20,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 24,
        // 极简玻璃态，替代原本死板的纯白
        backgroundColor: 'rgba(255, 255, 255, 0.5)', 
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.7)',
        shadowColor: '#002B5B', // 冷调阴影
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 1,
    },
    pillActive: {
        backgroundColor: '#6C5CE7',
        borderColor: 'rgba(108, 92, 231, 0.3)',
        // 聚光灯效果 — 紫色光晕扩散
        shadowColor: '#6C5CE7',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.45,
        shadowRadius: 16,
        elevation: 8,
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
        position: 'absolute',
        top: -6,
        right: -6,
        zIndex: 10,
        backgroundColor: '#4F46E5',
        borderRadius: 10,
        width: 20,
        height: 20,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 3,
        elevation: 2,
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
