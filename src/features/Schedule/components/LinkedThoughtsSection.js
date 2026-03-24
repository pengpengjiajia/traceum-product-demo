/**
 * LinkedThoughtsSection — 涌现·关联想法 + 最近沉思（多堆支持）+ 堆选择器
 *
 * 从 DaseinView.js 提取，负责：
 * - 关联想法卡片列表
 * - 最近沉思横向 pile tab + 白板缩略图
 * - 堆选择器 Modal
 *
 * v2: 新增「物理卡片扩散器」—— 长按白板缩略图触发 CardDiffuserOverlay
 */

import React, { useState, useCallback, useRef } from 'react';
import { View, Text, ScrollView, Modal, StyleSheet, Dimensions } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { updateThought, syncMentionLinks } from '@shared/database';
import GlassCard from '@shared/components/ui/GlassCard';
import Bounceable from '@shared/components/ui/Bounceable';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import PileDiffuserOverlay from './CardDiffuserOverlay';


import styles from './DaseinView.styles';

// ── 白板迷你缩略图 ──
const { width: SCREEN_W } = Dimensions.get('window');
const THUMB_W = SCREEN_W - 72; // SCREEN_W - 40(page padding) - 32(card padding)
const THUMB_H = 160;
const MINI_CARD_W = 170;

