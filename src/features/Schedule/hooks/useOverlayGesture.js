/**
 * useOverlayGesture.js — 图谱/设置覆盖层手势系统
 * 从 DaseinView.js 提取，减轻主文件 ~480 行
 *
 * 职责：
 *   - 顶部下拉 → 关系图谱 (Graph)
 *   - 底部上滑 → 设置 (Settings)
 *   - 跨平台跟手：
 *     · iOS: ScrollView bounce 驱动（handleScroll / handleScrollEndDrag）
 *     · Android: RNGH Gesture.Pan() + manualActivation（native 层手势识别）
 *   - 阈值振动 + 松手决策 + 弹簧动画
 *
 * ⚠️ 手势交互详见 gesture-principles.md，勿随意修改阈值和动画参数
 */

import { useState, useCallback, useMemo, useRef } from 'react';
import { Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Gesture } from 'react-native-gesture-handler';
import { useSharedValue, runOnJS } from 'react-native-reanimated';
import { prefersScrollViewDrivenOverlayPull } from "@shared/platform/platformCapabilities";
import useGraphNodeNavigation from './useGraphNodeNavigation';

const GRAPH_THRESHOLD = 120;     // ⚠️ 勿改
const SETTINGS_THRESHOLD = 120;  // ⚠️ 勿改
const PULL_ACTIVATE_PX = 15;     // 边缘超过此距离后激活跟手

const PULL_DIRECTION = Object.freeze({
    NONE: 'none',
    GRAPH: 'graph',
    SETTINGS: 'settings',
});

const getBottomPull = (offsetY, layoutHeight, contentHeight) => {
    const maxScrollY = Math.max(0, contentHeight - layoutHeight);
    return Math.max(0, offsetY - maxScrollY);
};

const resetThresholdState = (thresholdStateRef) => {
    thresholdStateRef.current = {
        direction: PULL_DIRECTION.NONE,
        isPastThreshold: false,
    };
};

// 只在阈值边界两侧切换时震动；是否打开必须留到松手阶段看最终拉动距离。
const syncThresholdHaptic = (thresholdStateRef, direction, value, threshold) => {
    const previousIsPast =
        thresholdStateRef.current.direction === direction
            ? thresholdStateRef.current.isPastThreshold
            : false;
    const isPastThreshold = value > threshold;
    thresholdStateRef.current = { direction, isPastThreshold };
    if (isPastThreshold === previousIsPast) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
};

