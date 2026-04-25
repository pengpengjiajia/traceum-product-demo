/**
 * useOverlayGesture.js — 图谱/设置覆盖层手势系统
 * 从 DaseinView.js 提取，减轻主文件 ~480 行
 *
 * 职责：
 *   - 顶部下拉 → 关系图谱 (Graph)
 *   - 底部上滑 → 设置 (Settings)
 *   - 跨平台跟手（PanResponder + iOS bounce 兼容）
 *   - 阈值振动 + 松手决策 + 弹簧动画
 *
 * ⚠️ 手势交互详见 gesture-principles.md，勿随意修改阈值和动画参数
 */

import { useState, useCallback, useMemo, useRef } from 'react';
import { Animated, PanResponder, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { prefersScrollViewDrivenOverlayPull } from "@shared/platform/platformCapabilities";
import {
    getItem,
    getPlanById,
    getStageById,
    getThought,
    updateItem as updateItemDB,
} from '@shared/database';

const GRAPH_THRESHOLD = 120;     // ⚠️ 勿改
const SETTINGS_THRESHOLD = 120;  // ⚠️ 勿改

export default function useOverlayGesture({ plans, onOpenPlanDetail, tabBarVis, onScrollLock, navigation }) {
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');

    // ★ 包装 onScrollLock：同时同步 ref 供 pullDownPan 捕获检查
    const scrollLockedByChildRef = useRef(false);
    const wrappedScrollLock = useCallback((locked) => {
        scrollLockedByChildRef.current = locked;
        onScrollLock?.(locked);
    }, [onScrollLock]);

    // ── 图谱 overlay 状态 ──
    const [graphOpen, setGraphOpen] = useState(false);
    const graphTrackAnim = useRef(new Animated.Value(0)).current;
    const graphSpringAnim = useRef(new Animated.Value(0)).current;
    const graphPeekAnim = useRef(Animated.add(graphTrackAnim, graphSpringAnim)).current;
    const graphTrackValue = useRef(0);
    const graphHinted = useRef(false);
    const graphAnimating = useRef(false);

    // ── 设置 overlay 状态 ──
    const [settingsOpen, setSettingsOpen] = useState(false);
    const settingsTrackAnim = useRef(new Animated.Value(0)).current;
    const settingsSpringAnim = useRef(new Animated.Value(0)).current;
    const settingsPeekAnim = useRef(Animated.add(settingsTrackAnim, settingsSpringAnim)).current;
    const settingsTrackValue = useRef(0);
    const settingsHinted = useRef(false);
    const settingsAnimating = useRef(false);

    // ── 共享 refs ──
    const contentSizeRef = useRef(0);
    const lastDirection = useRef('none');
    const layoutHeightRef = useRef(0);
    const scrollOffsetY = useRef(0);
    const pullDownActive = useRef(false);

    const handleScrollLayout = useCallback((e) => {
        layoutHeightRef.current = e.nativeEvent.layout.height;
    }, []);

    const handleScrollContentSizeChange = useCallback((_width, height) => {
        contentSizeRef.current = height;
    }, []);

    // Ref-Sync（PanResponder 闭包需要最新值）
    const graphOpenRef = useRef(graphOpen);
    graphOpenRef.current = graphOpen;
    const settingsOpenRef = useRef(settingsOpen);
    settingsOpenRef.current = settingsOpen;

    // ── 关闭图谱 ──
    const handleCloseGraph = useCallback(() => {
        setGraphOpen(false);
        tabBarVis?.show();
        graphTrackAnim.setValue(0);
        graphTrackValue.current = 0;
        Animated.spring(graphSpringAnim, {
            toValue: 0, useNativeDriver: false, speed: 12, bounciness: 0,
        }).start(() => { lastDirection.current = 'none'; });
    }, [graphSpringAnim, graphTrackAnim, tabBarVis]);

    const handleGraphNodePress = useCallback((node) => {
        // 先关闭图谱
        setGraphOpen(false);
        tabBarVis?.show();
        graphTrackAnim.setValue(0);
        graphTrackValue.current = 0;
        Animated.spring(graphSpringAnim, {
            toValue: 0, useNativeDriver: false, speed: 12, bounciness: 0,
        }).start(() => { lastDirection.current = 'none'; });

        const nodeType = node.type;
        const nodeId = String(node.id);

        if (nodeType === 'thought' || nodeType === 'diary') {
            // 想法/日记 → 从 DB 获取完整数据后跳转 BioDetail
            (async () => {
                try {
                    const row = await getThought(nodeId);
                    const bioItem = row
                        ? { ...row, type: row.type || nodeType }
                        : { id: nodeId, title: node.title, type: nodeType };
                    navigation?.navigate('BioDetail', {
                        bioItem,
                        onSave: null,
                        onDelete: null,
                    });
                } catch (_error) {
                    // fallback: 用图谱节点数据直接跳
                    navigation?.navigate('BioDetail', {
                        bioItem: { id: nodeId, title: node.title, type: nodeType },
                        onSave: null,
                        onDelete: null,
                    });
                }
            })();
        } else if (nodeType === 'item') {
            // 实体 → 从 DB 获取完整数据后跳转 AddItem
            (async () => {
                try {
                    // 尝试字符串 ID 和数字 ID（兼容不同存储格式）
                    let fullItem = await getItem(nodeId);
                    if (!fullItem && !isNaN(nodeId)) {
                        fullItem = await getItem(Number(nodeId));
                    }
                    if (fullItem && fullItem.title) {
                        navigation?.navigate('AddItem', {
                            item: fullItem,
                            categoryTitle: '实体详情',
                            onSave: async (updatedItem) => {
                                try {
                                    await updateItemDB(updatedItem);
                                } catch (e) {
                                    console.error('[GraphNodePress] updateItem failed:', e);
                                }
                                return updatedItem.id;
                            },
                        });
                    }
                } catch (e) {
                    console.error('[GraphNodePress] getItem failed:', e);
                }
            })();
        } else if (nodeType === 'habit' || nodeType === 'goal' || nodeType === 'project') {
            // 规划 → 无论是否在当前列表，直接从 DB 拿完整记录并跳转
            (async () => {
                try {
                    const planRow = await getPlanById(nodeId);
                    if (planRow) {
                        onOpenPlanDetail?.(planRow, planRow.type);
                    } else {
                        // fallback 尝试从传入的 plans 中找（理论上不需要，但保留兼容）
                        const plan = plans.find(p => String(p.id) === nodeId);
                        if (plan) onOpenPlanDetail?.(plan, plan.type);
                    }
                } catch (e) {
                    console.error('[GraphNodePress] get plan failed:', e);
                }
            })();
        } else if (nodeType === 'stage') {
            // 阶段 → 从 DB 找到 stage，再找对应的 parent_id(plan) 并跳转
            (async () => {
                try {
                    const stageRow = await getStageById(nodeId);
                    const planIdToFind = stageRow ? stageRow.plan_id : node.parent_id;
                    if (planIdToFind) {
                        const parentPlan = await getPlanById(planIdToFind);
                        if (parentPlan) {
                            onOpenPlanDetail?.(parentPlan, parentPlan.type);
                        }
                    }
                } catch (e) {
                    console.error('[GraphNodePress] get stage/plan failed:', e);
                }
            })();
        } else if (nodeType === 'category') {
            // 分类 → 跳转到对应的 Whiteboard
            (async () => {
                try {
                    const { getOrCreateCategoryBoard, getOrCreateUncategorizedBoard } = require('@shared/database');
                    
                    if (nodeId === '__all__' || nodeId === '__uncategorized__') {
                        const board = await getOrCreateUncategorizedBoard();
                        if (board) navigation?.navigate({ name: 'Whiteboard', params: { board, categoryId: '__uncategorized__' }, key: `wb_uncategorized` });
                    } else {
                        const board = await getOrCreateCategoryBoard(nodeId, node.title);
                        if (board) navigation?.navigate({ name: 'Whiteboard', params: { board, categoryId: nodeId }, key: `wb_${nodeId}` });
                    }
                } catch (e) {
                    console.error('[GraphNodePress] get category board failed:', e);
                }
            })();
        }
    }, [graphSpringAnim, graphTrackAnim, plans, onOpenPlanDetail, tabBarVis, navigation]);

    // ── 关闭设置 ──
    const handleCloseSettings = useCallback(() => {
        setSettingsOpen(false);
        tabBarVis?.show();
        settingsTrackAnim.setValue(0);
        settingsTrackValue.current = 0;
        Animated.spring(settingsSpringAnim, {
            toValue: 0, useNativeDriver: false, speed: 12, bounciness: 0,
        }).start(() => { lastDirection.current = 'none'; });
    }, [settingsSpringAnim, settingsTrackAnim, tabBarVis]);

    // ── 跨平台下拉 PanResponder ──
    const pullDownPan = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_, gs) => {
            // ★ iOS 使用 ScrollView 原生 bounce 驱动图谱跟手（与设置页面一致）
            //   PanResponder 捕获会杀掉 bounce，导致跟手失效
            if (prefersScrollViewDrivenOverlayPull) return false;
            if (graphOpenRef.current || settingsOpenRef.current) return false;
            if (graphAnimating.current || settingsAnimating.current) return false;
            const bottomDistance =
                contentSizeRef.current - layoutHeightRef.current - scrollOffsetY.current;
            const hasScrollMetrics = layoutHeightRef.current > 0 && contentSizeRef.current > 0;
            const isNearTop = scrollOffsetY.current <= 1;
            const isNearBottom = hasScrollMetrics && bottomDistance <= 1;
            const isPullingDownFromTop =
                isNearTop && gs.dy > 10 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.2;
            const isPullingUpFromBottom =
                isNearBottom && gs.dy < -10 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.2;
            // ★ 子组件正在使用手势(如指针拖拽)时，不抢夺
            if (scrollLockedByChildRef.current) return false;
            return isPullingDownFromTop || isPullingUpFromBottom;
        },
        onPanResponderGrant: () => {
            pullDownActive.current = true;
            onScrollLock?.(true);
        },
        onPanResponderMove: (_, gs) => {
            const bottomDistance =
                contentSizeRef.current - layoutHeightRef.current - scrollOffsetY.current;
            const hasScrollMetrics = layoutHeightRef.current > 0 && contentSizeRef.current > 0;
            const isAtBottom = hasScrollMetrics && bottomDistance <= 1;

            if (gs.dy < 0 && isAtBottom) {
                const v = Math.max(0, -gs.dy);
                if (lastDirection.current !== 'settings') {
                    graphTrackAnim.setValue(0);
                    graphTrackValue.current = 0;
                    graphHinted.current = false;
                }
                settingsTrackAnim.setValue(v);
                settingsTrackValue.current = v;
                if (v > SETTINGS_THRESHOLD && !settingsHinted.current) {
                    settingsHinted.current = true;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                }
                if (v <= SETTINGS_THRESHOLD) settingsHinted.current = false;
                lastDirection.current = 'settings';
                return;
            }

            const v = Math.max(0, gs.dy);
            if (lastDirection.current !== 'graph') {
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsHinted.current = false;
            }
            graphTrackAnim.setValue(v);
            graphTrackValue.current = v;
            if (v > GRAPH_THRESHOLD && !graphHinted.current) {
                graphHinted.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            }
            if (v <= GRAPH_THRESHOLD) graphHinted.current = false;
            lastDirection.current = 'graph';
        },
        onPanResponderRelease: (_, gs) => {
            pullDownActive.current = false;
            onScrollLock?.(false);

            if (lastDirection.current === 'settings') {
                const shouldOpenSettings = -gs.dy > SETTINGS_THRESHOLD || -gs.vy > 1.5;
                if (shouldOpenSettings) {
                    settingsAnimating.current = true;
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    setSettingsOpen(true);
                    tabBarVis?.hide();
                    const currentVal = settingsTrackValue.current;
                    settingsTrackAnim.setValue(0);
                    settingsTrackValue.current = 0;
                    settingsSpringAnim.setValue(currentVal);
                    Animated.spring(settingsSpringAnim, {
                        toValue: SCREEN_HEIGHT,
                        useNativeDriver: false,
                        speed: 10, bounciness: 4,
                    }).start(() => { settingsAnimating.current = false; lastDirection.current = 'none'; });
                } else {
                    settingsAnimating.current = true;
                    const bounceVal = settingsTrackValue.current;
                    settingsTrackAnim.setValue(0);
                    settingsTrackValue.current = 0;
                    settingsSpringAnim.setValue(bounceVal);
                    Animated.spring(settingsSpringAnim, {
                        toValue: 0,
                        useNativeDriver: false,
                        speed: 20, bounciness: 0,
                    }).start(() => { settingsAnimating.current = false; lastDirection.current = 'none'; });
                }
                settingsHinted.current = false;
                graphHinted.current = false;
                return;
            }

            if (gs.dy > GRAPH_THRESHOLD || gs.vy > 1.5) {
                graphAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setGraphOpen(true);
                tabBarVis?.hide();
                const currentVal = graphTrackValue.current;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(currentVal);
                Animated.spring(graphSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: false,
                    speed: 10, bounciness: 4,
                }).start(() => { graphAnimating.current = false; });
            } else {
                graphAnimating.current = true;
                const bounceVal = graphTrackValue.current;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(bounceVal);
                Animated.spring(graphSpringAnim, {
                    toValue: 0,
                    useNativeDriver: false,
                    speed: 20, bounciness: 0,
                }).start(() => { graphAnimating.current = false; lastDirection.current = 'none'; });
            }
            graphHinted.current = false;
        },
        onPanResponderTerminate: () => {
            pullDownActive.current = false;
            onScrollLock?.(false);
            settingsHinted.current = false;
            graphHinted.current = false;
            lastDirection.current = 'none';
        },
    }), [SCREEN_HEIGHT, graphSpringAnim, graphTrackAnim, onScrollLock, settingsSpringAnim, settingsTrackAnim, tabBarVis]);

    // ── ScrollView 跟手处理 ──
    const handleScroll = useCallback((e) => {
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const offsetY = contentOffset.y;
        scrollOffsetY.current = offsetY;
        contentSizeRef.current = contentSize.height;
        layoutHeightRef.current = layoutMeasurement.height;

        if (graphOpen || graphAnimating.current || settingsOpen || settingsAnimating.current) return;
        if (pullDownActive.current) return;
        // ★ 子组件正在拖拽（如时间指针）时，忽略 scroll 事件，防止误触设置页
        if (scrollLockedByChildRef.current) return;

        // ★ 同步 scrollLocked 状态（子组件通过 onScrollLock 设置 scrollEnabled=false）
        // 此处不能直接读 scrollEnabled state（闭包问题），通过 scroll 事件间接判断

        // iOS bounce 兼容：offsetY < 0 时驱动图谱跟手
        if (offsetY < 0) {
            const v = Math.abs(offsetY);
            graphTrackAnim.setValue(v);
            graphTrackValue.current = v;
            if (v > GRAPH_THRESHOLD && !graphHinted.current) {
                graphHinted.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            }
            if (v <= GRAPH_THRESHOLD) graphHinted.current = false;
            if (lastDirection.current !== 'graph') {
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsHinted.current = false;
                lastDirection.current = 'graph';
            }
        }
        // 上滑越过底部 → 设置
        else {
            if (lastDirection.current !== 'settings' && lastDirection.current !== 'none') {
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphHinted.current = false;
            }
            const bottomOverScroll = offsetY + layoutMeasurement.height - contentSize.height;
            if (bottomOverScroll > 0) {
                lastDirection.current = 'settings';
                settingsTrackAnim.setValue(bottomOverScroll);
                settingsTrackValue.current = bottomOverScroll;
                if (bottomOverScroll > SETTINGS_THRESHOLD && !settingsHinted.current) {
                    settingsHinted.current = true;
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                }
                if (bottomOverScroll <= SETTINGS_THRESHOLD) settingsHinted.current = false;
            } else {
                if (lastDirection.current === 'settings') {
                    settingsTrackAnim.setValue(0);
                    settingsTrackValue.current = 0;
                    settingsHinted.current = false;
                }
                lastDirection.current = 'none';
            }
        }
    }, [graphOpen, graphTrackAnim, settingsOpen, settingsTrackAnim]);

    // ── 松手决策（仅 iOS bounce + 设置上滑）──
    const handleScrollEndDrag = useCallback((e) => {
        // ★ 子组件正在拖拽时，不做松手决策
        if (scrollLockedByChildRef.current) return;
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const offsetY = contentOffset.y;

        // iOS bounce 下拉 → 图谱决策
        if (!graphOpen && offsetY < 0) {
            if (offsetY < -GRAPH_THRESHOLD) {
                graphAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setGraphOpen(true);
                tabBarVis?.hide();
                const currentVal = graphTrackValue.current;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(currentVal);
                Animated.spring(graphSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: false,
                    speed: 10, bounciness: 4,
                }).start(() => { graphAnimating.current = false; });
            } else {
                graphAnimating.current = true;
                const bounceVal = graphTrackValue.current;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(bounceVal);
                Animated.spring(graphSpringAnim, {
                    toValue: 0,
                    useNativeDriver: false,
                    speed: 20, bounciness: 0,
                }).start(() => { graphAnimating.current = false; lastDirection.current = 'none'; });
            }
            graphHinted.current = false;
        }

        // 上滑越底 → 设置决策
        if (!settingsOpen) {
            const bottomOverScroll = offsetY + layoutMeasurement.height - contentSize.height;
            if (bottomOverScroll > SETTINGS_THRESHOLD) {
                settingsAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setSettingsOpen(true);
                tabBarVis?.hide();
                const currentVal = settingsTrackValue.current;
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsSpringAnim.setValue(currentVal);
                Animated.spring(settingsSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: false,
                    speed: 10, bounciness: 4,
                }).start(() => { settingsAnimating.current = false; });
            } else if (bottomOverScroll > 0) {
                settingsAnimating.current = true;
                const bounceVal = settingsTrackValue.current;
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsSpringAnim.setValue(bounceVal);
                Animated.spring(settingsSpringAnim, {
                    toValue: 0,
                    useNativeDriver: false,
                    speed: 20, bounciness: 0,
                }).start(() => { settingsAnimating.current = false; lastDirection.current = 'none'; });
            }
            settingsHinted.current = false;
        }
    }, [SCREEN_HEIGHT, graphOpen, graphSpringAnim, graphTrackAnim, settingsOpen, settingsSpringAnim, settingsTrackAnim, tabBarVis]);

    // ── 返回值：供 DaseinView 消费 ──
    return {
        // 图谱
        graphOpen,
        graphPeekAnim,
        handleCloseGraph,
        handleGraphNodePress,
        // 设置
        settingsOpen,
        settingsPeekAnim,
        handleCloseSettings,
        // 手势
        pullDownPan,
        handleScroll,
        handleScrollEndDrag,
        handleScrollLayout,
        handleScrollContentSizeChange,
        // ★ 包装后的 scrollLock：子组件锁定时同步 ref，pullDownPan 自动退让
        wrappedScrollLock,
    };
}
