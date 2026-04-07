/**
 * useCanvasScroll — 基于 ScrollView 的白板画布手势
 *
 * 为什么用 ScrollView 而不是 RNGH / PanResponder：
 * - iOS 原生 Pinch 完美以双指中心为焦点，无需任何数学推导
 * - ScrollView 的 scroll responder 与卡片 PanResponder 有明确协议：
 *   卡片调用 setScrollEnabled(false) → ScrollView 立即停止响应滚动
 *   两者不冲突，无帧延迟
 *
 * jumpTo (cx, cy)：在 canvas 内让目标区域出现在左上视口附近
 *   x = max(0, cx - padding)
 *   （ScrollView contentOffset 单位 = 未缩放的 canvas 坐标）
 *
 * 4 层视口修复（iOS mount 时 scrollTo 被吞）：
 *   1. contentOffset prop
 *   2. onLayout → scrollTo（前 5 次）
 *   3. 梯度 setTimeout：50/150/300/500/800ms
 *   4. 1200ms 健康检查
 */
import { useRef, useState, useCallback } from 'react';
import { Dimensions } from 'react-native';

const CANVAS_CENTER = 1500; // CANVAS_SIZE / 2
const SCROLL_RETRIES = [50, 150, 300, 500, 800];
const HEALTH_CHECK_MS = 1200;

export default function useCanvasScroll() {
    const { width: W, height: H } = Dimensions.get('window');

    const scrollRef       = useRef(null);
    const zoomScaleRef    = useRef(1);
    const offsetRef       = useRef({ x: 0, y: 0 });
    // 初始目标：将 canvas 中心点置于屏幕中心
    const targetRef       = useRef({ x: Math.max(0, CANVAS_CENTER - W / 2), y: Math.max(0, CANVAS_CENTER - H / 2) });
    const layoutCountRef  = useRef(0);
    const retryTimers     = useRef([]);

    const [scrollEnabled, setScrollEnabled] = useState(true);

    // ── scroll 事件 ─────────────────────────────────────────
    const handleScroll = useCallback((e) => {
        zoomScaleRef.current = e.nativeEvent.zoomScale ?? 1;
        offsetRef.current    = e.nativeEvent.contentOffset;
    }, []);

    // ── 执行 scrollTo（单次） ────────────────────────────────
    const doScroll = useCallback((x, y) => {
        scrollRef.current?.scrollTo({ x, y, animated: false });
    }, []);

    // ── jumpTo：令 canvas (cx,cy) 出现在屏幕中心，4 层防御 ──
    const jumpTo = useCallback((canvasX, canvasY) => {
        // 屏幕中心锚点：scrollTo = canvas坐标 - 半屏
        const x = Math.max(0, canvasX - W / 2);
        const y = Math.max(0, canvasY - H / 2);
        targetRef.current = { x, y };

        doScroll(x, y);

        retryTimers.current.forEach(clearTimeout);
        retryTimers.current = SCROLL_RETRIES.map(delay =>
            setTimeout(() => doScroll(x, y), delay)
        );

        setTimeout(() => {
            const offset = offsetRef.current;
            if (Math.abs(offset.x - x) > 100 || Math.abs(offset.y - y) > 100) {
                doScroll(x, y);
            }
        }, HEALTH_CHECK_MS);
    }, [doScroll, W, H]);

    // 第 2 层：onLayout 每次触发时强制 scrollTo（前 5 次）
    const handleCanvasLayout = useCallback(() => {
        if (layoutCountRef.current >= 5) return;
        layoutCountRef.current++;
        const { x, y } = targetRef.current;
        doScroll(x, y);
    }, [doScroll]);

    const scale = { get value() { return zoomScaleRef.current; } };

    return {
        scrollRef,
        scrollEnabled,
        setScrollEnabled,
        handleScroll,
        handleCanvasLayout,
        jumpTo,
        scale,
    };
}
