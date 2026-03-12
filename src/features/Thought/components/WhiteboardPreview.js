/**
 * WhiteboardPreview — 白板缩略预览（性能优化版）
 *
 * 将白板画布整体用 transform: scale 缩小，渲染在一个固定高度的容器里。
 * 卡片样式和 WhiteboardCard 一致（标题、内容预览、日期）。
 * 分组框用虚线渲染。整体是一个可点击的区域。
 *
 * 性能优化：
 * - React.memo 避免无谓重渲染
 * - 去除 shadow（缩小后看不到，白白消耗 GPU）
 * - 用 border 代替 shadow 模拟层次
 * - removeClippedSubviews 裁剪不可见区域
 */

import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width: SCREEN_W } = Dimensions.get('window');
const PREVIEW_H = 180;
const CONTAINER_W = SCREEN_W - 24;
const CARD_W = 170;

/** 估算卡片高度 */
function estimateCardHeight(c) {
    let h = 90;
    const text = (c.content || '').replace(/<[^>]*>/g, '').trim();
    if (text.length > 30) h += 20;
    if (text.length > 60) h += 15;
    if (c.date) h += 16;
    return h;
}

/** 提取内容预览 */
function extractPreview(content) {
    if (!content) return '';
    return content.replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 60);
}

const MiniCard = React.memo(({ card }) => (
    <View style={[styles.card, { left: card.board_x, top: card.board_y }]}>
        {card.color && <View style={[styles.colorBar, { backgroundColor: card.color }]} />}
        <View style={styles.cardBody}>
            <Text style={styles.cardTitle} numberOfLines={2}>{card.title || '无题'}</Text>
            {card._preview ? <Text style={styles.cardPreview} numberOfLines={3}>{card._preview}</Text> : null}
            {card.date && <Text style={styles.cardDate}>{card.date}</Text>}
        </View>
    </View>
));
MiniCard.displayName = 'MiniCard';

const MiniGroup = React.memo(({ group }) => (
    <View style={[styles.groupFrame, { left: group.x, top: group.y, width: group.width, height: group.height }]}>
        <Text style={styles.groupTitle} numberOfLines={1}>{group.title}</Text>
    </View>
));
MiniGroup.displayName = 'MiniGroup';

const WhiteboardPreview = React.memo(({ cards = [], groups = [], onPress }) => {
    const layout = useMemo(() => {
        if (cards.length === 0) return null;

        // 为没有白板坐标的卡片分配自动网格位置（复用 LinkedThoughtsSection 逻辑）
        const positioned = cards.map((c, idx) => {
            let bx, by;
            if (c.board_x != null && c.board_y != null) {
                bx = c.board_x; by = c.board_y;
            } else {
                const col = idx % 3;
                const row = Math.floor(idx / 3);
                bx = col * 200; by = row * 180;
            }
            return { ...c, board_x: bx, board_y: by };
        });

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const c of positioned) {
            const ch = estimateCardHeight(c);
            if (c.board_x < minX) minX = c.board_x;
            if (c.board_y < minY) minY = c.board_y;
            if (c.board_x + CARD_W > maxX) maxX = c.board_x + CARD_W;
            if (c.board_y + ch > maxY) maxY = c.board_y + ch;
        }
        for (const g of groups) {
            if (g.x < minX) minX = g.x;
            if (g.y < minY) minY = g.y;
            if (g.x + g.width > maxX) maxX = g.x + g.width;
            if (g.y + g.height > maxY) maxY = g.y + g.height;
        }

        const pad = 30;
        const cW = (maxX - minX) + pad * 2;
        const cH = (maxY - minY) + pad * 2;
        const s = Math.min(CONTAINER_W / cW, PREVIEW_H / cH, 0.6);
        const sW = cW * s;
        const sH = cH * s;
        const tx = (CONTAINER_W - sW) / 2 / s - (minX - pad);
        const ty = (PREVIEW_H - sH) / 2 / s - (minY - pad);

        const vc = positioned.map(c => ({
            id: c.id,
            board_x: c.board_x,
            board_y: c.board_y,
            title: c.title,
            color: c.color,
            date: c.date,
            _preview: extractPreview(c.content),
        }));

        return { s, tx, ty, vc, vg: groups };
    }, [cards, groups]);

    if (!layout) return null;
    const { s, tx, ty, vc, vg } = layout;

    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={styles.outer}>
            <View
                removeClippedSubviews
                style={[styles.canvas, {
                    transform: [
                        { translateX: tx * s },
                        { translateY: ty * s },
                        { scale: s },
                    ],
                }]}
            >
                {vg.map(g => <MiniGroup key={g.id} group={g} />)}
                {vc.map(c => <MiniCard key={c.id} card={c} />)}
            </View>

            <View style={styles.badge}>
                <Ionicons name="easel-outline" size={11} color="#6366F1" />
                <Text style={styles.badgeText}>{cards.length} 张卡片</Text>
            </View>
        </TouchableOpacity>
    );
});
WhiteboardPreview.displayName = 'WhiteboardPreview';

const styles = StyleSheet.create({
    outer: {
        height: PREVIEW_H,
        borderRadius: 18,
        backgroundColor: 'rgba(240,241,245,0.9)',
        marginBottom: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(99,102,241,0.06)',
    },
    canvas: {
        position: 'absolute',
        left: 0, top: 0,
    },
    groupFrame: {
        position: 'absolute',
        borderWidth: 1.5,
        borderColor: 'rgba(99,102,241,0.2)',
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingTop: 6,
        paddingLeft: 8,
    },
    groupTitle: {
        fontSize: 11,
        color: 'rgba(99,102,241,0.5)',
        fontWeight: '600',
    },
    // 去掉 shadow，用 border 代替 — 缩小后 shadow 几乎不可见但很耗性能
    card: {
        position: 'absolute',
        width: CARD_W,
        minHeight: 90,
        backgroundColor: '#FFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.06)',
        overflow: 'hidden',
    },
    colorBar: { height: 4, width: '100%' },
    cardBody: { padding: 14 },
    cardTitle: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 15,
        color: '#1C1C1E',
        lineHeight: 22,
        marginBottom: 4,
    },
    cardPreview: {
        fontSize: 12,
        color: '#6B7280',
        lineHeight: 17,
        marginBottom: 6,
    },
    cardDate: {
        fontSize: 10,
        color: '#9CA3AF',
        marginTop: 4,
    },
    badge: {
        position: 'absolute',
        bottom: 8, right: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: 'rgba(255,255,255,0.9)',
        paddingHorizontal: 8, paddingVertical: 3,
        borderRadius: 10,
    },
    badgeText: {
        fontSize: 10,
        color: '#6366F1',
        fontWeight: '500',
    },
});

export default WhiteboardPreview;
