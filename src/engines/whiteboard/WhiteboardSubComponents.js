/**
 * WhiteboardSubComponents.js — 白板画布辅助组件
 * 从 WhiteboardScreen.js 提取，减轻主文件体积。
 *
 * 包含：
 *   - GridLines: 网格线
 *   - LinkEndpoint: 连线端点可拖拽组件
 *   - RadialMenu: 径向菜单
 */

import React, { useRef } from 'react';
import { View, Text, StyleSheet, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Svg, Defs, Pattern, Rect, Circle } from 'react-native-svg';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { CARD_W } from './cards/WhiteboardCard';

const CANVAS_SIZE = 3000;
const DOT_SPACING = 24;   // 点间距
const DOT_RADIUS = 1.5;   // 点半径

// ===== 点阵背景 =====
export const GridLines = React.memo(() => (
    <Svg
        width={CANVAS_SIZE}
        height={CANVAS_SIZE}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
    >
        <Defs>
            <Pattern
                id="dotGrid"
                x="0"
                y="0"
                width={DOT_SPACING}
                height={DOT_SPACING}
                patternUnits="userSpaceOnUse"
            >
                <Circle
                    cx={DOT_SPACING / 2}
                    cy={DOT_SPACING / 2}
                    r={DOT_RADIUS}
                    fill="rgba(0,0,0,0.07)"
                />
            </Pattern>
        </Defs>
        <Rect x="0" y="0" width={CANVAS_SIZE} height={CANVAS_SIZE} fill="url(#dotGrid)" />
    </Svg>
));


// ===== 连线端点可拖拽组件 =====
export const LinkEndpoint = ({ x, y, link, end, cardPosMap, cardHeightMap, setScrollEnabled, setTempLine, tempLineRef, onReconnect, onDelete }) => {
    const ac = useAdaptiveColors('thoughts');
    const posRef = useRef({ x, y });
    posRef.current = { x, y };

    const cbRef = useRef({ onReconnect, onDelete, setScrollEnabled, setTempLine });
    cbRef.current = { onReconnect, onDelete, setScrollEnabled, setTempLine };

    const linkRef = useRef(link);
    linkRef.current = link;

    const pan = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onStartShouldSetPanResponderCapture: () => true,
            onMoveShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponderCapture: () => true,
            onPanResponderTerminationRequest: () => false,
            onPanResponderGrant: () => {
                const { x: px, y: py } = posRef.current;
                cbRef.current.setScrollEnabled?.(false);
                const anchor = { fromX: px, fromY: py, toX: px, toY: py };
                tempLineRef.current = anchor;
                cbRef.current.setTempLine(anchor);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            },
            onPanResponderMove: (_, gs) => {
                const { x: px, y: py } = posRef.current;
                const cur = { ...tempLineRef.current, toX: px + gs.dx, toY: py + gs.dy };
                tempLineRef.current = cur;
                cbRef.current.setTempLine({ ...cur });
            },
            onPanResponderRelease: (_, gs) => {
                const { x: px, y: py } = posRef.current;
                const dropX = px + gs.dx, dropY = py + gs.dy;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.setTempLine(null);
                tempLineRef.current = null;
                // 查找落点附近的卡片
                const lk = linkRef.current;
                const selfId = end === 'source' ? lk.source_id : lk.target_id;
                let found = null;
                for (const [cid, pos] of Object.entries(cardPosMap.current)) {
                    if (String(cid) === String(selfId)) continue;
                    const ch = cardHeightMap.current[cid] || 90;
                    if (dropX >= pos.x - 25 && dropX <= pos.x + CARD_W + 25 &&
                        dropY >= pos.y - 25 && dropY <= pos.y + ch + 25) {
                        found = cid; break;
                    }
                }
                if (found) {
                    cbRef.current.onReconnect(lk, end, found);
                } else {
                    cbRef.current.onDelete(lk);
                }
            },
            onPanResponderTerminate: () => {
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.setTempLine(null);
                tempLineRef.current = null;
            },
        })
    ).current;

    return (
        <View {...pan.panHandlers} style={[epStyles.hit, { left: x - 18, top: y - 18 }]}>
            <View style={[epStyles.dot, { borderColor: ac.cardBg, shadowColor: ac.shadow }]} />
        </View>
    );
};

