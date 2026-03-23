/**
 * ColorSpectrumPicker — 共享色谱选择器
 *
 * 【职责】纯 RN 实现的 HSL 色谱条，手指拖拽选任意颜色。
 * 【用途】壁纸自定义色、ColorLabelPicker 自定义颜色等。
 *
 * 【性能】拖拽期间仅用 ref 跟踪 hue、RAF 节流视觉更新，
 *         松手时才触发 onColorChange / onGradientChange 回调。
 *
 * Props:
 *   selectedColor    — 当前选中的 hex 色值
 *   onColorChange    — (hex: string) => void
 *   onGradientChange — (colors: string[]) => void  （可选，返回 3 色渐变）
 *   style            — 容器样式
 */
import React, { useState, useRef, useCallback, useMemo } from 'react';
import { View, StyleSheet, PanResponder, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// ── HSL → Hex 转换 ──
function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

// 从 hue 生成 3 色壁纸渐变
function hueToGradient(hue) {
    return [
        hslToHex(hue, 65, 95),
        hslToHex(hue, 60, 90),
        hslToHex(hue, 55, 82),
    ];
}

// 彩虹色谱关键色（Hue 0°→360°）
const SPECTRUM_COLORS = [
    '#FF0000', '#FF8000', '#FFFF00', '#80FF00',
    '#00FF00', '#00FF80', '#00FFFF', '#0080FF',
    '#0000FF', '#8000FF', '#FF00FF', '#FF0080',
    '#FF0000',
];

const ColorSpectrumPicker = ({
    selectedColor,
    onColorChange,
    onGradientChange,
    onScrollLock,
    style,
}) => {
    const barWidth = useRef(0);
    const barPageX = useRef(0);
    const hueRef = useRef(210);
    const rafId = useRef(null);

    // 仅在松手 / 初始化时更新的 state（不在拖拽中 setState）
    const [displayHue, setDisplayHue] = useState(210);
    const [isDragging, setIsDragging] = useState(false);

    const previewColor = useMemo(() => hslToHex(displayHue, 70, 55), [displayHue]);
    const previewGradient = useMemo(() => hueToGradient(displayHue), [displayHue]);
    const thumbLeft = (displayHue / 360) * 100;

    // RAF 节流的视觉刷新（拖拽中 ~60fps 但不触发回调）
    const scheduleVisualUpdate = useCallback((newHue) => {
        hueRef.current = newHue;
        if (rafId.current) return; // 已有 pending 帧
        rafId.current = requestAnimationFrame(() => {
            rafId.current = null;
            setDisplayHue(hueRef.current);
        });
    }, []);

    const clampHue = useCallback((pageX) => {
        const w = barWidth.current;
        if (w <= 0) return 210;
        const localX = pageX - barPageX.current;
        const clamped = Math.max(0, Math.min(localX, w));
        return Math.round((clamped / w) * 360);
    }, []);

    const panResponder = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) =>
            Math.abs(gs.dx) > Math.abs(gs.dy) * 1.2, // 水平拖拽优先
        onPanResponderGrant: (evt) => {
            setIsDragging(true);
            onScrollLock?.(true); // 锁定父级纵向滚动
            const newHue = clampHue(evt.nativeEvent.pageX);
            scheduleVisualUpdate(newHue);
        },
        onPanResponderMove: (evt) => {
            const newHue = clampHue(evt.nativeEvent.pageX);
            scheduleVisualUpdate(newHue);
        },
        onPanResponderRelease: () => {
            setIsDragging(false);
            onScrollLock?.(false); // 解锁父级纵向滚动
            const finalHue = hueRef.current;
            setDisplayHue(finalHue);
            onColorChange?.(hslToHex(finalHue, 70, 55));
            onGradientChange?.(hueToGradient(finalHue));
        },
        onPanResponderTerminate: () => {
            setIsDragging(false);
            onScrollLock?.(false); // 解锁父级纵向滚动
        },
    }), [clampHue, scheduleVisualUpdate, onColorChange, onGradientChange, onScrollLock]);

    const handleLayout = useCallback((e) => {
        barWidth.current = e.nativeEvent.layout.width;
        // 获取 bar 在屏幕上的绝对 X 坐标
        e.target?.measureInWindow?.((x) => {
            if (typeof x === 'number') barPageX.current = x;
        });
    }, []);

    return (
        <View style={[styles.container, style]}>
            {/* 预览色块 + 色值 */}
            <View style={styles.previewRow}>
                <View style={styles.previewGradientWrap}>
                    <LinearGradient
                        colors={previewGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.previewGradient}
                    />
                </View>
                <Text style={styles.previewHex}>{previewColor.toUpperCase()}</Text>
            </View>

            {/* 色谱条 */}
            <View
                ref={(ref) => {
                    if (ref) {
                        ref.measureInWindow?.((x, _y, w) => {
                            if (typeof x === 'number') barPageX.current = x;
                            if (typeof w === 'number' && w > 0) barWidth.current = w;
                        });
                    }
                }}
                style={styles.barWrap}
                onLayout={handleLayout}
                {...panResponder.panHandlers}
            >
                <LinearGradient
                    colors={SPECTRUM_COLORS}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={styles.bar}
                />
                {/* 拖拽指示器 */}
                <View
                    style={[
                        styles.thumb,
                        {
                            left: `${thumbLeft}%`,
                            backgroundColor: previewColor,
                            shadowColor: previewColor,
                            transform: [{ scale: isDragging ? 1.25 : 1 }],
                        },
                    ]}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        gap: 12,
    },
    previewRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    previewGradientWrap: {
        width: 56,
        height: 36,
        borderRadius: 10,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(0,0,0,0.08)',
    },
    previewGradient: {
        flex: 1,
    },
    previewHex: {
        fontSize: 13,
        fontWeight: '600',
        color: '#8E8E93',
        fontVariant: ['tabular-nums'],
        letterSpacing: 0.5,
    },
    barWrap: {
        height: 36,
        borderRadius: 20,
        overflow: 'visible',
        justifyContent: 'center',
        position: 'relative',
    },
    bar: {
        height: 22,
        borderRadius: 11,
    },
    thumb: {
        position: 'absolute',
        width: 28,
        height: 28,
        borderRadius: 12,
        marginLeft: -14,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.35,
        shadowRadius: 5,
        elevation: 5,
    },
});

export default React.memo(ColorSpectrumPicker);
export { hslToHex, hueToGradient };
