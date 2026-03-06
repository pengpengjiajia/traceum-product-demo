/**
 * ThoughtCard — 想法/日记/堆卡片渲染组件
 * 
 * 支持入场动画（仅 pile 类型，book 不使用）：
 * 卡片从堆位置纯平移到最终网格位。
 * 先 opacity 0 → 测量位置 → 设到堆中心 → opacity 1 → spring 到原位。
 */

import React, { useRef } from 'react';
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getSoulAttribute } from '@shared/theme/constants';

// --- 图钉组件 ---
const PushPin = ({ color = '#E53935' }) => (
    <View
        style={{
            width: 24, height: 24,
            alignItems: 'center', justifyContent: 'center',
            transform: [{ rotate: '25deg' }],
            marginTop: -4, marginRight: -4,
        }}
    >
        <View style={{
            position: 'absolute', bottom: 3, left: 11,
            width: 2, height: 10,
            backgroundColor: '#90A4AE',
            borderBottomLeftRadius: 1, borderBottomRightRadius: 1,
        }} />
        <View style={{
            position: 'absolute', bottom: 2, left: 10.5,
            width: 3, height: 1.5, borderRadius: 1.5,
            backgroundColor: 'rgba(0,0,0,0.3)',
        }} />
        <View style={{
            position: 'absolute', top: 3, left: 7,
            width: 10, height: 10, borderRadius: 5,
            backgroundColor: color,
            borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)',
            alignItems: 'center', justifyContent: 'center',
            shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.2, shadowRadius: 1, elevation: 2,
        }} />
    </View>
);