export default function useOverlayGesture({ plans, onOpenPlanDetail, tabBarVis, onScrollLock, navigation, disabled = false }) {
    const { height: SCREEN_HEIGHT } = Dimensions.get('window');

    // ★ 包装 onScrollLock：同时同步 ref 供手势检查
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
    const graphAnimating = useRef(false);

    // ── 设置 overlay 状态 ──
    const [settingsOpen, setSettingsOpen] = useState(false);
    const settingsTrackAnim = useRef(new Animated.Value(0)).current;
    const settingsSpringAnim = useRef(new Animated.Value(0)).current;
    const settingsPeekAnim = useRef(Animated.add(settingsTrackAnim, settingsSpringAnim)).current;
    const settingsTrackValue = useRef(0);
    const settingsAnimating = useRef(false);

    // ── 共享 refs（JS 线程）──
    const contentSizeRef = useRef(0);
    const lastDirection = useRef(PULL_DIRECTION.NONE);
    const thresholdState = useRef({
        direction: PULL_DIRECTION.NONE,
        isPastThreshold: false,
    });
    const layoutHeightRef = useRef(0);
    const scrollOffsetY = useRef(0);

    // ── SharedValues（供 RNGH UI 线程 worklet 读取）──
    const scrollYShared = useSharedValue(0);
    const contentSizeShared = useSharedValue(0);
    const layoutHeightShared = useSharedValue(0);
    const disabledShared = useSharedValue(false);

    // Ref-Sync disabled
    const disabledRef = useRef(disabled);
    disabledRef.current = disabled;
    /* eslint-disable react-hooks/exhaustive-deps */
    useMemo(() => { disabledShared.value = disabled; }, [disabled]);
    /* eslint-enable react-hooks/exhaustive-deps */

    const handleScrollLayout = useCallback((e) => {
        layoutHeightRef.current = e.nativeEvent.layout.height;
        layoutHeightShared.value = e.nativeEvent.layout.height;
    }, [layoutHeightShared]);

    const handleScrollContentSizeChange = useCallback((_width, height) => {
        contentSizeRef.current = height;
        contentSizeShared.value = height;
    }, [contentSizeShared]);

    // Ref-Sync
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
        }).start(() => {
            lastDirection.current = PULL_DIRECTION.NONE;
            resetThresholdState(thresholdState);
        });
    }, [graphSpringAnim, graphTrackAnim, tabBarVis]);

    const handleGraphNodePress = useGraphNodeNavigation({
        plans,
        onOpenPlanDetail,
        navigation,
        onCloseGraph: handleCloseGraph,
    });

    // ── 关闭设置 ──
    const handleCloseSettings = useCallback(() => {
        setSettingsOpen(false);
        tabBarVis?.show();
        settingsTrackAnim.setValue(0);
        settingsTrackValue.current = 0;
        Animated.spring(settingsSpringAnim, {
            toValue: 0, useNativeDriver: false, speed: 12, bounciness: 0,
        }).start(() => {
            lastDirection.current = PULL_DIRECTION.NONE;
            resetThresholdState(thresholdState);
        });
    }, [settingsSpringAnim, settingsTrackAnim, tabBarVis]);

    // ======================================================================
    //  Android: RNGH Gesture.Pan() — native 层手势识别，不受 ScrollView 吞噬
    // ======================================================================
    const pullModeRef = useRef(null);

    // JS-thread callbacks for RNGH gesture (called via runOnJS from UI thread)
    const onOverlayActivate = useCallback((direction) => {
        pullModeRef.current = direction;
        onScrollLock?.(true);
    }, [onScrollLock]);

    const onOverlayUpdate = useCallback((direction, pull) => {
        if (direction === 'graph') {
            graphTrackAnim.setValue(pull);
            graphTrackValue.current = pull;
            syncThresholdHaptic(thresholdState, PULL_DIRECTION.GRAPH, pull, GRAPH_THRESHOLD);
            lastDirection.current = PULL_DIRECTION.GRAPH;
        } else {
            settingsTrackAnim.setValue(pull);
            settingsTrackValue.current = pull;
            syncThresholdHaptic(thresholdState, PULL_DIRECTION.SETTINGS, pull, SETTINGS_THRESHOLD);
            lastDirection.current = PULL_DIRECTION.SETTINGS;
        }
    }, [graphTrackAnim, settingsTrackAnim]);

    const onOverlayRelease = useCallback((direction, pull) => {
        onScrollLock?.(false);
        pullModeRef.current = null;

        if (direction === 'graph') {
            graphTrackAnim.setValue(0);
            graphTrackValue.current = 0;
            if (pull > GRAPH_THRESHOLD && !graphOpenRef.current) {
                graphAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setGraphOpen(true);
                tabBarVis?.hide();
                graphSpringAnim.setValue(pull);
                Animated.spring(graphSpringAnim, {
                    toValue: SCREEN_HEIGHT, useNativeDriver: false, speed: 10, bounciness: 4,
                }).start(() => { graphAnimating.current = false; lastDirection.current = PULL_DIRECTION.NONE; });
            } else if (pull > 0) {
                graphAnimating.current = true;
                graphSpringAnim.setValue(pull);
                Animated.spring(graphSpringAnim, {
                    toValue: 0, useNativeDriver: false, speed: 20, bounciness: 0,
                }).start(() => { graphAnimating.current = false; lastDirection.current = PULL_DIRECTION.NONE; });
            }
        } else {
            settingsTrackAnim.setValue(0);
            settingsTrackValue.current = 0;
            if (pull > SETTINGS_THRESHOLD && !settingsOpenRef.current) {
                settingsAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setSettingsOpen(true);
                tabBarVis?.hide();
                settingsSpringAnim.setValue(pull);
                Animated.spring(settingsSpringAnim, {
                    toValue: SCREEN_HEIGHT, useNativeDriver: false, speed: 10, bounciness: 4,
                }).start(() => { settingsAnimating.current = false; lastDirection.current = PULL_DIRECTION.NONE; });
            } else if (pull > 0) {
                settingsAnimating.current = true;
                settingsSpringAnim.setValue(pull);
                Animated.spring(settingsSpringAnim, {
                    toValue: 0, useNativeDriver: false, speed: 20, bounciness: 0,
                }).start(() => { settingsAnimating.current = false; lastDirection.current = PULL_DIRECTION.NONE; });
            }
        }
        resetThresholdState(thresholdState);
    }, [SCREEN_HEIGHT, graphSpringAnim, graphTrackAnim, onScrollLock, settingsSpringAnim, settingsTrackAnim, tabBarVis]);

    const onOverlayCancel = useCallback(() => {
        onScrollLock?.(false);
        pullModeRef.current = null;
        graphTrackAnim.setValue(0);
        graphTrackValue.current = 0;
        settingsTrackAnim.setValue(0);
        settingsTrackValue.current = 0;
        resetThresholdState(thresholdState);
        lastDirection.current = PULL_DIRECTION.NONE;
    }, [graphTrackAnim, onScrollLock, settingsTrackAnim]);

    // ── RNGH Pan gesture（仅 Android）──
    // manualActivation = true: 在 onTouchesMove 中自行决定何时 activate，
    // 激活前 ScrollView 正常滚动，激活后 ScrollView 停止，Pan 接管。
    const overlayPanGesture = useMemo(() => {
        if (prefersScrollViewDrivenOverlayPull) return false;

        // SharedValue 用于 worklet 内跨回调共享状态
        // (普通闭包变量在 worklet 间不可靠)
        const _mode = { value: null };     // 'graph' | 'settings' | null
        const _edgeY = { value: 0 };
        const _wasAtTop = { value: false };
        const _wasAtBottom = { value: false };

        return Gesture.Pan()
            .manualActivation(true)
            .minPointers(1)
            .maxPointers(1)
            .shouldCancelWhenOutside(false)
            .onTouchesDown((e) => {
                'worklet';
                if (e.numberOfTouches !== 1) return;
                const touch = e.allTouches[0];
                _edgeY.value = touch.absoluteY;
                _mode.value = null;

                const maxScroll = contentSizeShared.value - layoutHeightShared.value;
                _wasAtTop.value = scrollYShared.value <= 1;
                _wasAtBottom.value = maxScroll <= 50 ? true : (maxScroll - scrollYShared.value) <= 2;
            })
            .onTouchesMove((e, stateManager) => {
                'worklet';
                if (disabledShared.value) return;
                if (e.numberOfTouches !== 1) {
                    if (_mode.value) stateManager.fail();
                    return;
                }
                // 已激活后不再做判断
                if (_mode.value) return;

                const touch = e.allTouches[0];
                const pageY = touch.absoluteY;

                const maxScroll = contentSizeShared.value - layoutHeightShared.value;
                const isAtTop = scrollYShared.value <= 1;
                const isAtBottom = maxScroll <= 50 ? true : (maxScroll - scrollYShared.value) <= 2;

                // Phase 1: 滚动过程中首次到达边缘 → 记录 edgeY
                if (!_wasAtBottom.value && isAtBottom) {
                    _wasAtBottom.value = true;
                    _edgeY.value = pageY;
                }
                if (!_wasAtTop.value && isAtTop) {
                    _wasAtTop.value = true;
                    _edgeY.value = pageY;
                }

                const edgeDy = pageY - _edgeY.value;

                // Phase 2: 超过阈值 → activate
                if (_wasAtTop.value && isAtTop && edgeDy > PULL_ACTIVATE_PX) {
                    _mode.value = 'graph';
                    stateManager.activate();
                    runOnJS(onOverlayActivate)('graph');
                } else if (_wasAtBottom.value && isAtBottom && edgeDy < -PULL_ACTIVATE_PX) {
                    _mode.value = 'settings';
                    stateManager.activate();
                    runOnJS(onOverlayActivate)('settings');
                }
            })
            .onUpdate((e) => {
                'worklet';
                if (!_mode.value) return;
                const pull = _mode.value === 'graph'
                    ? Math.max(0, e.translationY)
                    : Math.max(0, -e.translationY);
                runOnJS(onOverlayUpdate)(_mode.value, pull);
            })
            .onEnd((e) => {
                'worklet';
                if (!_mode.value) return;
                const pull = _mode.value === 'graph'
                    ? Math.max(0, e.translationY)
                    : Math.max(0, -e.translationY);
                const dir = _mode.value;
                _mode.value = null;
                runOnJS(onOverlayRelease)(dir, pull);
            })
            .onFinalize(() => {
                'worklet';
                if (_mode.value) {
                    _mode.value = null;
                    runOnJS(onOverlayCancel)();
                }
            });
    }, [contentSizeShared, disabledShared, layoutHeightShared, onOverlayActivate, onOverlayCancel,
        onOverlayRelease, onOverlayUpdate, scrollYShared]);

    // ── disabled 变化时清理残留 peek 动画 ──
    const _cleanupDisabled = useMemo(() => {
        if (!disabled) return;
        graphTrackAnim.setValue(0);
        graphTrackValue.current = 0;
        settingsTrackAnim.setValue(0);
        settingsTrackValue.current = 0;
        resetThresholdState(thresholdState);
        lastDirection.current = PULL_DIRECTION.NONE;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [disabled]);

    // ======================================================================
    //  iOS: ScrollView bounce 驱动（保持不变）
    // ======================================================================

    // ── ScrollView 跟手处理 ──
    const handleScroll = useCallback((e) => {
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const offsetY = contentOffset.y;
        scrollOffsetY.current = offsetY;
        contentSizeRef.current = contentSize.height;
        layoutHeightRef.current = layoutMeasurement.height;

        // ★ 同步 SharedValues（供 Android RNGH worklet 读取）
        scrollYShared.value = offsetY;
        contentSizeShared.value = contentSize.height;
        layoutHeightShared.value = layoutMeasurement.height;

        if (graphOpen || graphAnimating.current || settingsOpen || settingsAnimating.current) return;
        if (scrollLockedByChildRef.current) return;
        if (disabledRef.current) return;

        // iOS bounce 兼容：offsetY < 0 时驱动图谱跟手
        if (offsetY < 0) {
            const v = Math.abs(offsetY);
            if (lastDirection.current === PULL_DIRECTION.SETTINGS) {
                syncThresholdHaptic(thresholdState, PULL_DIRECTION.SETTINGS, 0, SETTINGS_THRESHOLD);
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
            }
            graphTrackAnim.setValue(v);
            graphTrackValue.current = v;
            syncThresholdHaptic(thresholdState, PULL_DIRECTION.GRAPH, v, GRAPH_THRESHOLD);
            lastDirection.current = PULL_DIRECTION.GRAPH;
        }
        // 上滑越过底部 → 设置
        else {
            if (lastDirection.current === PULL_DIRECTION.GRAPH) {
                syncThresholdHaptic(thresholdState, PULL_DIRECTION.GRAPH, 0, GRAPH_THRESHOLD);
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
            }
            const bottomOverScroll = getBottomPull(
                offsetY,
                layoutMeasurement.height,
                contentSize.height,
            );
            if (bottomOverScroll > 0) {
                lastDirection.current = PULL_DIRECTION.SETTINGS;
                settingsTrackAnim.setValue(bottomOverScroll);
                settingsTrackValue.current = bottomOverScroll;
                syncThresholdHaptic(
                    thresholdState,
                    PULL_DIRECTION.SETTINGS,
                    bottomOverScroll,
                    SETTINGS_THRESHOLD,
                );
            } else {
                if (lastDirection.current === PULL_DIRECTION.SETTINGS) {
                    syncThresholdHaptic(thresholdState, PULL_DIRECTION.SETTINGS, 0, SETTINGS_THRESHOLD);
                    settingsTrackAnim.setValue(0);
                    settingsTrackValue.current = 0;
                }
                lastDirection.current = PULL_DIRECTION.NONE;
            }
        }
    }, [contentSizeShared, graphOpen, graphTrackAnim, layoutHeightShared, scrollYShared, settingsOpen, settingsTrackAnim]);

    // ── 松手决策（iOS bounce 驱动）──
    const handleScrollEndDrag = useCallback((e) => {
        // ★ 子组件正在拖拽时，不做松手决策
        if (scrollLockedByChildRef.current) return;
        if (disabledRef.current) return;
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const offsetY = contentOffset.y;
        const graphPull = Math.max(0, -offsetY);
        const settingsPull = getBottomPull(offsetY, layoutMeasurement.height, contentSize.height);
        const direction = lastDirection.current;

        // ── Android: 边缘拉动由 RNGH overlayPanGesture 全权负责 ──
        // 不在此处做任何 Android 特殊处理。

        // iOS bounce 下拉 → 图谱决策。只处理本次最终方向，避免短内容同时命中上下边界。
        if (direction === PULL_DIRECTION.GRAPH) {
            settingsTrackAnim.setValue(0);
            settingsTrackValue.current = 0;
            const finalPull = graphPull;
            graphTrackAnim.setValue(finalPull);
            graphTrackValue.current = finalPull;

            if (finalPull > GRAPH_THRESHOLD) {
                if (!graphOpen) {
                graphAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setGraphOpen(true);
                tabBarVis?.hide();
                const currentVal = finalPull;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(currentVal);
                Animated.spring(graphSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: false,
                    speed: 10, bounciness: 4,
                }).start(() => {
                    graphAnimating.current = false;
                    lastDirection.current = PULL_DIRECTION.NONE;
                });
                }
            } else if (finalPull > 0) {
                graphAnimating.current = true;
                const bounceVal = finalPull;
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                graphSpringAnim.setValue(bounceVal);
                Animated.spring(graphSpringAnim, {
                    toValue: 0,
                    useNativeDriver: false,
                    speed: 20, bounciness: 0,
                }).start(() => {
                    graphAnimating.current = false;
                    lastDirection.current = PULL_DIRECTION.NONE;
                });
            } else {
                graphTrackAnim.setValue(0);
                graphTrackValue.current = 0;
                lastDirection.current = PULL_DIRECTION.NONE;
            }
            resetThresholdState(thresholdState);
            return;
        }

        // 上滑越底 → 设置决策。
        if (direction === PULL_DIRECTION.SETTINGS) {
            graphTrackAnim.setValue(0);
            graphTrackValue.current = 0;
            const finalPull = settingsPull;
            const shouldOpenSettings = finalPull > SETTINGS_THRESHOLD;
            settingsTrackAnim.setValue(finalPull);
            settingsTrackValue.current = finalPull;

            if (!settingsOpen && shouldOpenSettings) {
                settingsAnimating.current = true;
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setSettingsOpen(true);
                tabBarVis?.hide();
                const currentVal = finalPull;
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsSpringAnim.setValue(currentVal);
                Animated.spring(settingsSpringAnim, {
                    toValue: SCREEN_HEIGHT,
                    useNativeDriver: false,
                    speed: 10, bounciness: 4,
                }).start(() => {
                    settingsAnimating.current = false;
                    lastDirection.current = PULL_DIRECTION.NONE;
                });
            } else if (finalPull > 0) {
                settingsAnimating.current = true;
                const bounceVal = finalPull;
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                settingsSpringAnim.setValue(bounceVal);
                Animated.spring(settingsSpringAnim, {
                    toValue: 0,
                    useNativeDriver: false,
                    speed: 20, bounciness: 0,
                }).start(() => {
                    settingsAnimating.current = false;
                    lastDirection.current = PULL_DIRECTION.NONE;
                });
            } else {
                settingsTrackAnim.setValue(0);
                settingsTrackValue.current = 0;
                lastDirection.current = PULL_DIRECTION.NONE;
            }
            resetThresholdState(thresholdState);
            return;
        }

        graphTrackAnim.setValue(0);
        graphTrackValue.current = 0;
        settingsTrackAnim.setValue(0);
        settingsTrackValue.current = 0;
        resetThresholdState(thresholdState);
        lastDirection.current = PULL_DIRECTION.NONE;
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
        overlayPanGesture,  // ★ RNGH gesture（Android）或 null（iOS）
        handleScroll,
        handleScrollEndDrag,
        handleScrollLayout,
        handleScrollContentSizeChange,
        // ★ 包装后的 scrollLock
        wrappedScrollLock,
    };
}
