/**
 * WhiteboardSubComponents.js — 白板画布辅助组件
 * 从 WhiteboardScreen.js 提取，减轻主文件体积。
 *
 * 包含：
 *   - GridLines: 网格线
 *   - LinkEndpoint: 连线端点可拖拽组件
 *   - RadialMenu: 径向菜单
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, PanResponder, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Svg, Defs, Pattern, Rect, Circle, Path, Polygon, Text as SvgText } from 'react-native-svg';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from '@shared/components/ui/Bounceable';
import { getFlatPillChrome } from '@shared/theme';
import { findWhiteboardCardAtPoint } from './whiteboardGeometry';
import {
    WHITEBOARD_CANVAS_SIZE,
    WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS,
    WHITEBOARD_GRID_TILE_SIZE,
} from './whiteboardCanvasConfig';

const DOT_SPACING = 24;   // 点间距
const DOT_RADIUS = 1.5;   // 点半径
const GRID_TILE_COUNT = Math.ceil(WHITEBOARD_CANVAS_SIZE / WHITEBOARD_GRID_TILE_SIZE);

const clampTileIndex = (value) => Math.min(GRID_TILE_COUNT - 1, Math.max(0, value));

const getVisibleGridTiles = (viewportBounds = WHITEBOARD_DEFAULT_VIEWPORT_BOUNDS) => {
    const startCol = clampTileIndex(
        Math.floor(viewportBounds.minX / WHITEBOARD_GRID_TILE_SIZE),
    );
    const startRow = clampTileIndex(
        Math.floor(viewportBounds.minY / WHITEBOARD_GRID_TILE_SIZE),
    );
    const endCol = clampTileIndex(
        Math.floor(Math.max(viewportBounds.maxX - 1, 0) / WHITEBOARD_GRID_TILE_SIZE),
    );
    const endRow = clampTileIndex(
        Math.floor(Math.max(viewportBounds.maxY - 1, 0) / WHITEBOARD_GRID_TILE_SIZE),
    );
    const tiles = [];

    for (let row = startRow; row <= endRow; row += 1) {
        for (let col = startCol; col <= endCol; col += 1) {
            const x = col * WHITEBOARD_GRID_TILE_SIZE;
            const y = row * WHITEBOARD_GRID_TILE_SIZE;

            tiles.push({
                key: `grid-tile-${col}-${row}`,
                patternId: `dotGrid-${col}-${row}`,
                x,
                y,
                width: Math.min(WHITEBOARD_GRID_TILE_SIZE, WHITEBOARD_CANVAS_SIZE - x),
                height: Math.min(WHITEBOARD_GRID_TILE_SIZE, WHITEBOARD_CANVAS_SIZE - y),
            });
        }
    }

    return tiles;
};

// ===== 点阵背景 =====
export const GridLines = React.memo(({ viewportBounds }) => {
    const tiles = useMemo(
        () => getVisibleGridTiles(viewportBounds),
        [viewportBounds],
    );

    return (
        <>
            {tiles.map((tile) => (
                <Svg
                    key={tile.key}
                    width={tile.width}
                    height={tile.height}
                    style={{
                        position: 'absolute',
                        left: tile.x,
                        top: tile.y,
                    }}
                    pointerEvents="none"
                >
                    <Defs>
                        <Pattern
                            id={tile.patternId}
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
                    <Rect
                        x="0"
                        y="0"
                        width={tile.width}
                        height={tile.height}
                        fill={`url(#${tile.patternId})`}
                    />
                </Svg>
            ))}
        </>
    );
});
GridLines.displayName = 'GridLines';

const PAD = 30; // SVG padding around path bounding box

// ===== 曲线辅助函数（仅在 SVG 本地坐标系使用）=====
function localCurvePath(x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const isH = Math.abs(dx) > Math.abs(dy);
    const off = Math.min(Math.max(Math.abs(isH ? dx : dy) * 0.4, 40), 200);
    let cx1, cy1, cx2, cy2;
    if (isH) { cx1 = x1 + (dx > 0 ? off : -off); cy1 = y1; cx2 = x2 - (dx > 0 ? off : -off); cy2 = y2; }
    else { cx1 = x1; cy1 = y1 + (dy > 0 ? off : -off); cx2 = x2; cy2 = y2 - (dy > 0 ? off : -off); }
    return { d: `M${x1},${y1} C${cx1},${cy1} ${cx2},${cy2} ${x2},${y2}`, cx2, cy2 };
}

function localArrow(x2, y2, cx2, cy2) {
    const tdx = x2 - cx2, tdy = y2 - cy2;
    const len = Math.hypot(tdx, tdy);
    if (len < 1) return '0,0 0,0 0,0';
    const size = 7, ux = tdx / len, uy = tdy / len, px = -uy, py = ux;
    return `${x2},${y2} ${x2 - ux * size + px * size * 0.5},${y2 - uy * size + py * size * 0.5} ${x2 - ux * size - px * size * 0.5},${y2 - uy * size - py * size * 0.5}`;
}

/**
 * LinkCurve — 单条连线，独立小 SVG（仅覆盖自身 bounding box）
 * React.memo：pts 不变时完全不重渲染
 */
