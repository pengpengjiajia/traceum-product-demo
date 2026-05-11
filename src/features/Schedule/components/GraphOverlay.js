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

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    View, StyleSheet,
    Animated, Dimensions,
    BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import GraphView from '@shared/components/charts/GraphView';
import GraphTimeline from '@shared/components/charts/GraphTimeline';
import { getGraphData, getGraphTimeRange } from '@shared/database';
import GlassIconButton from '@shared/components/ui/GlassAddButton';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import { GLASS_CONTROL } from '@shared/theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const COLLAPSED_TIMELINE_DASH_CENTER_OFFSET = 24;
const CLOSE_BUTTON_TOP_OFFSET = COLLAPSED_TIMELINE_DASH_CENTER_OFFSET - GLASS_CONTROL.size / 2;
const CLOSE_BUTTON_Z_INDEX = 90;
const GRAPH_TIME_MIN_VALID_MS = Date.UTC(2000, 0, 1);
const GRAPH_TIME_SECONDS_UPPER_BOUND = 10000000000;

const toTimestamp = (value) => {
    if (value == null || value === '') return null;
    const numeric = Number(value);
    let time = Number.isFinite(numeric) ? numeric : new Date(value).getTime();
    if (!Number.isFinite(time) || time <= 0) return null;
    if (time < GRAPH_TIME_SECONDS_UPPER_BOUND) time *= 1000;
    return time < GRAPH_TIME_MIN_VALID_MS ? null : time;
};

const getLatestGraphTime = (graphData) => {
    let latest = null;
    graphData.nodes?.forEach((node) => {
        [node.created_at, node.ended_at].forEach((value) => {
            const timestamp = toTimestamp(value);
            if (timestamp != null && (latest == null || timestamp > latest)) latest = timestamp;
        });
    });
    graphData.links?.forEach((link) => {
        const timestamp = toTimestamp(link.created_at || link.createdAt);
        if (timestamp != null && (latest == null || timestamp > latest)) latest = timestamp;
    });
    return latest ?? Date.now();
};

const GraphOverlay = ({
    visible,
    peekAnim,
    onClose,
    graphData: initialGraphData = { nodes: [], links: [] },
    onNodePress,
}) => {
    const insets = useSafeAreaInsets();
    const ac = useAdaptiveColors();

    // ═══ 时间轴状态 ═══
    const [timeRange, setTimeRange] = useState({ minTime: 0, maxTime: 0 });
    const [rangeStart, setRangeStart] = useState(0);
    const [rangeEnd, setRangeEnd] = useState(0);
    const [timelineReady, setTimelineReady] = useState(false);
    const [hasUserAdjustedRange, setHasUserAdjustedRange] = useState(false);
    const [fallbackGraphData, setFallbackGraphData] = useState(null);
    const graphData = initialGraphData.nodes.length > 0
        ? initialGraphData
        : fallbackGraphData || initialGraphData;

    // 当 visible 变为 true 时加载时间范围
    useEffect(() => {
        if (!visible) {
            setTimelineReady(false);
            setHasUserAdjustedRange(false);
            setFallbackGraphData(null);
            return;
        }
        let cancelled = false;
        (async () => {
            const range = await getGraphTimeRange();
            if (cancelled) return;
            setTimeRange(range);
            setRangeStart(range.minTime);
            setRangeEnd(range.maxTime);
            setHasUserAdjustedRange(false);
            setTimelineReady(true);
        })();
        return () => { cancelled = true; };
    }, [visible]);

    useEffect(() => {
        if (!visible || initialGraphData.nodes.length > 0) {
            return undefined;
        }

        let cancelled = false;
        (async () => {
            try {
                const nextGraphData = await getGraphData();
                if (cancelled || !nextGraphData?.nodes?.length) return;
                setFallbackGraphData(nextGraphData);
            } catch (error) {
                console.error('GraphOverlay fallback graph load failed:', error);
            }
        })();
        return () => { cancelled = true; };
    }, [initialGraphData.nodes.length, visible]);

    // ★ 内存实时过滤 — 按时间窗口过滤，右端点作为生命周期快照时间
    const displayData = useMemo(() => {
        const snapshotTime = timelineReady && rangeEnd
            ? rangeEnd
            : getLatestGraphTime(graphData);
        const windowStart = timelineReady && rangeStart ? rangeStart : null;

        // 过滤节点：保留在窗口内出现，并在 snapshotTime 这个时间点仍然存在的节点。
        // 告别后的旧物有 ended_at；时间点越过 ended_at 后，旧物从当前图谱谢幕。
        const filteredNodes = graphData.nodes.filter(n => {
            const createdAt = toTimestamp(n.created_at);
            const endedAt = toTimestamp(n.ended_at);
            if (endedAt != null && snapshotTime >= endedAt) {
                return false;
            }
            if (createdAt == null) return true; // 无时间戳 → 兼容旧数据，始终显示
            if (createdAt > snapshotTime) return false;
            return windowStart == null || createdAt >= windowStart;
        });

        // 过滤链接：保留两端都在窗口中、且关系在当前时间窗口内已经发生的链接
        const nodeIdSet = new Set(filteredNodes.map(n => String(n.id)));
        const filteredLinks = graphData.links.filter(l => {
            const src = typeof l.source === 'object' ? l.source.id : l.source;
            const tgt = typeof l.target === 'object' ? l.target.id : l.target;
            if (!nodeIdSet.has(String(src)) || !nodeIdSet.has(String(tgt))) {
                return false;
            }
            const linkCreatedAt = toTimestamp(l.created_at || l.createdAt);
            if (linkCreatedAt == null) return true;
            if (linkCreatedAt > snapshotTime) return false;
            return windowStart == null || linkCreatedAt >= windowStart;
        });

        if (
            !hasUserAdjustedRange
            && graphData.nodes.length > 0
            && filteredNodes.length === 0
        ) {
            return graphData;
        }

        return { nodes: filteredNodes, links: filteredLinks };
    }, [graphData, hasUserAdjustedRange, rangeEnd, rangeStart, timelineReady]);

    const handleRangeChange = useCallback((start, end) => {
        setHasUserAdjustedRange(true);
        setRangeStart(start);
        setRangeEnd(end);
    }, []);

    // 不可见且 peekAnim 为 0 时不渲染
    const handleClose = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onClose?.();
    };

    // ── Android 系统返回键/侧滑返回 → 关闭图谱 ──
    useEffect(() => {
        if (!visible) return undefined;
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            handleClose();
            return true; // 阻止默认行为（退出 app）
        });
        return () => sub.remove();
    }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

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
            <View style={[StyleSheet.absoluteFill, { backgroundColor: ac.pageBg }]} />

            {/* 图谱填满整个屏幕 — 仅 visible 时渲染，避免 WebView 拦截触摸 */}
            <View style={{ flex: 1 }}>
                {visible && (
                    <GraphView
                        nodes={displayData.nodes}
                        links={displayData.links}
                        onNodePress={onNodePress}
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
                <View
                    style={[
                        s.closeBtnWrap,
                        {
                            top: insets.top + CLOSE_BUTTON_TOP_OFFSET,
                            right: 16,
                            zIndex: CLOSE_BUTTON_Z_INDEX,
                            elevation: CLOSE_BUTTON_Z_INDEX,
                        },
                    ]}
                    pointerEvents="box-none"
                >
                    <GlassIconButton
                        onPress={handleClose}
                        icon="chevron-up"
                        iconColor="#6B7280"
                        iconSize={18}
                        hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
                    />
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
});

export default React.memo(GraphOverlay);
