/**
 * LinkedThoughtsSection — 涌现·关联想法 + 最近沉思（多堆支持）+ 堆选择器
 *
 * 从 DaseinView.js 提取，负责：
 * - 关联想法卡片列表
 * - 最近沉思横向 pile tab + 白板缩略图
 * - 堆选择器 Modal
 */

import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { updateThought, syncMentionLinks } from '@shared/database';
import GlassCard from '@shared/components/ui/GlassCard';
import Bounceable from '@shared/components/ui/Bounceable';
import { getRelativeTime } from '@shared/utils/dateHelpers';
import { useWallpaper } from '@shared/context/WallpaperContext';
import styles from './DaseinView.styles';

// ── 白板迷你缩略图 ──
const THUMB_W = 320;
const THUMB_H = 160;
const CARD_W_SRC = 160;
const CARD_H_SRC = 90;
const COLORS = ['#6366F1', '#EC4899', '#14B8A6', '#F59E0B', '#8B5CF6', '#EF4444', '#06B6D4', '#10B981'];

const MiniWhiteboard = React.memo(({ children, onPress }) => {
    const { glassIntensity } = useWallpaper();
    const allCards = children || [];
    if (allCards.length === 0) return null;

    // 为每张卡片分配坐标：有 board_x/board_y 用真实坐标，否则按网格自动排布
    const hasBoard = allCards.some(c => c.board_x != null && c.board_y != null);
    const cards = allCards.map((c, idx) => {
        if (c.board_x != null && c.board_y != null) {
            return { ...c, _x: c.board_x, _y: c.board_y };
        }
        // 网格布局：3列，带微小错位增加自然感
        const cols = 3;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const jitterX = (idx * 17) % 20 - 10; // 伪随机偏移
        const jitterY = (idx * 13) % 16 - 8;
        return {
            ...c,
            _x: 100 + col * 200 + jitterX,
            _y: 100 + row * 140 + jitterY,
        };
    });

    // 计算 bounding box
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const c of cards) {
        if (c._x < minX) minX = c._x;
        if (c._y < minY) minY = c._y;
        if (c._x + CARD_W_SRC > maxX) maxX = c._x + CARD_W_SRC;
        if (c._y + CARD_H_SRC > maxY) maxY = c._y + CARD_H_SRC;
    }
    const PAD = 30;
    minX -= PAD; minY -= PAD; maxX += PAD; maxY += PAD;
    const srcW = maxX - minX;
    const srcH = maxY - minY;
    const scale = Math.min(THUMB_W / srcW, THUMB_H / srcH);

    return (
        <Bounceable onPress={onPress} scaleTo={0.97}>
            <View style={{
                width: THUMB_W,
                height: THUMB_H,
                borderRadius: 14,
                overflow: 'hidden',
                alignSelf: 'center',
                shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2,
            }}>
                <BlurView intensity={glassIntensity || 75} tint="light" style={{
                    flex: 1,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: 'rgba(255, 255, 255, 0.65)',
                    backgroundColor: 'rgba(255, 255, 255, 0.45)', // 确保 Android 也能透视
                }}>
                    {/* 网格背景 */}
                    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.15 }}>
                        {Array.from({ length: 12 }).map((_, i) => (
                            <View key={`h${i}`} style={{
                                position: 'absolute', left: 0, top: i * 14,
                                width: THUMB_W, height: 0.5, backgroundColor: '#D1D5DB',
                            }} />
                        ))}
                        {Array.from({ length: 24 }).map((_, i) => (
                            <View key={`v${i}`} style={{
                                position: 'absolute', top: 0, left: i * 14,
                                height: THUMB_H, width: 0.5, backgroundColor: '#D1D5DB',
                            }} />
                        ))}
                    </View>
                    {/* 微缩卡片 */}
                    {cards.map((c, idx) => {
                        const x = (c._x - minX) * scale;
                        const y = (c._y - minY) * scale;
                        const w = CARD_W_SRC * scale;
                        const h = CARD_H_SRC * scale;
                        const color = COLORS[idx % COLORS.length];
                        return (
                            <View key={c.id} style={{
                                position: 'absolute', left: x, top: y, width: w, height: h,
                                backgroundColor: '#FFF', // 保持纸张实色
                                borderRadius: 3, borderWidth: 0.5, borderColor: color + '40',
                                shadowColor: '#000', shadowOffset: { width: 0, height: 0.5 },
                                shadowOpacity: 0.08, shadowRadius: 2,
                                padding: 2, overflow: 'hidden',
                            }}>
                                <View style={{ height: 1.5, borderRadius: 1, backgroundColor: color, marginBottom: 1.5 }} />
                                <Text style={{ fontSize: 4, fontWeight: '700', color: '#1C1C1E', lineHeight: 5.5 }} numberOfLines={2}>
                                    {c.title}
                                </Text>
                            </View>
                        );
                    })}
                    {/* 底部卡片数量标签 */}
                    <View style={{
                        position: 'absolute', bottom: 6, right: 8,
                        backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 8,
                        paddingHorizontal: 6, paddingVertical: 2,
                        borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,1)'
                    }}>
                        <Text style={{ fontSize: 9, color: '#6A6A6E', fontWeight: '600' }}>
                            {allCards.length} 张卡片
                        </Text>
                    </View>
                </BlurView>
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
        if (pile.type === 'board') {
            navigation?.navigate('Whiteboard', { board: pile });
        } else {
            navigation?.navigate('ThoughtPile', { pile });
        }
    };

    return (
        <>
            {/* ========== 涌现 · 关联想法 ========== */}
            {linkedThoughts.length > 0 && (
                <>
                    <View style={styles.sectionHeader}>
                        <Ionicons name="link" size={13} color="#007AFF" style={{ marginRight: 5 }} />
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
                            <View key={group.planId} style={{ paddingVertical: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                    <Ionicons
                                        name={group.planType === 'goal' ? 'flag' : group.planType === 'project' ? 'folder' : 'flash'}
                                        size={12}
                                        color="#8E8E93"
                                    />
                                    <Text style={{ fontSize: 11, color: '#8E8E93', fontWeight: '500', marginLeft: 4 }} numberOfLines={1}>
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
                                        <View style={{ flex: 1, marginLeft: 10 }}>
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
            <View style={styles.sectionHeader}>
                <Ionicons name="layers" size={13} color="#007AFF" style={{ marginRight: 5 }} />
                <Text style={styles.sectionLabel}>最近沉思</Text>
                <View style={{ flex: 1 }} />
                <Bounceable
                    onPress={() => {
                        onLoadAllPilesForPicker();
                        setShowPilePicker(true);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{ marginRight: 10 }}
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
                        style={{ marginBottom: 10 }}
                        contentContainerStyle={{ paddingHorizontal: 2, gap: 8 }}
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
                                    <Ionicons name={typeIcon} size={11} color={isActive ? '#007AFF' : '#8E8E93'} style={{ marginRight: 4 }} />
                                    <Text
                                        style={[
                                            styles.pilePillText,
                                            isActive && styles.pilePillTextActive,
                                        ]}
                                        numberOfLines={1}
                                    >
                                        {pile.title}
                                    </Text>
                                    <Text style={[
                                        styles.pilePillCount,
                                        isActive && { color: '#007AFF' },
                                    ]}>
                                        {pile.child_count}
                                    </Text>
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
                <GlassCard>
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
                        <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
                            {allPiles.length === 0 && (
                                <Text style={{ textAlign: 'center', color: '#8E8E93', paddingVertical: 30, fontSize: 14 }}>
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
                                        <View style={{ flex: 1, marginLeft: 10 }}>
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

