/**
 * WhiteboardSubComponents.js — 白板画布辅助组件
 * 从 WhiteboardScreen.js 提取，减轻主文件体积。
 *
 * 包含：
 *   - GridLines: 网格线
 *   - LinkEndpoint: 连线端点可拖拽组件
 *   - RadialMenu: 径向菜单
 */

import React, { useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { CARD_W } from './cards/WhiteboardCard';

const CANVAS_SIZE = 3000;
const GRID_SPACING = 50;

// ===== 网格线 =====
export const GridLines = React.memo(() => {
    // useMemo 避免每次调用都创建 120 个 View 元素
    const lines = useMemo(() => {
        const result = [];
        for (let i = 0; i < CANVAS_SIZE; i += GRID_SPACING) {
            result.push(<View key={`h${i}`} style={[gStyles.gridH, { top: i }]} />);
            result.push(<View key={`v${i}`} style={[gStyles.gridV, { left: i }]} />);
        }
        return result;
    }, []);
    return <View style={StyleSheet.absoluteFill} pointerEvents="none">{lines}</View>;
});

// 网格线共享样式（避免 120 个内联对象）
const gStyles = StyleSheet.create({
    gridH: {
        position: 'absolute', left: 0, width: CANVAS_SIZE,
        height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(99,102,241,0.03)',
    },
    gridV: {
        position: 'absolute', top: 0, height: CANVAS_SIZE,
        width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(99,102,241,0.03)',
    },
});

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
const RADIAL_ITEMS = [
    { icon: 'add-circle', label: '新建卡片', angle: -90, key: 'card' },
    { icon: 'document-text', label: '新建便签', angle: -18, key: 'note' },
    { icon: 'image', label: '添加照片', angle: 54, key: 'photo' },
    { icon: 'camera', label: '拍照', angle: 126, key: 'camera' },
    { icon: 'search', label: '导入卡片', angle: 198, key: 'import' },
];
const RADIAL_RADIUS = 72;
const ITEM_SIZE = 52;

export const RadialMenu = React.memo(({ x, y, anim, highlightedKey }) => {
    const ac = useAdaptiveColors('thoughts');
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Animated.View
                style={[{
                    position: 'absolute',
                    left: x - 18, top: y - 18,
                    width: 36, height: 36, borderRadius: 18,
                    backgroundColor: 'rgba(99,102,241,0.15)',
                }, { opacity: anim, transform: [{ scale: anim }] }]}
            />
            {RADIAL_ITEMS.map((item) => {
                const rad = (item.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * RADIAL_RADIUS;
                const ty = Math.sin(rad) * RADIAL_RADIUS;
                const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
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
                            transform: [{ translateX }, { translateY }, { scale }],
                        }]}
                    >
                        <View style={{
                            width: ITEM_SIZE, height: ITEM_SIZE,
                            borderRadius: ITEM_SIZE / 2,
                            backgroundColor: isHi ? '#6366F1' : ac.cardBg,
                            alignItems: 'center', justifyContent: 'center',
                            shadowColor: ac.shadow,
                            shadowOffset: { width: 0, height: 4 },
                            shadowOpacity: isHi ? 0.4 : 0.2,
                            shadowRadius: isHi ? 16 : 12,
                            elevation: 8,
                            transform: [{ scale: isHi ? 1.15 : 1 }],
                        }}>
                            <Ionicons name={item.icon} size={22} color={isHi ? ac.cardBg : '#6366F1'} />
                            <Text style={{
                                fontSize: 9, fontWeight: '600',
                                color: isHi ? ac.cardBg : '#6366F1',
                                marginTop: 2, letterSpacing: 0.2,
                            }}>{item.label}</Text>
                        </View>
                    </Animated.View>
                );
            })}
        </View>
    );
});
