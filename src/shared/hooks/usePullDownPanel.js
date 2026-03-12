import { useRef, useCallback } from 'react';
import { Animated } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * usePullDownPanel — 下拉展开/收回面板的共享逻辑
 *
 * 复用自仓库页 RecentItemsPanel 的交互：
 *   1. 从顶部下拉 → 面板跟手展开 → 松手超过阈值自动打开
 *   2. 面板已打开时，再次下拉 → 面板收回（附振动反馈）
 *
 * 返回：
 *   panelAnim      — Animated.Value (0 → PANEL_MAX)
 *   isOpenRef       — useRef<boolean> 当前是否打开
 *   scrollHandlers  — { onScrollBeginDrag, getScrollListener, onScrollEndDrag }
 *   openPanel / closePanel — 手动开关
 */
export function usePullDownPanel({ enabled = true, panelMax = 200 } = {}) {
    const panelAnim = useRef(new Animated.Value(0)).current;
    const isOpenRef = useRef(false);
    const dragStartY = useRef(0);
    const hasHaptic = useRef(false);

    const openPanel = useCallback(() => {
        if (isOpenRef.current) return;
        isOpenRef.current = true;
        Animated.timing(panelAnim, {
            toValue: panelMax, duration: 300, useNativeDriver: false,
        }).start();
    }, [panelMax]);

    const closePanel = useCallback(() => {
        if (!isOpenRef.current) return;
        isOpenRef.current = false;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.timing(panelAnim, {
            toValue: 0, duration: 300, useNativeDriver: false,
        }).start();
    }, []);

    const onScrollBeginDrag = useCallback((e) => {
        dragStartY.current = e.nativeEvent.contentOffset.y;
    }, []);

    /**
     * 返回 onScroll 的 listener 回调（用于 Animated.event 的 listener 或普通 onScroll）
     */
    const scrollListener = useCallback((e) => {
        if (!enabled) return;
        const y = e.nativeEvent.contentOffset.y;
        const dragFromTop = dragStartY.current <= 10;

        // 未打开 + 从顶部下拉 → 跟手展开
        if (!isOpenRef.current && y < 0 && dragFromTop) {
            panelAnim.setValue(Math.min(Math.abs(y) * 1.0, panelMax));
            // 阈值振动
            if (Math.abs(y) > 100 && !hasHaptic.current) {
                hasHaptic.current = true;
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            }
            if (Math.abs(y) <= 100) hasHaptic.current = false;
        }
        // 回到正常区域 + 未打开 → 归零
        if (y >= 0 && !isOpenRef.current) {
            panelAnim.setValue(0);
            hasHaptic.current = false;
        }
    }, [enabled, panelMax]);

    const onScrollEndDrag = useCallback((e) => {
        if (!enabled) return;
        const y = e.nativeEvent.contentOffset.y;
        const vy = e.nativeEvent.velocity?.y ?? 0;
        const dragFromTop = (dragStartY.current ?? 999) <= 10;

        // 未打开 + 超过阈值 → 打开
        if (!isOpenRef.current && y < 0 && dragFromTop && (Math.abs(y) > 100 || vy > 1.5)) {
            openPanel();
            return;
        }
        // 未打开 + 未超过 → 弹回
        if (!isOpenRef.current && y < 0 && dragFromTop) {
            Animated.timing(panelAnim, {
                toValue: 0, duration: 300, useNativeDriver: false,
            }).start();
        }
        // 已打开 + 再次下拉 → 收回
        if (isOpenRef.current && y <= 5 && vy < -0.3) {
            closePanel();
        }
    }, [enabled, openPanel, closePanel]);

    return {
        panelAnim,
        isOpenRef,
        openPanel,
        closePanel,
        onScrollBeginDrag,
        scrollListener,
        onScrollEndDrag,
    };
}