export const LinkCurve = React.memo(({ cl }) => {
    const { pts, label, lineColor } = cl;
    if (!pts) return null;

    // bounding box（画布坐标系）
    const minX = Math.min(pts.x1, pts.x2) - PAD;
    const minY = Math.min(pts.y1, pts.y2) - PAD;
    const svgW = Math.abs(pts.x2 - pts.x1) + PAD * 2;
    const svgH = Math.abs(pts.y2 - pts.y1) + PAD * 2;

    // 转到 SVG 本地坐标
    const lx1 = pts.x1 - minX, ly1 = pts.y1 - minY;
    const lx2 = pts.x2 - minX, ly2 = pts.y2 - minY;
    const { d, cx2, cy2 } = localCurvePath(lx1, ly1, lx2, ly2);
    const arrow = localArrow(lx2, ly2, cx2, cy2);
    const midLx = (lx1 + lx2) / 2, midLy = (ly1 + ly2) / 2;
    const color = lineColor || '#8E9AAF';

    return (
        <Svg
            width={svgW}
            height={svgH}
            style={{ position: 'absolute', left: minX, top: minY, overflow: 'visible' }}
            pointerEvents="none"
        >
            <Path d={d} stroke={color + '50'} strokeWidth={2} fill="none" />
            <Polygon points={arrow} fill={color + '70'} />
            {label ? (
                <SvgText x={midLx} y={midLy - 6} textAnchor="middle" fontSize={11} fontWeight="600" fill={color}>
                    {label}
                </SvgText>
            ) : null}
        </Svg>
    );
}, (prev, next) => {
    // 仅当坐标或颜色变化时才重渲染
    const p = prev.cl, n = next.cl;
    return p.pts?.x1 === n.pts?.x1 && p.pts?.y1 === n.pts?.y1 &&
           p.pts?.x2 === n.pts?.x2 && p.pts?.y2 === n.pts?.y2 &&
           p.label === n.label && p.lineColor === n.lineColor;
});
LinkCurve.displayName = 'LinkCurve';

/**
 * TempLinkCurve — 拖拽创建连线时的预览虚线
 */
export const TempLinkCurve = ({ fromX, fromY, toX, toY }) => {
    const minX = Math.min(fromX, toX) - PAD;
    const minY = Math.min(fromY, toY) - PAD;
    const svgW = Math.abs(toX - fromX) + PAD * 2;
    const svgH = Math.abs(toY - fromY) + PAD * 2;
    const lx1 = fromX - minX, ly1 = fromY - minY;
    const lx2 = toX - minX, ly2 = toY - minY;
    const { d, cx2, cy2 } = localCurvePath(lx1, ly1, lx2, ly2);
    const arrow = localArrow(lx2, ly2, cx2, cy2);

    return (
        <Svg
            width={svgW}
            height={svgH}
            style={{ position: 'absolute', left: minX, top: minY, overflow: 'visible' }}
            pointerEvents="none"
        >
            <Path d={d} stroke="#6366F1" strokeWidth={1.5} strokeDasharray="6,4" fill="none" />
            <Polygon points={arrow} fill="#6366F1" />
        </Svg>
    );
};


