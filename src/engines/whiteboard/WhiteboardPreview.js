/**
 * WhiteboardPreview — 白板缩略预览
 *
 * ★ 渲染策略：屏幕坐标 + "全尺寸卡片绕左上角 scale" 方案
 *
 * 关键约束（踩坑铁律）：
 *   - overflow:hidden 必须是 transform-View 的直接父级
 *   - 不能放在 contentStyle (Animated.View) 上，那层比子 transform 先截断
 *   - 正确层次：clipWrapper(overflow:hidden) > fullSizeCard(transform) > content
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable, PixelRatio } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Defs, Pattern, Rect, Circle as SvgCircle } from 'react-native-svg';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';

const { width: SCREEN_W } = Dimensions.get('window');
const PREVIEW_H = 180;
const CONTAINER_W = SCREEN_W - 48; // 双侧 paddingHorizontal: 24
const CARD_W = 170;

function estimateCardHeight(c) {
    let h = 90;
    const text = (c.content || '').replace(/<[^>]*>/g, '').trim();
    if (text.length > 30) h += 20;
    if (text.length > 60) h += 15;
    if (c.date) h += 16;
    return h;
}

function extractPreview(content) {
    if (!content) return '';
    return content.replace(/<[^>]*>/g, '').replace(/[#*\n]/g, ' ').trim().slice(0, 60);
}

const DotGrid = React.memo(({ isDark }) => (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
            <Defs>
                <Pattern id="dotsPreview" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                    <SvgCircle cx="1" cy="1" r="1" fill={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'} />
                </Pattern>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#dotsPreview)" />
        </Svg>
    </View>
));
DotGrid.displayName = 'DotGrid';

const WhiteboardPreview = React.memo(({ cards = [], groups = [], onPress, boardTitle = '我的白板' }) => {

    const ac = useAdaptiveColors('schedule');
    const isDark = ac.isDark;

    const layout = useMemo(() => {
        if (cards.length === 0) return null;

        const positioned = cards.map((c, idx) => {
            const bx = c.board_x != null ? c.board_x : (idx % 3) * 200;
            const by = c.board_y != null ? c.board_y : Math.floor(idx / 3) * 180;
            const ch = estimateCardHeight(c);
            return { ...c, _bx: bx, _by: by, _ch: ch };
        });

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const c of positioned) {
            if (c._bx < minX) minX = c._bx;
            if (c._by < minY) minY = c._by;
            if (c._bx + CARD_W > maxX) maxX = c._bx + CARD_W;
            if (c._by + c._ch > maxY) maxY = c._by + c._ch;
        }
        for (const g of groups) {
            if (g.x < minX) minX = g.x;
            if (g.y < minY) minY = g.y;
            if (g.x + g.width > maxX) maxX = g.x + g.width;
            if (g.y + g.height > maxY) maxY = g.y + g.height;
        }

        const pad = 20;
        const contentW = (maxX - minX) + pad * 2;
        const contentH = (maxY - minY) + pad * 2;
        const scale = Math.min(CONTAINER_W / contentW, PREVIEW_H / contentH, 0.6);
        const offsetX = (CONTAINER_W - contentW * scale) / 2;
        const offsetY = (PREVIEW_H - contentH * scale) / 2;
        console.log('[WBPreview]', { CONTAINER_W, SCREEN_W, contentW, contentH, scale, offsetX, offsetY, minX, minY, maxX, maxY, cardCount: positioned.length });

        const vc = positioned.map(c => ({
            id: c.id,
            title: c.title,
            color: c.color,
            date: c.date,
            preview: extractPreview(c.content),
            sx: (c._bx - minX + pad) * scale + offsetX,
            sy: (c._by - minY + pad) * scale + offsetY,
            sw: CARD_W * scale,
            sh: c._ch * scale,
            origH: c._ch,
        }));

        const vg = groups.map(g => ({
            id: g.id,
            title: g.title,
            sx: (g.x - minX + pad) * scale + offsetX,
            sy: (g.y - minY + pad) * scale + offsetY,
            sw: g.width * scale,
            sh: g.height * scale,
        }));

        return { vc, vg, scale };
    }, [cards, groups]);

    if (!layout) return null;
    const { vc, vg, scale } = layout;

    const cardBg = isDark ? '#3A3A3C' : '#FFFFFF';
    const titleColor = isDark ? '#E5E5EA' : '#1C1C1E';
    const previewColor = '#8E8E93';
    const dateColor = isDark ? '#636366' : '#AEAEB2';
    const shadowOpacity = isDark ? 0.15 : 0.07;

    return (
        <Bounceable
            onPress={onPress}
            style={{
                width: CONTAINER_W,
                height: PREVIEW_H,
                alignSelf: 'center',
                marginVertical: 24,
                zIndex: 100,
                shadowColor: '#1C1C1E',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.09,
                shadowRadius: 8,
                elevation: 4,
            }}
            contentStyle={{
                flex: 1,
                borderRadius: 24,
                // 背景色和圆角放在内层（随卡片缩放），告别“灵肉分离”的白色底壳
                backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
            }}
        >
            <View 
                shouldRasterizeIOS={true}
                rasterizationScale={PixelRatio.get()}
                style={{
                flex: 1,
                borderRadius: 24,
                overflow: 'hidden',
                backgroundColor: isDark ? '#2C2C2E' : '#F8F9FA',
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: 'rgba(150,150,150,0.12)',
            }}>
                <DotGrid isDark={isDark} />

                {/* 分组框 */}
                {vg.map(g => (
                    <View key={g.id} style={{
                        position: 'absolute',
                        left: g.sx, top: g.sy, width: g.sw, height: g.sh,
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                        borderStyle: 'dashed',
                        borderRadius: 6,
                        backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                    }}>
                        <Text style={{ fontSize: 8, color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)', fontWeight: '700', padding: 3 }} numberOfLines={1}>{g.title}</Text>
                    </View>
                ))}

                {/* 卡片：
                 *  正确层次：
                 *    Pressable (position absolute, 无 overflow)
                 *      clipWrapper View (sw×sh, overflow:hidden) ← 裁剪在这一层
                 *        fullSizeCard View (CARD_W, transform 从左上角缩放) ← transform 在这层
                 *          card content (原尺寸: 15px title, 14px padding)
                 *
                 *  overflow:hidden 必须是 transform-View 的直接父级，
                 *  不能放在 Animated.View(contentStyle)，否则 layout 阶段先于 transform 截断。
                 */}
                {vc.map(c => {
                    // "scale from top-left" 公式：
                    // RN scale 绕 View 中心 (CARD_W/2, origH/2)
                    // 通过 translate 抵消，使锚点变为左上角 (0,0)
                    // 数学推导：使 (0,0) → (0,0)，(CARD_W, origH) → (sw, sh)
                    const tx = -CARD_W / 2 * (1 - scale);
                    const ty = -c.origH / 2 * (1 - scale);
                    return (
                        <Pressable
                            key={c.id}
                            onPress={undefined}
                            style={{
                                position: 'absolute',
                                left: c.sx,
                                top: c.sy,
                                width: c.sw,
                                height: c.sh,
                            }}
                        >
                            {/* clipWrapper: overflow:hidden 在 transform 的直接父级 */}
                            <View style={{
                                width: c.sw,
                                height: c.sh,
                                overflow: 'hidden',
                                borderRadius: 20 * scale,
                            }}>
                                {/* fullSizeCard: 全尺寸渲染，transform 从左上角等比缩小 */}
                                <View style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: CARD_W,
                                    height: c.origH, // 必须固定高度，否则 RN 默认居中缩放的原点会根据动态文本高度偏移！
                                    backgroundColor: cardBg,
                                    borderRadius: 20,
                                    borderWidth: StyleSheet.hairlineWidth,
                                    borderColor: 'rgba(150,150,150,0.12)',
                                    shadowColor: '#1C1C1E',
                                    shadowOffset: { width: 0, height: 2 },
                                    shadowOpacity,
                                    shadowRadius: 8,
                                    elevation: 2,
                                    transform: [
                                        { translateX: tx },
                                        { translateY: ty },
                                        { scale },
                                    ],
                                }}>
                                    {c.color ? <View style={{ height: 4, backgroundColor: c.color }} /> : null}
                                    <View style={{ padding: 14 }}>
                                        <Text
                                            numberOfLines={2}
                                            style={{
                                                fontFamily: 'NotoSerifSC_700Bold',
                                                fontSize: 15,
                                                lineHeight: 22,
                                                color: titleColor,
                                                marginBottom: 4,
                                            }}
                                        >{c.title || '无题'}</Text>
                                        {c.preview ? (
                                            <Text
                                                numberOfLines={3}
                                                style={{
                                                    fontSize: 13,
                                                    color: previewColor,
                                                    lineHeight: 18,
                                                    marginBottom: 6,
                                                }}
                                            >{c.preview}</Text>
                                        ) : null}
                                        {c.date ? (
                                            <Text style={{ fontSize: 10, color: dateColor }}>{c.date}</Text>
                                        ) : null}
                                    </View>
                                </View>
                            </View>
                        </Pressable>
                    );
                })}
            </View>

            {/* 标题徽章：遵循极简 Pill 铁律，去除怪异截断 */}
            <View style={{
                position: 'absolute',
                bottom: 12, right: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: isDark ? 'rgba(60,60,67,0.85)' : 'rgba(255,255,255,0.92)',
                paddingHorizontal: 12, 
                height: 36,
                borderRadius: 18,
                maxWidth: '80%', // 必须，防止过长撑爆父容器并被 overflow-hidden 生吞成直角
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,1)',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.08,
                shadowRadius: 8,
                elevation: 3,
            }}>
                <Ionicons name="easel-outline" size={11} color={isDark ? '#AEAEB2' : '#8E8E93'} />
                <Text style={{
                    fontSize: 10,
                    color: isDark ? '#AEAEB2' : '#636366',
                    fontWeight: '600',
                    letterSpacing: 0.2,
                }} numberOfLines={1}>{boardTitle}</Text>
            </View>
        </Bounceable>
    );
});
WhiteboardPreview.displayName = 'WhiteboardPreview';

export default WhiteboardPreview;