const MiniWhiteboard = React.memo(({ children, onPress, onLongPress, onCardPress, title, ac }) => {
    const allCards = children || [];
    if (allCards.length === 0) return null;

    // 为每张卡片分配坐标 + 预估高度
    const cards = allCards.map((c, idx) => {
        const preview = (c.content || '').replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 60);
        let rawX, rawY;
        if (c.board_x != null && c.board_y != null) {
            rawX = c.board_x; rawY = c.board_y;
        } else {
            const col = idx % 3;
            const row = Math.floor(idx / 3);
            rawX = col * 200; rawY = row * 180;
        }
        // 预估卡片高度
        let h = 70;
        if (preview.length > 30) h += 18;
        if (preview.length > 60) h += 14;
        if (c.date) h += 14;
        return { ...c, _x: rawX, _y: rawY, _h: h, _preview: preview };
    });

    // bounding box
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of cards) {
        if (c._x < minX) minX = c._x;
        if (c._y < minY) minY = c._y;
        if (c._x + MINI_CARD_W > maxX) maxX = c._x + MINI_CARD_W;
        if (c._y + c._h > maxY) maxY = c._y + c._h;
    }
    const pad = 20;
    const contentW = (maxX - minX) + pad * 2;
    const contentH = (maxY - minY) + pad * 2;
    const scale = Math.min(THUMB_W / contentW, THUMB_H / contentH, 0.6);
    const offsetX = (THUMB_W - contentW * scale) / 2;
    const offsetY = (THUMB_H - contentH * scale) / 2;

    const isDark = ac.isDark;

    return (
        <Bounceable onPress={onPress} onLongPress={onLongPress} delayLongPress={400}>
            {/* 第3层：氛围光 */}
            <View style={{
                width: THUMB_W, height: THUMB_H, borderRadius: 20, borderCurve: 'continuous',
                alignSelf: 'center', backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
                shadowColor: isDark ? '#000' : '#1C1C1E',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: isDark ? 0.09 : 0.018,
                shadowRadius: 7.5,
                elevation: 1,
            }}>
            {/* 第2层：弥散光 */}
            <View style={{
                flex: 1, borderRadius: 20, borderCurve: 'continuous',
                backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
                shadowColor: isDark ? '#000' : '#1C1C1E',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: isDark ? 0.12 : 0.024,
                shadowRadius: 3.6,
                elevation: 2,
            }}>
            {/* 第1层：本影 + 内容裁切 */}
            <View style={{
                flex: 1, borderRadius: 20, borderCurve: 'continuous',
                overflow: 'hidden',
                backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(150,150,150,0.12)',
                shadowColor: isDark ? '#000' : '#1C1C1E',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: isDark ? 0.3 : 0.06,
                shadowRadius: 8,
                elevation: 3,
            }}>
                <View style={[StyleSheet.absoluteFill, {
                    borderTopWidth: StyleSheet.hairlineWidth * 2,
                    borderTopColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.8)',
                    zIndex: 99,
                }]} pointerEvents="none" />

                {/* 卡片：点击进入卡片详情 */}
                {cards.map(c => {
                    const screenX = (c._x - minX + pad) * scale + offsetX;
                    const screenY = (c._y - minY + pad) * scale + offsetY;
                    const w = MINI_CARD_W * scale;
                    const h = c._h * scale;
                    return (
                        <Bounceable
                            key={c.id}
                           
                            onPress={() => onCardPress?.(c)}
                            style={{
                                position: 'absolute', left: screenX, top: screenY,
                                width: w, height: h,
                                backgroundColor: isDark ? '#3A3A3C' : '#FFFFFF',
                                borderRadius: 8 * scale,
                                borderWidth: StyleSheet.hairlineWidth,
                                borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.02)',
                                overflow: 'hidden',
                                shadowColor: '#000',
                                shadowOffset: { width: 0, height: 2 },
                                shadowOpacity: isDark ? 0.2 : 0.05,
                                shadowRadius: 6,
                                elevation: 2,
                            }}
                        >
                            <View style={{ padding: 6 * scale }}>
                                <Text style={{
                                    fontSize: 10 * scale, fontWeight: '700',
                                    color: isDark ? '#E5E5EA' : '#1C1C1E', lineHeight: 14 * scale,
                                    letterSpacing: -0.2,
                                }} numberOfLines={2}>{c.title || '无标题想法'}</Text>
                                {c._preview ? (
                                    <Text style={{
                                        fontSize: 8.5 * scale, color: isDark ? '#8E8E93' : '#636366',
                                        lineHeight: 12 * scale, marginTop: 2 * scale,
                                    }} numberOfLines={2}>{c._preview}</Text>
                                ) : null}
                            </View>
                        </Bounceable>
                    );
                })}
                {/* 左上角标题 — 悬浮胶囊 */}
                {title ? (
                    <View style={{
                        position: 'absolute', top: 10, left: 12, zIndex: 10,
                        backgroundColor: isDark ? 'rgba(60,60,67,0.85)' : 'rgba(255,255,255,0.95)',
                        borderRadius: 999,
                        paddingHorizontal: 12, paddingVertical: 5,
                        borderWidth: StyleSheet.hairlineWidth,
                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.8)',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.06,
                        shadowRadius: 10,
                        elevation: 3,
                    }}>
                        <Text style={{
                            fontSize: 11, fontWeight: '600',
                            color: isDark ? '#E5E5EA' : '#2C2C2E', letterSpacing: 0.1,
                        }} numberOfLines={1}>{title}</Text>
                    </View>
                ) : null}
                {/* 底部计数胶囊 */}
                <View style={{
                    position: 'absolute', bottom: 10, right: 12,
                    backgroundColor: isDark ? 'rgba(60,60,67,0.85)' : 'rgba(255,255,255,0.92)',
                    borderRadius: 999,
                    paddingHorizontal: 10, paddingVertical: 4,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.06,
                    shadowRadius: 6,
                    elevation: 2,
                }}>
                    <Text style={{
                        fontSize: 10, color: isDark ? '#AEAEB2' : '#3A3A3C', fontWeight: '600',
                        letterSpacing: 0.2,
                    }}>
                        {allCards.length} 卡片
                    </Text>
                </View>
            </View>
            </View>
            </View>
        </Bounceable>
    );
});
MiniWhiteboard.displayName = 'MiniWhiteboard';