export default function ThoughtCard({
    item,
    COLORS,
    isSelectionMode,
    selectedThoughtIds,
    setSelectedThoughtIds,
    setIsSelectionMode,
    startEditing,
    navigation,
    pileSourcePosition,  // { x, y, width, height } — 只有 pile 子卡片才有
    enterAnimIndex,      // number | undefined
    onBookOpen,          // (book, layout) => void — 册点击回调
}) {
    // 只有 pile（非 book）的子卡片才做展开动画
    const shouldAnimate = !!pileSourcePosition && enterAnimIndex != null;

    const translateX = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(0)).current;
    // 关键：先隐藏，测量后再显示，避免跳帧
    const opacity = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
    const cardRef = useRef(null);
    const measured = useRef(false);

    const handleLayout = () => {
        if (!shouldAnimate || measured.current || !cardRef.current) return;
        measured.current = true;

        cardRef.current.measureInWindow((cx, cy, cw, ch) => {
            if (cx == null || cy == null) return;

            const pileCX = pileSourcePosition.x + pileSourcePosition.width / 2;
            const pileCY = pileSourcePosition.y + pileSourcePosition.height / 2;
            const cardCX = cx + cw / 2;
            const cardCY = cy + ch / 2;
            const dx = pileCX - cardCX;
            const dy = pileCY - cardCY;

            // 1) 先设到堆位置（还不可见）
            translateX.setValue(dx);
            translateY.setValue(dy);
            // 2) 立即显示（此时已在堆位置，不会跳帧）
            opacity.setValue(1);

            // 3) stagger 后 spring 到原位
            const delay = (enterAnimIndex || 0) * 40;
            setTimeout(() => {
                Animated.parallel([
                    Animated.spring(translateX, {
                        toValue: 0, tension: 50, friction: 10,
                        useNativeDriver: true,
                    }),
                    Animated.spring(translateY, {
                        toValue: 0, tension: 50, friction: 10,
                        useNativeDriver: true,
                    }),
                ]).start();
            }, delay);
        });
    };

    const animStyle = shouldAnimate ? {
        opacity,
        transform: [{ translateX }, { translateY }],
    } : {};

    // --- 堆点击时测量自身坐标 ---
    const pileCardRef = useRef(null);

    // --- 1. PILE / BOOK 渲染 ---
    if (item.type === 'pile' || item.type === 'book') {
        const isBook = item.type === 'book';
        const count = item.child_count || 0;
        const layerCount = Math.min(Math.max(count, 0), 3);
        const seed = (item.id || '')
            .split('')
            .reduce((acc, char) => acc + char.charCodeAt(0), 0);

        return (
            <Animated.View ref={cardRef} onLayout={handleLayout} style={animStyle}>
                <TouchableOpacity
                    ref={pileCardRef}
                    key={item.id}
                    activeOpacity={0.9}
                    style={{ marginBottom: 16, marginTop: 8, marginLeft: 6, marginRight: 6 }}
                    onPress={() => {
                        if (isSelectionMode) {
                            const newSet = new Set(selectedThoughtIds);
                            if (newSet.has(item.id)) newSet.delete(item.id);
                            else newSet.add(item.id);
                            setSelectedThoughtIds(newSet);
                            return;
                        }
                        // book: 测量位置 → 触发翻书动画
                        if (isBook) {
                            if (onBookOpen && pileCardRef.current) {
                                pileCardRef.current.measureInWindow((bx, by, bw, bh) => {
                                    onBookOpen(item, { x: bx, y: by, width: bw, height: bh });
                                });
                            } else {
                                navigation.push('ThoughtPile', { pile: item });
                            }
                            return;
                        }
                        // pile: 测量自身位置 → 传给堆内页
                        if (pileCardRef.current) {
                            pileCardRef.current.measureInWindow((x, y, width, height) => {
                                navigation.push('ThoughtPile', {
                                    pile: item,
                                    pilePosition: { x, y, width, height },
                                });
                            });
                        } else {
                            navigation.push('ThoughtPile', { pile: item });
                        }
                    }}
                    onLongPress={() => {
                        if (isSelectionMode) return;
                        setIsSelectionMode(true);
                        setSelectedThoughtIds(new Set([item.id]));
                    }}
                >
                    {/* 动态背景堆叠层 — 仅堆(pile)才有，册(book)不要 */}
                    {!isBook && layerCount > 0 &&
                        Array.from({ length: layerCount }).map((_, index) => {
                            const i = index + 1;
                            const rotate = ((seed + i * 13) % 11) - 5 + 'deg';
                            const tx = ((seed + i * 7) % 5) - 2;
                            const ty = ((seed + i * 11) % 5) - 2;
                            return (
                                <View
                                    key={`stack-${index}`}
                                    style={{
                                        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                                        backgroundColor: '#FFF', borderRadius: 16,
                                        borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)',
                                        transform: [{ rotate }, { translateX: tx }, { translateY: ty }],
                                        shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
                                    }}
                                />
                            );
                        })}

                    {item.is_pinned === 1 && (
                        <View style={{ position: 'absolute', top: -4, right: -4, zIndex: 10 }}>
                            <PushPin />
                        </View>
                    )}
                    {isSelectionMode && (
                        <View style={{ position: 'absolute', top: 8, right: 8, zIndex: 10 }}>
                            <Ionicons
                                name={selectedThoughtIds.has(item.id) ? 'checkbox' : 'square-outline'}
                                size={24}
                                color={selectedThoughtIds.has(item.id) ? COLORS.accent : '#CCC'}
                            />
                        </View>
                    )}

                    <View
                        style={{
                            backgroundColor: COLORS.card, borderRadius: 24,
                            borderWidth: 1, borderColor: 'rgba(0,0,0,0.03)',
                            shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
                            shadowOpacity: 0.05, shadowRadius: 16, elevation: 4,
                            overflow: 'hidden',
                        }}
                    >
                        {(() => {
                            const imgs = item.images
                                ? (typeof item.images === 'string' ? (() => { try { return JSON.parse(item.images); } catch { return []; } })() : item.images)
                                : [];
                            return imgs.length > 0 ? (
                                <Image
                                    source={{ uri: imgs[0] }}
                                    style={{ width: '100%', height: 100, backgroundColor: '#F0F0F0' }}
                                    resizeMode="cover"
                                />
                            ) : null;
                        })()}
                        <View style={{ padding: 16 }}>
                            <View style={{ flexDirection: 'column', alignItems: 'flex-start', marginBottom: 12 }}>
                                <Text
                                    style={{
                                        fontSize: 18, fontFamily: 'NotoSerifSC_700Bold',
                                        color: COLORS.primaryText, lineHeight: 26,
                                        paddingRight: item.is_pinned === 1 ? 16 : 0,
                                    }}
                                >
                                    {item.title}
                                </Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                                <View style={{
                                    width: 28, height: 28, borderRadius: 8,
                                    backgroundColor: (isBook ? '#D97706' : COLORS.accent) + '15',
                                    alignItems: 'center', justifyContent: 'center',
                                }}>
                                    <Ionicons name={isBook ? 'book-outline' : 'layers'} size={14} color={isBook ? '#D97706' : COLORS.accent} />
                                </View>
                                {count > 0 && (
                                    <View style={{ paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#F0F0F0', borderRadius: 8 }}>
                                        <Text style={{ fontSize: 11, color: COLORS.secondaryText }}>
                                            {count} 项
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    </View>
                </TouchableOpacity>
            </Animated.View>
        );
    }

    // --- 2. 普通想法/日记渲染 ---
    const bgColor = '#FFFFFF';
    const textPrimaryColor = '#1A1A1A';
    const textSecondaryColor = '#4A4A4A';
    const metaTextColor = COLORS.secondaryText;

    return (
        <Animated.View ref={cardRef} onLayout={handleLayout} style={animStyle}>
            <TouchableOpacity
                key={item.id}
                style={{
                    backgroundColor: bgColor, borderRadius: 24, marginBottom: 16,
                    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: 0.04, shadowRadius: 16, elevation: 3,
                    borderWidth: 1, borderColor: 'rgba(0,0,0,0.02)',
                }}
                onPress={() => {
                    if (isSelectionMode) {
                        const newSet = new Set(selectedThoughtIds);
                        if (newSet.has(item.id)) newSet.delete(item.id);
                        else newSet.add(item.id);
                        setSelectedThoughtIds(newSet);
                        return;
                    }
                    startEditing(item);
                }}
                onLongPress={() => {
                    if (isSelectionMode) return;
                    setIsSelectionMode(true);
                    setSelectedThoughtIds(new Set([item.id]));
                }}
            >
                {isSelectionMode && (
                    <View style={{ position: 'absolute', top: 8, right: 8, zIndex: 10 }}>
                        <Ionicons
                            name={selectedThoughtIds.has(item.id) ? 'checkbox' : 'square-outline'}
                            size={24}
                            color={selectedThoughtIds.has(item.id) ? COLORS.accent : '#CCC'}
                        />
                    </View>
                )}

                {item.is_pinned === 1 && (
                    <View style={{ position: 'absolute', top: 16, right: 16, zIndex: 10 }}>
                        <PushPin />
                    </View>
                )}

                {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                    <Image
                        source={{ uri: item.images[0] }}
                        style={{
                            width: '100%', height: 140,
                            borderTopLeftRadius: 24, borderTopRightRadius: 24,
                            backgroundColor: '#F0F0F0',
                        }}
                        resizeMode="cover"
                    />
                )}

                {item.color && !(item.images && Array.isArray(item.images) && item.images.length > 0) && (
                    <View style={{
                        height: 4, borderTopLeftRadius: 24, borderTopRightRadius: 24,
                        backgroundColor: getSoulAttribute(item.color).color,
                    }} />
                )}

                <View style={{ padding: 16 }}>
                    {item.color && (() => {
                        const attr = getSoulAttribute(item.color);
                        return (
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                                <View style={{
                                    width: 8, height: 8, borderRadius: 4,
                                    backgroundColor: attr.color, marginRight: 6,
                                }} />
                                <Text style={{ fontSize: 11, color: attr.color }}>
                                    {attr.label}
                                </Text>
                            </View>
                        );
                    })()}

                    <View style={{
                        flexDirection: 'row', alignItems: 'flex-start',
                        justifyContent: 'space-between', marginBottom: 12,
                    }}>
                        <Text style={{
                            flex: 1, fontSize: 18, fontFamily: 'NotoSerifSC_700Bold',
                            color: textPrimaryColor, lineHeight: 26, letterSpacing: 0.2,
                            paddingRight: item.is_pinned === 1 ? 16 : 0,
                        }}>
                            {item.title || '无题'}
                        </Text>
                    </View>

                    {item.content ? (
                        <Text
                            style={{ fontSize: 14, color: textSecondaryColor, lineHeight: 22, marginBottom: 14 }}
                            numberOfLines={6}
                        >
                            {item.content}
                        </Text>
                    ) : null}

                    <View style={{ flexDirection: 'row', alignItems: 'center', opacity: 0.7 }}>
                        <Ionicons name="time-outline" size={12} color={metaTextColor} />
                        <Text style={{ fontSize: 11, color: metaTextColor, marginLeft: 6, letterSpacing: 0.5 }}>
                            {item.date || new Date(item.created_at).toISOString().split('T')[0]}
                        </Text>
                    </View>

                    {(item.log_count > 0 || item.backlink_count > 0) && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap', gap: 6 }}>
                            {item.backlink_count > 0 && (
                                <View style={{
                                    flexDirection: 'row', alignItems: 'center',
                                    backgroundColor: '#EDF7ED', borderRadius: 6,
                                    paddingHorizontal: 7, paddingVertical: 3,
                                }}>
                                    <Text style={{ fontSize: 10 }}>🔗</Text>
                                    <Text style={{ fontSize: 10, color: '#2E7D32', marginLeft: 3 }}>
                                        被引用 {item.backlink_count} 次
                                    </Text>
                                </View>
                            )}
                            {item.log_count > 0 && (
                                <View style={{
                                    flexDirection: 'row', alignItems: 'center',
                                    backgroundColor: '#F0EDFF', borderRadius: 6,
                                    paddingHorizontal: 7, paddingVertical: 3,
                                }}>
                                    <Text style={{ fontSize: 10 }}>📝</Text>
                                    <Text style={{ fontSize: 10, color: '#6366F1', marginLeft: 3 }}>
                                        迭代 {item.log_count} 次
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
}
