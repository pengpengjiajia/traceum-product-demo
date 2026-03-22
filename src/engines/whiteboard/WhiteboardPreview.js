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
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, Pattern, Rect, Circle as SvgCircle } from 'react-native-svg';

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

// ====== 无垠点阵背景 ======
const DotGrid = React.memo(() => {
    // 渲染覆盖全区域的点阵
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
                <Defs>
                    <Pattern id="dots" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                        <SvgCircle cx="1" cy="1" r="1" fill="rgba(0,0,0,0.06)" />
                    </Pattern>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#dots)" />
            </Svg>
        </View>
    );
});
DotGrid.displayName = 'DotGrid';


const WhiteboardPreview = React.memo(({ cards = [], groups = [], onPress }) => {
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
        <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={styles.shadowOuter}>
            <View style={styles.clipInner}>
                <DotGrid />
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
            </View>

            <View style={styles.badge}>
                <Ionicons name="easel-outline" size={11} color="#8E8E93" />
                <Text style={styles.badgeText}>{cards.length} 张卡片</Text>
            </View>
        </TouchableOpacity>
    );
});
WhiteboardPreview.displayName = 'WhiteboardPreview';

const styles = StyleSheet.create({
    // ★ 阴影外层（overflow: visible 防止阴影被裁）
    shadowOuter: {
        height: PREVIEW_H,
        marginVertical: 24, // ★ 给上下留足真实的物理间距，防止阴影被相邻组件「生硬切割」
        borderRadius: 24,
        zIndex: 100,
        // 打破边框约束的深刻全方位弥散阴影
        shadowColor: '#002B5B', 
        shadowOffset: { width: 0, height: 0 }, // 0偏移，让阴影向四周均匀发散
        shadowOpacity: 0.15, // 稍微加深透明度，弥补半径减小的损失
        shadowRadius: 24, // ★ 半径必须与 margin 匹配，否则会被兄弟组件遮挡导致上下平齐
        elevation: 8,
        backgroundColor: '#FFFFFF',
    },
    // ★ 裁剪内层（承载内容）
    clipInner: {
        flex: 1,
        borderRadius: 24,
        overflow: 'hidden',
        backgroundColor: '#F8F9FA', // 最淡的冷白灰
        // 极淡的内边框，模拟玻璃边缘切割反光，而非实体线
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.8)',
    },
    canvas: {
        position: 'absolute',
        left: 0, top: 0,
    },
    groupFrame: {
        position: 'absolute',
        borderWidth: 1.5,
        borderColor: 'rgba(0,0,0,0.06)',
        borderStyle: 'dashed',
        borderRadius: 14,
        paddingTop: 8,
        paddingLeft: 10,
        backgroundColor: 'rgba(0,0,0,0.02)', // 微微下沉
    },
    groupTitle: {
        fontSize: 12,
        color: 'rgba(0,0,0,0.3)',
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    card: {
        position: 'absolute',
        width: CARD_W,
        minHeight: 90,
        backgroundColor: '#FFFFFF',
        borderRadius: 18,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(0,0,0,0.04)',
        overflow: 'hidden',
        // 卡片微悬浮
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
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
        fontSize: 13,
        color: '#8E8E93',
        lineHeight: 18,
        marginBottom: 6,
    },
    cardDate: {
        fontSize: 10,
        color: '#AEAEB2',
        marginTop: 4,
    },
    badge: {
        position: 'absolute',
        bottom: 12, right: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: 'rgba(255,255,255,0.92)',
        paddingHorizontal: 12, paddingVertical: 6,
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,1)',
        // 光泽阴影
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    badgeText: {
        fontSize: 10,
        color: '#636366',
        fontWeight: '600',
        letterSpacing: 0.2,
    },
});

export default WhiteboardPreview;
