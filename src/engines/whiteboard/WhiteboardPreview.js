/**
 * WhiteboardPreview — 白板缩略预览（性能优化版）
 *
 * 将白板画布整体用 transform: scale 缩小，渲染在一个固定高度的容器里。
 * 卡片样式和 WhiteboardCard 一致（标题、内容预览、日期）。
 * 分组框用虚线渲染。整体是一个可点击的区域。
 *
 * 性能优化：
 * - React.memo 避免无谓重渲染
 * - removeClippedSubviews 裁剪不可见区域
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, Pattern, Rect, Circle as SvgCircle } from 'react-native-svg';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';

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

const MiniCard = React.memo(({ card, styles }) => (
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

const MiniGroup = React.memo(({ group, styles }) => (
    <View style={[styles.groupFrame, { left: group.x, top: group.y, width: group.width, height: group.height }]}>
        <Text style={styles.groupTitle} numberOfLines={1}>{group.title}</Text>
    </View>
));
MiniGroup.displayName = 'MiniGroup';

// ====== 无垠点阵背景 ======
const DotGrid = React.memo(({ isDark }) => {
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
                <Defs>
                    <Pattern id="dots" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                        <SvgCircle cx="1" cy="1" r="1" fill={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'} />
                    </Pattern>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#dots)" />
            </Svg>
        </View>
    );
});
DotGrid.displayName = 'DotGrid';


const WhiteboardPreview = React.memo(({ cards = [], groups = [], onPress }) => {
    const ac = useAdaptiveColors('schedule');
    const styles = useMemo(() => getStyles(ac), [ac]);

    const layout = useMemo(() => {
        if (cards.length === 0) return null;

        // 为没有白板坐标的卡片分配自动网格位置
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
        <Bounceable onPress={onPress} style={styles.shadowOuter} contentStyle={{ flex: 1 }}>
            <View style={styles.clipInner}>
                <DotGrid isDark={ac.isDark} />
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
                    {vg.map(g => <MiniGroup key={g.id} group={g} styles={styles} />)}
                    {vc.map(c => <MiniCard key={c.id} card={c} styles={styles} />)}
                </View>
            </View>

            <View style={styles.badge}>
                <Ionicons name="easel-outline" size={11} color={ac.isDark ? '#AEAEB2' : '#8E8E93'} />
                <Text style={styles.badgeText}>{cards.length} 张卡片</Text>
            </View>
        </Bounceable>
    );
});
WhiteboardPreview.displayName = 'WhiteboardPreview';

const getStyles = (ac) => StyleSheet.create({
    // ★ 阴影外层（overflow: visible 防止阴影被裁）
    shadowOuter: {
        height: PREVIEW_H,
        marginVertical: 24,
        borderRadius: 24,
        zIndex: 100,
        shadowColor: ac.isDark ? '#000' : '#002B5B',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: ac.isDark ? 0.4 : 0.15,
        shadowRadius: 24,
        elevation: 8,
        backgroundColor: ac.isDark ? '#2C2C2E' : '#FFFFFF',
    },
    // ★ 裁剪内层（承载内容）
    clipInner: {
        flex: 1,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: ac.isDark ? '#2C2C2E' : '#F8F9FA',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: ac.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.8)',
    },
    canvas: {
        position: 'absolute',
        left: 0, top: 0,
    },
    groupFrame: {
        position: 'absolute',
        borderWidth: 1.5,
        borderColor: ac.isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingTop: 8,
        paddingLeft: 10,
        backgroundColor: ac.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
    },
    groupTitle: {
        fontSize: 12,
        color: ac.isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)',
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    card: {
        position: 'absolute',
        width: CARD_W,
        minHeight: 90,
        backgroundColor: ac.isDark ? '#3A3A3C' : '#FFFFFF',
        borderRadius: 20,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: ac.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: ac.isDark ? 0.2 : 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    colorBar: { height: 4, width: '100%' },
    cardBody: { padding: 14 },
    cardTitle: {
        fontFamily: 'NotoSerifSC_700Bold',
        fontSize: 15,
        color: ac.isDark ? '#E5E5EA' : '#1C1C1E',
        lineHeight: 22,
        marginBottom: 4,
    },
    cardPreview: {
        fontSize: 13,
        color: ac.isDark ? '#8E8E93' : '#8E8E93',
        lineHeight: 18,
        marginBottom: 6,
    },
    cardDate: {
        fontSize: 10,
        color: ac.isDark ? '#636366' : '#AEAEB2',
        marginTop: 4,
    },
    badge: {
        position: 'absolute',
        bottom: 12, right: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: ac.isDark ? 'rgba(60,60,67,0.85)' : 'rgba(255,255,255,0.92)',
        paddingHorizontal: 12, paddingVertical: 6,
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: ac.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    badgeText: {
        fontSize: 10,
        color: ac.isDark ? '#AEAEB2' : '#636366',
        fontWeight: '600',
        letterSpacing: 0.2,
    },
});

export default WhiteboardPreview;