// ===== 连线端点可拖拽组件 =====
export const LinkEndpoint = ({ x, y, link, end, cardPosMap, cardHeightMap, setScrollEnabled, setTempLine, tempLineRef, onReconnect, onDelete, zoomScaleRef }) => {
    const ac = useAdaptiveColors('thoughts');
    const posRef = useRef({ x, y });
    posRef.current = { x, y };

    const cbRef = useRef({ onReconnect, onDelete, setScrollEnabled, setTempLine, zoomScaleRef });
    cbRef.current = { onReconnect, onDelete, setScrollEnabled, setTempLine, zoomScaleRef };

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
                const z = cbRef.current.zoomScaleRef?.current || 1;
                const cur = { ...tempLineRef.current, toX: px + gs.dx / z, toY: py + gs.dy / z };
                tempLineRef.current = cur;
                cbRef.current.setTempLine({ ...cur });
            },
            onPanResponderRelease: (_, gs) => {
                const { x: px, y: py } = posRef.current;
                const z = cbRef.current.zoomScaleRef?.current || 1;
                const dropX = px + gs.dx / z, dropY = py + gs.dy / z;
                cbRef.current.setScrollEnabled?.(true);
                cbRef.current.setTempLine(null);
                tempLineRef.current = null;
                // 查找落点附近的卡片
                const lk = linkRef.current;
                const selfId = end === 'source' ? lk.source_id : lk.target_id;
                const found = findWhiteboardCardAtPoint({
                    x: dropX,
                    y: dropY,
                    cardPosMap,
                    cardHeightMap,
                    excludeId: selfId,
                });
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
        backgroundColor: '#007AFF',
        borderWidth: 2,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2, shadowRadius: 3,
    },
});

// ===== 径向菜单 =====
// 颜色准则：骨架层 #3C3C43，克制用色（color.md 铁律）
const ICON_COLOR = '#3C3C43';
const RADIAL_IDLE_BORDER = 'rgba(150,150,150,0.12)';

const RADIAL_RADIUS = 88;
const ITEM_SIZE = 52;
const RADIAL_SELECT_IN_MS = 150;
const RADIAL_SELECT_OUT_MS = 120;

const RadialMenuItem = React.memo(function RadialMenuItem({
    item,
    active,
    activeChrome,
    activeShadowLayers,
    cardBg,
    onSelect,
}) {
    const activeProgress = useRef(new Animated.Value(active ? 1 : 0)).current;
    const [shouldRenderActiveLayer, setShouldRenderActiveLayer] = useState(active);

    useEffect(() => {
        activeProgress.stopAnimation();

        if (active) {
            setShouldRenderActiveLayer(true);
            Animated.timing(activeProgress, {
                toValue: 1,
                duration: RADIAL_SELECT_IN_MS,
                useNativeDriver: false,
            }).start();
            return;
        }

        Animated.timing(activeProgress, {
            toValue: 0,
            duration: RADIAL_SELECT_OUT_MS,
            useNativeDriver: false,
        }).start(({ finished }) => {
            if (finished) setShouldRenderActiveLayer(false);
        });
    }, [active, activeProgress]);

    const renderContent = (color) => (
        <>
            <Ionicons
                name={item.icon}
                size={20}
                color={color}
            />
            <Text style={[
                radialStyles.label,
                { color },
            ]}>{item.label}</Text>
        </>
    );

    return (
        <Bounceable
            onPress={() => onSelect?.(item.key)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
            <View style={radialStyles.itemShell}>
                <View style={[
                    radialStyles.surface,
                    {
                        backgroundColor: cardBg,
                        borderColor: RADIAL_IDLE_BORDER,
                        borderTopColor: RADIAL_IDLE_BORDER,
                        borderBottomColor: RADIAL_IDLE_BORDER,
                    },
                ]}>
                    {renderContent(ICON_COLOR)}
                </View>
                {shouldRenderActiveLayer ? (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            radialStyles.activeLayer,
                            activeShadowLayers[0],
                            {
                                shadowOpacity: activeProgress.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0, activeShadowLayers[0]?.shadowOpacity || 0],
                                }),
                            },
                        ]}
                    >
                        <Animated.View
                            style={[
                                radialStyles.shadowNode,
                                activeShadowLayers[1],
                                {
                                    shadowOpacity: activeProgress.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0, activeShadowLayers[1]?.shadowOpacity || 0],
                                    }),
                                },
                            ]}
                        >
                            <Animated.View
                                style={[
                                    radialStyles.shadowNode,
                                    activeShadowLayers[2],
                                    {
                                        shadowOpacity: activeProgress.interpolate({
                                            inputRange: [0, 1],
                                            outputRange: [0, activeShadowLayers[2]?.shadowOpacity || 0],
                                        }),
                                    },
                                ]}
                            >
                                <Animated.View style={[
                                    radialStyles.surface,
                                    {
                                        opacity: activeProgress,
                                        backgroundColor: activeChrome.backgroundColor,
                                        borderColor: activeChrome.borderColor,
                                        borderTopColor: activeChrome.borderTopColor,
                                        borderBottomColor: activeChrome.borderBottomColor,
                                        shadowOpacity: 0,
                                        elevation: 0,
                                    },
                                ]}>
                                    {renderContent(activeChrome.textColor)}
                                </Animated.View>
                            </Animated.View>
                        </Animated.View>
                    </Animated.View>
                ) : null}
            </View>
        </Bounceable>
    );
});

