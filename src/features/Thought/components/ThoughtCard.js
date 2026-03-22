/**
 * ThoughtCard — 想法/日记/堆卡片渲染组件
 *
 * 入场动画：stagger fade-up（堆内页面卡片依次淡入上移）
 */

import React, { useRef, useEffect } from 'react';
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    Animated,
    Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getSoulAttribute } from '@shared/theme/constants';
import Bounceable from '@shared/components/ui/Bounceable';
import styles from './ThoughtCard.styles';

// --- 图钉组件 ---
const PushPin = React.memo(({ color = '#E53935' }) => (
    <View style={styles.pinWrap}>
        <View style={styles.pinNeedle} />
        <View style={styles.pinShadow} />
        <View style={[styles.pinHead, { backgroundColor: color }]} />
    </View>
));

function ThoughtCard({
    item,
    COLORS,
    isSelectionMode,
    selectedThoughtIds,
    setSelectedThoughtIds,
    setIsSelectionMode,
    startEditing,
    navigation,
    pileSourcePosition,  // legacy — 保留 prop 避免调用方报错
    enterAnimIndex,      // number | undefined — 入场交错索引
    onBookOpen,          // (book, layout) => void — 册点击回调

}) {
    // 堆内子卡片 stagger fade-up 入场
    const shouldAnimate = enterAnimIndex != null;
    const enterAnim = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
    const cardRef = useRef(null);

    useEffect(() => {
        if (!shouldAnimate) return;
        const delay = (enterAnimIndex || 0) * 50;
        const timer = setTimeout(() => {
            Animated.timing(enterAnim, {
                toValue: 1,
                duration: 280,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }).start();
        }, delay);
        return () => clearTimeout(timer);
    }, []);

    const animStyle = shouldAnimate ? {
        opacity: enterAnim,
        transform: [{
            translateY: enterAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
            }),
        }],
    } : {};

    // --- 堆点击时测量自身坐标 ---
    const pileCardRef = useRef(null);

    // --- 1. PILE / BOOK / BOARD 渲染 ---
    if (item.type === 'pile' || item.type === 'book' || item.type === 'board') {
        const isBook = item.type === 'book';
        const isBoard = item.type === 'board';
        const count = item.child_count || 0;
        const layerCount = Math.min(Math.max(count, 0), 3);
        const seed = (item.id || '')
            .split('')
            .reduce((acc, char) => acc + char.charCodeAt(0), 0);

        return (
            <Animated.View ref={cardRef} style={animStyle}>
                <TouchableOpacity
                    ref={pileCardRef}
                    key={item.id}
                    activeOpacity={0.9}
                    style={styles.pileCardOuter}
                    onPress={() => {
                        if (isSelectionMode) {
                            const newSet = new Set(selectedThoughtIds);
                            if (newSet.has(item.id)) newSet.delete(item.id);
                            else newSet.add(item.id);
                            setSelectedThoughtIds(newSet);
                            return;
                        }
                        // board: 直接导航到白板
                        if (isBoard) {
                            navigation.navigate({
                                name: 'Whiteboard',
                                params: {
                                    board: item._raw || item,
                                    categoryId: item._warehouseCategoryId || null,
                                },
                                key: `wb_${item.id}`,
                            });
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
                        // pile: 标准 iOS push + 内容交错淡入
                        navigation.push('ThoughtPile', { pile: item });
                    }}
                    onLongPress={() => {
                        if (isSelectionMode) return;
                        setIsSelectionMode(true);
                        setSelectedThoughtIds(new Set([item.id]));
                    }}
                >
                    {/* 动态背景堆叠层 — 仅堆(pile)才有，册/白板不要 */}
                    {!isBook && !isBoard && layerCount > 0 &&
                        Array.from({ length: layerCount }).map((_, index) => {
                            const i = index + 1;
                            const rotate = ((seed + i * 13) % 11) - 5 + 'deg';
                            const tx = ((seed + i * 7) % 5) - 2;
                            const ty = ((seed + i * 11) % 5) - 2;
                            return (
                                <View
                                    key={`stack-${index}`}
                                    style={[styles.stackLayer, {
                                        transform: [{ rotate }, { translateX: tx }, { translateY: ty }],
                                    }]}
                                />
                            );
                        })}

                    {item.is_pinned === 1 && (
                        <View style={styles.pinOverlayPile}>
                            <PushPin />
                        </View>
                    )}
                    {isSelectionMode && (
                        <View style={styles.selectionOverlay}>
                            <Ionicons
                                name={selectedThoughtIds.has(item.id) ? 'checkbox' : 'square-outline'}
                                size={24}
                                color={selectedThoughtIds.has(item.id) ? COLORS.accent : '#CCC'}
                            />
                        </View>
                    )}

                    <View
                        style={[styles.pileCardInner, {
                            backgroundColor: COLORS.card,
                            borderColor: isBoard ? 'rgba(99,102,241,0.12)' : 'rgba(0,0,0,0.03)',
                        }]}
                    >

                        <View style={styles.cardPad16}>
                            <View style={styles.pileTitleWrap}>
                                <Text
                                    style={{
                                        fontSize: 16, fontFamily: 'NotoSerifSC_700Bold',
                                    color: COLORS.primaryText, lineHeight: 23,
                                        paddingRight: item.is_pinned === 1 ? 16 : 0,
                                    }}
                                >
                                    {item.title}
                                </Text>
                            </View>
                            <View style={styles.pileFooter}>
                                <View style={[styles.pileIconWrap, {
                                    backgroundColor: (isBoard ? '#6366F1' : isBook ? '#D97706' : COLORS.accent) + '15',
                                }]}>
                                    <Ionicons
                                        name={isBoard ? 'easel-outline' : isBook ? 'book-outline' : 'layers'}
                                        size={14}
                                        color={isBoard ? '#6366F1' : isBook ? '#D97706' : COLORS.accent}
                                    />
                                </View>
                                {count > 0 && (
                                    <View style={styles.pileCountBadge}>
                                        <Text style={[styles.colorLabelText, { color: COLORS.secondaryText }]}>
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
        <Animated.View ref={cardRef} style={animStyle}>
            <Bounceable
                key={item.id}
                scaleTo={0.96}
                haptic={false}
                style={[styles.thoughtCard, { backgroundColor: bgColor }]}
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
                    <View style={styles.pinOverlayThought}>
                        <PushPin />
                    </View>
                )}

                {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                    <Image
                        source={{ uri: item.images[0] }}
                        style={styles.thoughtImage}
                        resizeMode="cover"
                    />
                )}

                {item.color && !(item.images && Array.isArray(item.images) && item.images.length > 0) && (
                    <View style={[styles.colorStrip, {
                        backgroundColor: getSoulAttribute(item.color).color,
                    }]} />
                )}

                <View style={styles.cardPad16}>
                    {item.color && (() => {
                        const attr = getSoulAttribute(item.color);
                        return (
                            <View style={styles.colorLabelRow}>
                                <View style={[styles.colorLabelDot, { backgroundColor: attr.color }]} />
                                <Text style={[styles.colorLabelText, { color: attr.color }]}>
                                    {attr.label}
                                </Text>
                            </View>
                        );
                    })()}

                    <View style={styles.titleRow}>
                        <Text style={[styles.thoughtTitle, {
                            color: textPrimaryColor,
                            paddingRight: item.is_pinned === 1 ? 16 : 0,
                        }]}>
                            {item.title || '无题'}
                        </Text>
                    </View>

                    {item.content ? (
                        <Text
                            style={[styles.thoughtContent, { color: textSecondaryColor }]}
                            numberOfLines={3}
                        >
                            {item.content.replace(/<[^>]*>/g, '').replace(/[#*_~`>]/g, '')}
                        </Text>
                    ) : null}

                    <View style={styles.metaRow}>
                        <Ionicons name="time-outline" size={12} color={metaTextColor} />
                        <Text style={[styles.metaText, { color: metaTextColor }]}>
                            {item.date || new Date(item.created_at).toISOString().split('T')[0]}
                        </Text>
                    </View>

                    {(item.log_count > 0 || item.backlink_count > 0) && (
                        <View style={styles.badgeRow}>
                            {item.backlink_count > 0 && (
                                <View style={styles.backlinkBadge}>
                                    <Text style={styles.badgeEmoji}>🔗</Text>
                                    <Text style={styles.backlinkText}>
                                        被引用 {item.backlink_count} 次
                                    </Text>
                                </View>
                            )}
                            {item.log_count > 0 && (
                                <View style={styles.iterBadge}>
                                    <Text style={styles.badgeEmoji}>📝</Text>
                                    <Text style={styles.iterText}>
                                        迭代 {item.log_count} 次
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>
            </Bounceable>
        </Animated.View>
    );
}

export default React.memo(ThoughtCard);
