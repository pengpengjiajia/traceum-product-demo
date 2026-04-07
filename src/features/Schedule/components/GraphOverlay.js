/**
 * GraphOverlay — 下拉呼出的全屏关系图谱覆盖层
 *
 * ⚠️ 跟手交互核心组件，勿修改以下行为（见 _agents/workflows/gesture-principles.md）：
 * - peekAnim.interpolate 驱动 translateY（跟手定位）
 * - visible && <GraphView> 条件渲染（防 WebView 拦截触摸）
 * - pointerEvents={visible ? 'auto' : 'none'}
 * - useNativeDriver: false（因为 DaseinView 用 setValue）
 *
 * 时间轴功能：
 * - GraphTimeline 嵌入顶部（可折叠），useMemo 内存实时过滤
 */

import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
    View, StyleSheet,
    Animated, Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import GraphView from '@shared/components/charts/GraphView';
import GraphTimeline from '@shared/components/charts/GraphTimeline';
import { WallpaperContext } from '@shared/context/WallpaperContext';
import { getGraphTimeRange } from '@shared/database';
import Bounceable from '@shared/components/ui/Bounceable';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const GraphOverlay = ({
    visible,
    peekAnim,
    onClose,
    graphData: initialGraphData = { nodes: [], links: [] },
    onNodePress,
}) => {
    const insets = useSafeAreaInsets();
    const ctx = useContext(WallpaperContext);
    const graphWallpaperUri = ctx?.graphWallpaperUri;
    const glassIntensity = ctx?.glassIntensity ?? 75;

    // ═══ 时间轴状态 ═══
    const [timeRange, setTimeRange] = useState({ minTime: 0, maxTime: 0 });
    const [rangeStart, setRangeStart] = useState(0);
    const [rangeEnd, setRangeEnd] = useState(0);
    const [timelineReady, setTimelineReady] = useState(false);

    // 当 visible 变为 true 时加载时间范围
    useEffect(() => {
        if (!visible) {
            setTimelineReady(false);
            return;
        }
        let cancelled = false;
        (async () => {
            const range = await getGraphTimeRange();
            if (cancelled) return;
            setTimeRange(range);
            setRangeStart(range.minTime);
            setRangeEnd(range.maxTime);
            setTimelineReady(true);
        })();
        return () => { cancelled = true; };
    }, [visible]);

    // ★ 内存实时过滤 — 每次 rangeStart/rangeEnd 变化，useMemo 即时重算
    const isFullRange = !timelineReady ||
        ((rangeStart - timeRange.minTime) < 86400000 && (timeRange.maxTime - rangeEnd) < 86400000);

    const displayData = useMemo(() => {
        if (isFullRange) return initialGraphData;

        // 过滤节点：保留 created_at 在范围内的 + 没有 created_at 的（兼容旧数据）
        // 新增跨越时间维度的实体生命周期支持：当时间轴游标 rangeEnd 超过了实体的 ended_at (告别/迭代瞬间)，旧实体优雅谢幕。
        const filteredNodes = initialGraphData.nodes.filter(n => {
            // 如果节点已告别/迭代，且当前浏览的时间窗口末行 *严格大于* 它的消亡时刻，说明它在当前的"历史截图"中不该存在了。
            if (n.ended_at && rangeEnd > n.ended_at) {
                return false;
            }
            if (!n.created_at) return true; // 无时间戳 → 始终显示
            return n.created_at >= rangeStart && n.created_at <= rangeEnd;
        });

        // 过滤链接：保留两端都在过滤节点集中的
        const nodeIdSet = new Set(filteredNodes.map(n => String(n.id)));
        const filteredLinks = initialGraphData.links.filter(l => {
            const src = typeof l.source === 'object' ? l.source.id : l.source;
            const tgt = typeof l.target === 'object' ? l.target.id : l.target;
            return nodeIdSet.has(String(src)) && nodeIdSet.has(String(tgt));
        });

        return { nodes: filteredNodes, links: filteredLinks };
    }, [initialGraphData, rangeStart, rangeEnd, isFullRange]);

    const handleRangeChange = useCallback((start, end) => {
        setRangeStart(start);
        setRangeEnd(end);
    }, []);

    // 不可见且 peekAnim 为 0 时不渲染
    const handleClose = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClose?.();
    };

    return (
        <Animated.View
            style={[
                s.overlay,
                {
                    top: -insets.top,
                    bottom: 0,
                    left: 0,
                    right: 0,
                    transform: [{
                        translateY: peekAnim.interpolate({
                            inputRange: [0, SCREEN_HEIGHT],
                            outputRange: [-SCREEN_HEIGHT, 0],
                            extrapolate: 'clamp',
                        }),
                    }],
                },
            ]}
            pointerEvents={visible ? 'auto' : 'none'}
        >
            {/* 默认背景：确保下拉预览时可见 */}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: '#F7F8FC' }]} />
            {/* 壁纸背景层 */}
            {graphWallpaperUri && (
                <>
                    <Image
                        source={graphWallpaperUri}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                    />
                    <BlurView
                        intensity={glassIntensity}
                        tint="light"
                        style={StyleSheet.absoluteFill}
                    />
                </>
            )}

            {/* 图谱填满整个屏幕 — 仅 visible 时渲染，避免 WebView 拦截触摸 */}
            <View style={{ flex: 1 }}>
                {visible && (
                    <GraphView
                        nodes={displayData.nodes}
                        links={displayData.links}
                        onNodePress={onNodePress}
                        transparentBg={!!graphWallpaperUri}
                    />
                )}
            </View>

            {/* ═══ 时间轴 ═══ */}
            {visible && timelineReady && timeRange.maxTime > timeRange.minTime && (
                <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0 }}>
                    <GraphTimeline
                        minTime={timeRange.minTime}
                        maxTime={timeRange.maxTime}
                        startTime={rangeStart}
                        endTime={rangeEnd}
                        onRangeChange={handleRangeChange}
                        visible={visible}
                    />
                </View>
            )}

            {/* 浮动关闭按钮 */}
            {visible && (
                <View style={[s.closeBtnWrap, { top: insets.top + 36, right: 16 }]} pointerEvents="box-none">
                    <Bounceable onPress={handleClose} style={s.closeBtn}>
                        <Ionicons name="chevron-up" size={18} color="#6B7280" />
                    </Bounceable>
                </View>
            )}
        </Animated.View>
    );
};

const s = StyleSheet.create({
    overlay: {
        position: 'absolute',
        zIndex: 100,
    },
    closeBtnWrap: {
        position: 'absolute',
    },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 20,
        backgroundColor: 'rgba(237, 237, 239, 0.85)',
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default React.memo(GraphOverlay);

