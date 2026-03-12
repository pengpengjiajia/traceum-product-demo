/**
 * LinkedThoughtsSection — 涌现·关联想法 + 最近沉思（多堆支持）+ 堆选择器
 *
 * 从 DaseinView.js 提取，负责：
 * - 关联想法卡片列表
 * - 最近沉思横向 pile tab + 白板缩略图
 * - 堆选择器 Modal
 */

import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, StyleSheet, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { updateThought, syncMentionLinks } from '@shared/database';
import GlassCard from '@shared/components/ui/GlassCard';
import Bounceable from '@shared/components/ui/Bounceable';
import { getRelativeTime } from '@shared/utils/dateHelpers';
import { WallpaperContext } from '@shared/context/WallpaperContext';
import styles from './DaseinView.styles';

// ── 白板迷你缩略图 ──
const { width: SCREEN_W } = Dimensions.get('window');
const THUMB_W = SCREEN_W - 40; // 恢复 20px 边距，无外层卡片约束
const THUMB_H = 160;
const MINI_CARD_W = 170;

const MiniWhiteboard = React.memo(({ children, onPress }) => {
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

    return (
        <Bounceable onPress={onPress} scaleTo={0.97}>
            <View style={{
                width: THUMB_W, height: THUMB_H, borderRadius: 20,
                overflow: 'hidden', alignSelf: 'center',
                backgroundColor: '#F7F7F9', // 更柔和的白板底色
                borderWidth: 1,
                borderColor: 'rgba(0,0,0,0.04)', // 极其轻微的边界
                // 更现代的弥散阴影
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.05,
                shadowRadius: 24,
                elevation: 4,
            }}>
                {/* 伪装网格背景 */}
                <View style={[StyleSheet.absoluteFill, { opacity: 0.4 }]} pointerEvents="none">
                    {Array.from({ length: 15 }).map((_, i) => (
                        <View key={`h-${i}`} style={{ position: 'absolute', top: i * 20, left: 0, right: 0, height: 1, backgroundColor: 'rgba(0,0,0,0.03)' }} />
                    ))}
                    {Array.from({ length: 30 }).map((_, i) => (
                        <View key={`v-${i}`} style={{ position: 'absolute', left: i * 20, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(0,0,0,0.03)' }} />
                    ))}
                </View>

                {/* 预计算屏幕坐标 */}
                {cards.map(c => {
                    const screenX = (c._x - minX + pad) * scale + offsetX;
                    const screenY = (c._y - minY + pad) * scale + offsetY;
                    const w = MINI_CARD_W * scale;
                    const h = c._h * scale;
                    return (
                        <View key={c.id} style={{
                            position: 'absolute', left: screenX, top: screenY,
                            width: w, height: h,
                            backgroundColor: '#FFFFFF',
                            borderRadius: 8 * scale, // 更圆润的卡片
                            borderWidth: 1,
                            borderColor: 'rgba(0,0,0,0.03)',
                            overflow: 'hidden',
                            // 更具质感的卡片阴影
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: 2 },
                            shadowOpacity: 0.08,
                            shadowRadius: 6,
                        }}>
                            <View style={{ padding: 6 * scale }}>
                                <Text style={{
                                    fontSize: 10 * scale, fontWeight: '700',
                                    color: '#1C1C1E', lineHeight: 14 * scale,
                                    letterSpacing: -0.2,
                                }} numberOfLines={2}>{c.title || '无标题想法'}</Text>
                                {c._preview ? (
                                    <Text style={{
                                        fontSize: 8.5 * scale, color: '#636366', // 稍微加深避免太虚
                                        lineHeight: 12 * scale, marginTop: 2 * scale,
                                    }} numberOfLines={2}>{c._preview}</Text>
                                ) : null}
                            </View>
                        </View>
                    );
                })}
                {/* 底部计数胶囊 — 更精致的设计 */}
                <View style={{
                    position: 'absolute', bottom: 10, right: 12,
                    backgroundColor: 'rgba(255,255,255,0.9)',
                    borderRadius: 14,
                    paddingHorizontal: 10, paddingVertical: 4,
                    borderWidth: 1,
                    borderColor: 'rgba(0,0,0,0.04)',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08,
                    shadowRadius: 8,
                }}>
                    <Text style={{
                        fontSize: 10, color: '#3A3A3C', fontWeight: '600',
                        letterSpacing: 0.2,
                    }}>
                        {allCards.length} 卡片
                    </Text>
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
}) => {
    const selectedPile = pinnedPiles[selectedPileIdx] || null;

    // 打开白板/堆/册
    const handleOpenPile = (pile) => {
        if (!pile) return;
        // 所有类型都可以打开白板视图（双视图架构）
        navigation?.navigate('Whiteboard', { board: pile });
    };

    return (
        <>
            {/* ========== 涌现 · 关联想法 ========== */}
            {linkedThoughts.length > 0 && (
                <>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="link" size={13} color="#007AFF" style={styles.ltIconMr5} />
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
                                            <Ionicons name="bulb" size={12} color="#007AFF" />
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

            {/* ========== 涌现 · 最近沉思（多堆支持） ========== */}
            <View style={[styles.sectionHeader, { marginTop: 16 }]}>
                <Ionicons name="layers" size={13} color="#007AFF" style={styles.ltIconMr5} />
                <Text style={styles.sectionLabel}>最近沉思</Text>
                <View style={styles.flex1} />
                <Bounceable
                    onPress={() => {
                        onLoadAllPilesForPicker();
                        setShowPilePicker(true);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.ltSettingsBtn}
                >
                    <Ionicons name="settings-outline" size={15} color="#8E8E93" />
                </Bounceable>
                <Bounceable
                    onPress={() => navigation?.navigate('Thoughts')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Text style={styles.seeAll}>查看 →</Text>
                </Bounceable>
            </View>

            {pinnedPiles.length > 0 ? (
                <>
                    {/* ---- 横向 Pile Tab 栏 ---- */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={styles.ltPileTabScroll}
                        contentContainerStyle={styles.ltPileTabContent}
                    >
                        {pinnedPiles.map((pile, idx) => {
                            const isActive = idx === selectedPileIdx;
                            const typeIcon = pile.type === 'board' ? 'easel-outline'
                                : pile.type === 'book' ? 'book-outline' : 'layers';
                            return (
                                <Bounceable
                                    key={pile.id}
                                    onPress={() => setSelectedPileIdx(idx)}
                                    scaleTo={0.94}
                                    contentStyle={[
                                        styles.pilePill,
                                        isActive && styles.pilePillActive,
                                    ]}
                                >
                                    <Ionicons name={typeIcon} size={12} color={isActive ? '#007AFF' : '#B0B0B5'} style={styles.ltIconMr5} />
                                    <Text
                                        style={[
                                            styles.pilePillText,
                                            isActive && styles.pilePillTextActive,
                                        ]}
                                        numberOfLines={1}
                                    >
                                        {pile.title}
                                    </Text>
                                    {/* 数量角标 */}
                                    <View style={[
                                        styles.pilePillCountBadge,
                                        isActive && styles.pilePillCountBadgeActive,
                                    ]}>
                                        <Text style={[
                                            styles.pilePillCount,
                                            isActive && { color: '#007AFF' },
                                        ]}>
                                            {pile.child_count}
                                        </Text>
                                    </View>
                                </Bounceable>
                            );
                        })}
                    </ScrollView>

                    {/* ---- 选中堆内容：白板缩略图 ---- */}
                    {selectedPile && (selectedPile.recentChildren || []).length > 0 && (
                        <MiniWhiteboard
                            children={selectedPile.recentChildren}
                            onPress={() => handleOpenPile(selectedPile)}
                        />
                    )}
                </>
            ) : (
                <GlassCard style={styles.ltGlassCardMh20}>
                    <Bounceable
                        onPress={() => {
                            onLoadAllPilesForPicker();
                            setShowPilePicker(true);
                        }}
                        scaleTo={0.95}
                        contentStyle={styles.emptyPilePrompt}
                    >
                        <Ionicons name="add-circle-outline" size={24} color="#007AFF" />
                        <Text style={styles.emptyPileText}>选择想法堆</Text>
                        <Text style={styles.emptyPileSub}>固定常关注的想法堆到这里</Text>
                    </Bounceable>
                </GlassCard>
            )}

            {/* ====== 堆选择器 Modal ====== */}
            <Modal
                visible={showPilePicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowPilePicker(false)}
            >
                <TouchableOpacity
                    style={styles.pickerOverlay}
                    activeOpacity={1}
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
                </TouchableOpacity>
            </Modal>
        </>
    );
});

LinkedThoughtsSection.displayName = 'LinkedThoughtsSection';

export default LinkedThoughtsSection;

