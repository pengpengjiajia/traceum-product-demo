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
    Animated,
    Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getSoulAttribute } from '@shared/theme/constants';
import Bounceable from '@shared/components/ui/Bounceable';
import styles from './ThoughtCard.styles';

import PushPin from '@shared/components/ui/PushPin';

function ThoughtCard({
    item,
    COLORS,
    isSelectionMode,
    selectedThoughtIds,
    setSelectedThoughtIds,
    setIsSelectionMode,
    setIsEditing,
    startEditing,
    navigation,
    pileSourcePosition,  // legacy — 保留 prop 避免调用方报错
    enterAnimIndex,      // number | undefined — 入场交错索引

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

    // --- 1. PILE / BOARD 渲染 ---
    if (item.type === 'pile' || item.type === 'board') {
        const isBoard = item.type === 'board';
        const count = item.child_count || 0;
        // 最多显示 2 张背景纸（3+ 张视觉过重）
        const layerCount = isBoard ? 0 : Math.min(count, 2);
        const PEEK = 5; // px, 每层背景卡从主卡底部探出的高度

        return (
            <Animated.View ref={cardRef} style={animStyle}>
              {/* 堆叠容器：给底部探出区域预留空间 */}
              <View style={[styles.pileStackWrapper, {
                  marginBottom: 12 + layerCount * PEEK,
              }]}>
                {/* 背景纸卡 — 先渲染在主卡后面（JSX 顺序决定 z-order）
                    关键：left:4/right:4/top:4 精确对齐 pileCardOuter 的 margin，
                    strip 与主卡等宽，完全藏在主卡后面，只有 bottom:-PEEK 部分露出 */}
                {layerCount >= 2 && (
                    <View style={[styles.pileStackLayer, {
                        left: 4, right: 4, top: 4,
                        bottom: -(PEEK * 2),
                    }]} />
                )}
                {layerCount >= 1 && (
                    <View style={[styles.pileStackLayer, {
                        left: 4, right: 4, top: 4,
                        bottom: -PEEK,
                    }]} />
                )}
                {/* 主卡 — 后渲染 = 自动浮在背景纸之上 */}
                <Bounceable
                    ref={pileCardRef}
                    key={item.id}
                    style={styles.pileCardOuter}
                    contentStyle={[styles.pileCardContent, { backgroundColor: COLORS.card }]}
                    onPress={() => {
                        if (isSelectionMode) {
                            const newSet = new Set(selectedThoughtIds);
                            if (newSet.has(item.id)) newSet.delete(item.id);
                            else newSet.add(item.id);
                            setSelectedThoughtIds(newSet);
                            return;
                        }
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
                        navigation.push('ThoughtPile', { pile: item });
                    }}
                    onLongPress={() => {
                        if (isSelectionMode) return;
                        setIsSelectionMode(true);
                        setSelectedThoughtIds(new Set([item.id]));
                    }}
                >
                    {isSelectionMode && (
                        <View style={styles.selectionOverlay}>
                            <Ionicons
                                name={selectedThoughtIds.has(item.id) ? 'checkbox' : 'square-outline'}
                                size={24}
                                color={selectedThoughtIds.has(item.id) ? COLORS.accent : '#CCC'}
                            />
                        </View>
                    )}
                    <View style={styles.cardPad16}>
                        <View style={styles.pileTitleWrap}>
                            <Text style={{
                                fontSize: 15, color: COLORS.primaryText, lineHeight: 20,
                                flex: 1,
                            }}>
                                {item.title}
                            </Text>
                            {item.is_pinned === 1 && (
                                <Ionicons name="pin" size={15} color="#3C3C43" style={styles.pinInline} />
                            )}
                        </View>
                        <View style={[styles.pileFooter, { justifyContent: 'flex-end' }]}>
                            {count > 0 && (
                                <Text style={{ fontSize: 10, color: '#8E8E93', letterSpacing: 0.2 }}>
                                    {count} 项
                                </Text>
                            )}
                        </View>
                    </View>
                </Bounceable>
              </View>
            </Animated.View>
        );
    }

    // --- 2. 普通想法/日记渲染 ---
    const bgColor = '#FFFFFF';
    const textPrimaryColor = '#1C1C1E';
    const textSecondaryColor = '#1C1C1E';
    const metaTextColor = COLORS.secondaryText;

    return (
        <Animated.View ref={cardRef} style={animStyle}>
          <Bounceable
                key={item.id}
                scaleTo={0.96}
                haptic={true}
                contentStyle={[styles.thoughtCard, { backgroundColor: bgColor }]}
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



                {item.images && Array.isArray(item.images) && item.images.length > 0 && (
                    <Image
                        source={{ uri: item.images[0] }}
                        style={styles.thoughtImage}
                        resizeMode="cover"
                    />
                )}



                <View style={styles.cardPad16}>
                    {item.color && (() => {
                        const attr = getSoulAttribute(item.color);
                        return (
                            <View style={styles.tagChip}>
                                <Text style={styles.tagChipText}>{attr.label}</Text>
                            </View>
                        );
                    })()}

                    <View style={styles.titleRow}>
                        <Text style={[styles.thoughtTitle, {
                            color: textPrimaryColor,
                            flex: 1,
                        }]}>
                            {item.title || '无题'}
                        </Text>
                        {item.is_pinned === 1 && (
                            <Ionicons name="pin" size={15} color="#3C3C43" style={styles.pinInline} />
                        )}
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