const LinkedThoughtsSection = React.memo(({
    linkedThoughts,
    pinnedPiles,
    selectedPileIdx,
    setSelectedPileIdx,
    showPilePicker,
    setShowPilePicker,
    allPiles,
    navigation,
    onLoadLinkedThoughts,
    onLoadPinnedPiles,
    onLoadAllPilesForPicker,
    onTogglePilePin,
    untimedTitles = [],
}) => {
    const ac = useAdaptiveColors('schedule');
    const selectedPile = pinnedPiles[selectedPileIdx] || null;

    // ── 扩散器状态 ──
    const [diffuserVisible, setDiffuserVisible] = useState(false);
    const [diffuserPiles, setDiffuserPiles] = useState([]);
    const [originRect, setOriginRect] = useState(null);

    // 每个白板一个测量 ref
    const containerRefs = useRef({});
    const getContainerRef = (pileId) => {
        if (!containerRefs.current[pileId]) containerRefs.current[pileId] = React.createRef();
        return containerRefs.current[pileId];
    };

    // 打开白板/堆/册（单击）
    const handleOpenPile = (pile) => {
        if (!pile) return;
        navigation?.navigate({ name: 'Whiteboard', params: { board: pile }, key: `wb_${pile.id}` });
    };

    // 点击白板内单张卡片 → 进入卡片详情
    const handleOpenCard = (card) => {
        if (!card) return;
        navigation?.navigate('BioDetail', {
            bioItem: card,
            onSave: async (savedItem) => {
                await updateThought(
                    savedItem.id, savedItem.title, savedItem.content,
                    savedItem.date, savedItem.images, undefined, savedItem.color || null,
                );
                await syncMentionLinks(savedItem.id, 'thought', savedItem.content || '');
                onLoadPinnedPiles?.();
            },
        });
    };

    // ── 长按 → measure 当前白板位置 → 开启扩散器 ──
    const handleLongPressWhiteboard = useCallback((pressedPile, allValidPiles) => {
        const ref = containerRefs.current[pressedPile.id];
        const ordered = [pressedPile, ...allValidPiles.filter(p => p.id !== pressedPile.id)];

        const open = (rect) => {
            setOriginRect(rect);
            setDiffuserPiles(ordered);
            setDiffuserVisible(true);
        };

        if (ref?.current) {
            ref.current.measure((ox, oy, width, height, pageX, pageY) => {
                open({ x: pageX, y: pageY, width, height });
            });
        } else {
            open(null);
        }
    }, []);









    return (
        <>
            {/* ========== 涌现 · 关联想法 ========== */}
            {linkedThoughts.length > 0 && (
                <>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="link" size={13} color="#3C3C43" style={styles.ltIconMr5} />
                        <Text style={styles.sectionLabel}>关联想法</Text>
                        <Bounceable
                            onPress={() => navigation?.navigate('Thoughts')}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                            <Text style={styles.seeAll}>全部 →</Text>
                        </Bounceable>
                    </View>
                    <GlassCard>
                        {linkedThoughts.map((group) => (
                            <View key={group.planId} style={styles.ltGroupPadY}>
                                <View style={styles.ltGroupHeaderRow}>
                                    <Ionicons
                                        name={group.planType === 'goal' ? 'flag' : group.planType === 'project' ? 'folder' : 'flash'}
                                        size={12}
                                        color="#8E8E93"
                                    />
                                    <Text style={styles.ltGroupLabel} numberOfLines={1}>
                                        {group.planTitle} · {group.thoughts.length}条想法
                                    </Text>
                                </View>
                                {group.thoughts.slice(0, 2).map((t, idx) => (
                                    <Bounceable
                                        key={t.id}
                                        onPress={() => navigation?.navigate('BioDetail', {
                                            bioItem: t,
                                            onSave: async (savedItem) => {
                                                await updateThought(
                                                    savedItem.id, savedItem.title, savedItem.content,
                                                    savedItem.date, savedItem.images, undefined, savedItem.color || null,
                                                );
                                                await syncMentionLinks(savedItem.id, 'thought', savedItem.content || '');
                                                onLoadLinkedThoughts();
                                            },
                                        })}
                                        scaleTo={0.97}
                                        contentStyle={[styles.thoughtRow, idx < Math.min(group.thoughts.length, 2) - 1 && styles.rowBorder]}
                                    >
                                        <View style={styles.thoughtDot}>
                                            <Ionicons name="bulb" size={12} color="#3C3C43" />
                                        </View>
                                        <View style={styles.ltBodyFlex}>
                                            <Text style={styles.thoughtTitle} numberOfLines={1}>{t.title}</Text>
                                            {t.content ? (
                                                <Text style={styles.thoughtSub} numberOfLines={1}>
                                                    {t.content.replace(/[#*\n]/g, ' ').trim().slice(0, 40)}
                                                </Text>
                                            ) : null}
                                        </View>
                                    </Bounceable>
                                ))}
                            </View>
                        ))}
                    </GlassCard>
                </>
            )}

            {/* ========== 白板缩略图横向轮播 ========== */}
            {pinnedPiles.length > 0 && (() => {
                const validPiles = pinnedPiles.filter(p => (p.recentChildren || []).length > 0);
                if (validPiles.length === 0) return null;
                const GAP = 16;
                const pageW = THUMB_W + GAP;
                return validPiles.length === 1 ? (
                    <View
                        ref={getContainerRef(validPiles[0].id)}
                        collapsable={false}
                        style={{ marginTop: 8, alignItems: 'center' }}
                    >
                        <MiniWhiteboard
                            children={validPiles[0].recentChildren}
                            onPress={() => handleOpenPile(validPiles[0])}
                            onLongPress={() => handleLongPressWhiteboard(validPiles[0], validPiles)}
                            onCardPress={handleOpenCard}
                            title={validPiles[0].title}
                            ac={ac}
                        />
                    </View>
                ) : (
                    <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        style={{ marginTop: 8, marginRight: -GAP }}
                    >
                        {validPiles.map((pile) => (
                            <View
                                key={pile.id}
                                ref={getContainerRef(pile.id)}
                                collapsable={false}
                                style={{ width: pageW, paddingRight: GAP }}
                            >
                                <MiniWhiteboard
                                    children={pile.recentChildren}
                                    onPress={() => handleOpenPile(pile)}
                                    onLongPress={() => handleLongPressWhiteboard(pile, validPiles)}
                                    onCardPress={handleOpenCard}
                                    title={pile.title}
                                    ac={ac}
                                />
                            </View>
                        ))}
                    </ScrollView>
                );
            })()}

            {/* ====== 堆选择器 Modal ====== */}
            <Modal
                visible={showPilePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowPilePicker(false)}
            >
                <Bounceable
                    style={styles.pickerOverlay}
                   
                    onPress={() => setShowPilePicker(false)}
                >
                    <View style={styles.pickerSheet}>
                        <View style={styles.pickerHandle} />
                        <Text style={styles.pickerTitle}>选择想法堆</Text>
                        <Text style={styles.pickerSub}>勾选后将固定显示在规划页</Text>
                        <ScrollView style={styles.ltPickerScroll} showsVerticalScrollIndicator={false}>
                            {allPiles.length === 0 && (
                                <Text style={styles.ltPickerEmpty}>
                                    暂无想法堆，去沉思页创建一个吧
                                </Text>
                            )}
                            {allPiles.map((pile) => {
                                const isPinned = pile.is_pinned === 1;
                                return (
                                    <Bounceable
                                        key={pile.id}
                                        onPress={() => onTogglePilePin(pile.id, isPinned)}
                                        scaleTo={0.97}
                                        contentStyle={styles.pickerRow}
                                    >
                                        <View style={[
                                            styles.pickerCheck,
                                            isPinned && styles.pickerCheckActive,
                                        ]}>
                                            {isPinned && <Ionicons name="checkmark" size={14} color="#FFF" />}
                                        </View>
                                        <View style={styles.ltPickerBodyWrap}>
                                            <Text style={styles.pickerRowTitle} numberOfLines={1}>{pile.title}</Text>
                                            <Text style={styles.pickerRowCount}>{pile.child_count}条想法</Text>
                                        </View>
                                    </Bounceable>
                                );
                            })}
                        </ScrollView>
                        <Bounceable
                            onPress={() => setShowPilePicker(false)}
                            scaleTo={0.97}
                            contentStyle={styles.pickerDone}
                        >
                            <Text style={styles.pickerDoneText}>完成</Text>
                        </Bounceable>
                    </View>
                </Bounceable>
            </Modal>

            {/* ====== 白板扩散器 — 长按弹出，从右飞入 ====== */}
            <PileDiffuserOverlay
                visible={diffuserVisible}
                piles={diffuserPiles}
                originRect={originRect}
                onClose={() => setDiffuserVisible(false)}
                onPilePress={handleOpenPile}
                onManagePiles={() => {
                    setDiffuserVisible(false);
                    setTimeout(() => {
                        onLoadAllPilesForPicker?.();
                        setShowPilePicker(true);
                    }, 250);
                }}
                isDark={ac.isDark}
            />
        </>
    );
});

LinkedThoughtsSection.displayName = 'LinkedThoughtsSection';

export default LinkedThoughtsSection;
