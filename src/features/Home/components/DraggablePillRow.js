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

const DraggablePillRow = React.memo(({
    pills = [],
    activeId,
    onPress,
    onReorder,
    isEditing = false,
    onDelete,
    onAdd,
    onRename,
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

    // ─── ★ 聚光灯光晕动画（淡入淡出） ───
    const glowAnims = useRef({});
    const getGlowAnim = useCallback((id) => {
        if (!glowAnims.current[id]) {
            glowAnims.current[id] = new Animated.Value(id === activeId ? 1 : 0);
        }
        return glowAnims.current[id];
    }, [activeId]);

    // ★ activeId 变化时驱动聚光灯淡入/淡出
    const prevActiveIdRef = useRef(activeId);
    useEffect(() => {
        const prevId = prevActiveIdRef.current;
        prevActiveIdRef.current = activeId;
        if (prevId === activeId) return;

        // 旧 tab 光晕淡出（稍快）
        if (prevId && glowAnims.current[prevId]) {
            Animated.timing(glowAnims.current[prevId], {
                toValue: 0,
                duration: 150,
                useNativeDriver: false,
            }).start();
        }
        // 新 tab 光晕淡入
        const newAnim = getGlowAnim(activeId);
        Animated.timing(newAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: false,
        }).start();
    }, [activeId, getGlowAnim]);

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

        // ★ 聚光灯动画插值
        const glowAnim = getGlowAnim(pill.id);
        const animatedShadowOpacity = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.06, 0.35], // 规范基准线 0.06 → 选中态柔和发光
        });
        const animatedShadowRadius = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [3, 10], // 规范基准线 3 → 选中态自然扩散
        });
        const pillColor = pill.color_type ? getSoulAttribute(pill.color_type).color : '#6C5CE7';
        const animatedBgColor = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.15)', pillColor],
            //                     ↑ Glass Wash: 复杂暗背景上强行“洗底”，托住文字可读性
        });
        const animatedTextColor = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [isDark ? '#1C1C1E' : '#7B8A92', '#FFFFFF'],
            //                     ↑ 暗壁纸+白色洗底 → 文字用深色保证对比度
        });
        const animatedShadowColor = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: ['#000000', pillColor],
        });
        const animatedBorderColor = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [isDark ? 'rgba(255,255,255,0.35)' : 'rgba(150,150,150,0.12)', pillColor + '80'],
            //                     ↑ 暗背景下 Rim Light 大幅加强，把胶囊从背景中“切”出来
        });
        const animatedBorderBottomColor = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.04)', pillColor + '33'],
        });

        // ★ 毛玻璃模糊度：非选中态有磨砂，选中态完全不透
        const animatedBlurIntensity = glowAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [25, 0],
        });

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
              {/* 仅留真正的 3层 Shadow 模型，通过极高的 active radius 与 opacity 产生 Optical Glow */}

              {/* 第3层阴影：氛围光（最远·大模糊·极淡） */}
              <Animated.View style={{
                  borderRadius: PILL_H / 2,
                  borderCurve: 'continuous',
                  shadowColor: animatedShadowColor,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: Animated.multiply(animatedShadowOpacity, 0.3),
                  shadowRadius: Animated.multiply(animatedShadowRadius, 2.5),
                  elevation: 1,
              }}>
              {/* 第2层阴影：弥散光（中层·中等模糊） */}
              <Animated.View style={{
                  borderRadius: PILL_H / 2,
                  borderCurve: 'continuous',
                  shadowColor: animatedShadowColor,
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: Animated.multiply(animatedShadowOpacity, 0.4),
                  shadowRadius: Animated.multiply(animatedShadowRadius, 1.2),
              }}>
              {/* 第1层阴影：本影（最近·锐利）+ 内容容器 */}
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
                      isDragging && {
                          shadowOpacity: 0.25,
                          shadowRadius: 16,
                          shadowOffset: { width: 0, height: 4 },
                          elevation: 10,
                      },
                  ]}
              >
                {/* 内容层 (overflow: hidden → 裁切 BlurView) */}
                <Animated.View
                    style={[
                        styles.pill,
                        isEditing && pill.id !== '__all__' && styles.pillEditing,
                        {
                            borderRadius: PILL_H / 2,
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: animatedBorderColor,
                            borderBottomColor: animatedBorderBottomColor,
                            borderCurve: 'continuous',
                        }
                    ]}
                >
                    {/* 毛玻璃底层 */}
                    <BlurView
                        intensity={isActive ? 0 : (isDark ? 40 : 25)}
                        tint={isDark ? 'light' : 'default'}
                        style={StyleSheet.absoluteFill}
                    />
                    {/* 颜色叠加层（动画渐变：透明玻璃 → 灵魂色实心） */}
                    <Animated.View
                        style={[
                            StyleSheet.absoluteFill,
                            { backgroundColor: animatedBgColor },
                        ]}
                    />
                    {/* ★ Inner Bevel 微倒角：顶部内发光 + 底部暗边 → 纯正的光照厚度暗示，避免渐变灰带 */}
                    <Animated.View
                        style={[
                            StyleSheet.absoluteFill,
                            {
                                borderRadius: PILL_H / 2,
                                borderWidth: StyleSheet.hairlineWidth,
                                borderTopWidth: StyleSheet.hairlineWidth * 2, // 顶部高光稍粗
                                borderTopColor: glowAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [
                                        isDark ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.7)',
                                        'rgba(255,255,255,0.25)' // 激活态高光减弱，让给底层颜色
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
                        onLongPress={() => isEditing && handleLongPress(pill.id)}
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

                {/* 编辑模式操作按钮（改名 + 删除） */}
                {canDelete && (
                    <Bounceable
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
                    </Bounceable>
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
                    <Bounceable
                        onPress={onAdd}
                       
                        style={styles.addPill}
                    >
                        <Ionicons name="add" size={18} color="#007AFF" />
                    </Bounceable>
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
        borderRadius: 12,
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