const epStyles = StyleSheet.create({
    hit: {
        position: 'absolute', width: 36, height: 36, borderRadius: 18,
        alignItems: 'center', justifyContent: 'center', zIndex: 1100,
    },
    dot: {
        width: 12, height: 12, borderRadius: 6,
        backgroundColor: '#6366F1',
        borderWidth: 2,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2, shadowRadius: 3,
    },
});

// ===== 径向菜单 =====
// 颜色准则：骨架层 #3C3C43，克制用色（color.md 铁律）
const ICON_COLOR = '#3C3C43';
const RADIAL_ITEMS = [
    { icon: 'add-circle-outline', label: '新建卡片', angle:   0, key: 'card'   },
    { icon: 'document-text-outline', label: '新建便签', angle:  60, key: 'note'   },
    { icon: 'image-outline',      label: '添加照片', angle: 120, key: 'photo'  },
    { icon: 'camera-outline',     label: '拍照',     angle: 180, key: 'camera' },
    { icon: 'search-outline',     label: '导入',     angle: 240, key: 'import' },
    { icon: 'pin-outline',        label: '固定',     angle: 300, key: 'pin'    },
];

const RADIAL_RADIUS = 88;
const ITEM_SIZE = 52;

export const RadialMenu = React.memo(({ x, y, anim, highlightedKey }) => {
    const ac = useAdaptiveColors('thoughts');
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {/* 中心涟漪圈 */}
            <Animated.View
                style={[{
                    position: 'absolute',
                    left: x - 20, top: y - 20,
                    width: 40, height: 40, borderRadius: 20,
                    backgroundColor: 'rgba(0,0,0,0.06)',
                }, { opacity: anim, transform: [{ scale: anim }] }]}
            />
            {RADIAL_ITEMS.map((item) => {
                const rad = (item.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * RADIAL_RADIUS;
                const ty = Math.sin(rad) * RADIAL_RADIUS;
                const scaleIn = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
                const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, tx] });
                const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, ty] });
                const isHi = highlightedKey === item.key;
                return (
                    <Animated.View
                        key={item.key}
                        style={[{
                            position: 'absolute',
                            left: x - ITEM_SIZE / 2, top: y - ITEM_SIZE / 2,
                            width: ITEM_SIZE, height: ITEM_SIZE,
                        }, {
                            opacity: anim,
                            transform: [{ translateX }, { translateY }, { scale: scaleIn }],
                        }]}
                    >
                        <View style={{
                            width: ITEM_SIZE, height: ITEM_SIZE,
                            borderRadius: ITEM_SIZE / 2,
                            // 未选中：毛玻璃白底  选中：深色反色底
                            backgroundColor: isHi ? '#1C1C1E' : ac.cardBg,
                            alignItems: 'center', justifyContent: 'center',
                            shadowColor: '#1C1C1E',
                            shadowOffset: { width: 0, height: isHi ? 0 : 2 },
                            shadowOpacity: isHi ? 0.30 : 0.09,
                            shadowRadius: isHi ? 14 : 8,
                            elevation: 8,
                            transform: [{ scale: isHi ? 1.12 : 1 }],
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: isHi ? 'transparent' : 'rgba(150,150,150,0.12)',
                        }}>
                            {/* 骨架色图标：未选中深灰，选中白 */}
                            <Ionicons
                                name={item.icon}
                                size={20}
                                color={isHi ? '#FFFFFF' : ICON_COLOR}
                            />
                            <Text style={{
                                fontSize: 9, fontWeight: '500',
                                color: isHi ? '#FFFFFF' : ICON_COLOR,
                                marginTop: 2, letterSpacing: 0.3,
                            }}>{item.label}</Text>
                        </View>
                    </Animated.View>
                );
            })}
        </View>
    );
});