export const RadialMenu = React.memo(({ x, y, anim, items = [], activeKey = null, onSelect, onDismiss }) => {
    const ac = useAdaptiveColors('thoughts');
    const activeChrome = useMemo(
        () => getFlatPillChrome({ isDark: ac.isDark, state: 'selected', tintColor: ICON_COLOR }),
        [ac.isDark],
    );
    const activeShadowLayers = activeChrome.shadowLayers || [];

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />
            {/* 中心涟漪圈 */}
            <Animated.View
                style={[{
                    position: 'absolute',
                    left: x - 20, top: y - 20,
                    width: 40, height: 40, borderRadius: 20,
                    backgroundColor: 'rgba(0,0,0,0.06)',
                }, { opacity: anim, transform: [{ scale: anim }] }]}
            />
            {items.map((item) => {
                const rad = (item.angle * Math.PI) / 180;
                const tx = Math.cos(rad) * RADIAL_RADIUS;
                const ty = Math.sin(rad) * RADIAL_RADIUS;
                const active = item.key === activeKey;
                const scaleIn = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
                const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, tx] });
                const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, ty] });
                return (
                    <Animated.View
                        key={item.key}
                        style={[{
                            position: 'absolute',
                            left: x - ITEM_SIZE / 2, top: y - ITEM_SIZE / 2,
                            width: ITEM_SIZE, height: ITEM_SIZE,
                            zIndex: 2,
                        }, {
                            opacity: anim,
                            transform: [
                                { translateX },
                                { translateY },
                                { scale: scaleIn },
                            ],
                        }]}
                    >
                        <RadialMenuItem
                            item={item}
                            active={active}
                            activeChrome={activeChrome}
                            activeShadowLayers={activeShadowLayers}
                            cardBg={ac.cardBg}
                            onSelect={onSelect}
                        />
                    </Animated.View>
                );
            })}
        </View>
    );
});
RadialMenu.displayName = 'RadialMenu';

const radialStyles = StyleSheet.create({
    itemShell: {
        position: 'relative',
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderRadius: ITEM_SIZE / 2,
        borderCurve: 'continuous',
    },
    activeLayer: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderRadius: ITEM_SIZE / 2,
        borderCurve: 'continuous',
    },
    shadowNode: {
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderRadius: ITEM_SIZE / 2,
        borderCurve: 'continuous',
    },
    surface: {
        width: ITEM_SIZE,
        height: ITEM_SIZE,
        borderRadius: ITEM_SIZE / 2,
        borderCurve: 'continuous',
        borderWidth: StyleSheet.hairlineWidth,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#1C1C1E',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.09,
        shadowRadius: 8,
        elevation: 8,
    },
    label: {
        fontSize: 9,
        fontWeight: '500',
        marginTop: 2,
        letterSpacing: 0,
    },
});
