/**
 * DailyShape — 一日之形
 *
 * 每天自动生成一个基于行动数据的有机形状符号。
 * 极坐标变形：时间 → 角度，完成度 → 半径，灵魂色 → 颜色。
 *
 * Props:
 *   actions      - 今日行动列表（需含 start_time, _soul.color, _isChecked）
 *   size         - 组件大小（默认 44）
 *   style        - 额外样式
 */

import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import Svg, { Path, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const DailyShape = React.memo(({ actions = [], size = 44, style }) => {
    const half = size / 2;
    const baseR = size * 0.18;
    const maxR  = size * 0.42;

    // 呼吸动画
    const breathAnim = useRef(new Animated.Value(0)).current;

    const { pathD, dominantColor, petalCount } = useMemo(() => {
        const checked = actions.filter(a => a._isChecked && a.start_time);
        if (checked.length === 0) {
            return { pathD: null, dominantColor: '#D1D1D6', petalCount: 0 };
        }

        const colorCounts = {};
        checked.forEach(a => {
            const c = a._soul?.color || '#007AFF';
            colorCounts[c] = (colorCounts[c] || 0) + 1;
        });
        const dominant = Object.entries(colorCounts)
            .sort((a, b) => b[1] - a[1])[0][0];

        const points = checked.map((a, idx) => {
            const [h, m] = (a.start_time || '12:00').split(':').map(Number);
            const timeFrac = ((h || 0) * 60 + (m || 0)) / (24 * 60);
            const angle = timeFrac * Math.PI * 2 - Math.PI / 2;
            const r = baseR + (maxR - baseR) * (0.5 + 0.5 * Math.sin(idx * 2.7 + timeFrac * 5));
            return { angle, r };
        });

        points.sort((a, b) => a.angle - b.angle);

        const N = 72;
        const radii = new Float32Array(N).fill(baseR);

        points.forEach(({ angle, r }) => {
            for (let i = 0; i < N; i++) {
                const a = (i / N) * Math.PI * 2 - Math.PI / 2;
                let diff = Math.abs(a - angle);
                if (diff > Math.PI) diff = Math.PI * 2 - diff;
                const influence = Math.exp(-(diff * diff) / (2 * (Math.PI / 6) * (Math.PI / 6)));
                radii[i] = Math.max(radii[i], baseR + (r - baseR) * influence);
            }
        });

        const pathPoints = [];
        for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2 - Math.PI / 2;
            const x = half + radii[i] * Math.cos(a);
            const y = half + radii[i] * Math.sin(a);
            pathPoints.push({ x, y });
        }

        let d = `M ${pathPoints[0].x} ${pathPoints[0].y}`;
        for (let i = 0; i < N; i++) {
            const curr = pathPoints[i];
            const next = pathPoints[(i + 1) % N];
            const cpX = (curr.x + next.x) / 2;
            const cpY = (curr.y + next.y) / 2;
            d += ` Q ${next.x} ${next.y} ${cpX} ${cpY}`;
        }
        d += ' Z';

        return { pathD: d, dominantColor: dominant, petalCount: checked.length };
    }, [actions, half, baseR, maxR]);

    // 有形状时启动呼吸
    useEffect(() => {
        if (petalCount > 0) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(breathAnim, {
                        toValue: 1,
                        duration: 1800,
                        useNativeDriver: false,
                    }),
                    Animated.timing(breathAnim, {
                        toValue: 0,
                        duration: 1800,
                        useNativeDriver: false,
                    }),
                ])
            ).start();
        } else {
            breathAnim.setValue(0);
        }
    }, [petalCount, breathAnim]);

    const glowR = breathAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [maxR + 2, maxR + 5],
    });
    const glowOpacity = breathAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.6, 0.25],
    });

    return (
        <View style={[s.container, { width: size, height: size }, style]}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <Defs>
                    <RadialGradient id="shapeGlow" cx="50%" cy="50%" r="50%">
                        <Stop offset="0%" stopColor={dominantColor} stopOpacity="0.25" />
                        <Stop offset="70%" stopColor={dominantColor} stopOpacity="0.08" />
                        <Stop offset="100%" stopColor={dominantColor} stopOpacity="0" />
                    </RadialGradient>
                </Defs>

                {/* 底层光晕（有形状时呼吸） */}
                {petalCount > 0 ? (
                    <AnimatedCircle
                        cx={half}
                        cy={half}
                        r={glowR}
                        fill="url(#shapeGlow)"
                        opacity={glowOpacity}
                    />
                ) : (
                    <Circle cx={half} cy={half} r={maxR + 2} fill="url(#shapeGlow)" />
                )}

                {pathD ? (
                    <>
                        <Path d={pathD} fill={dominantColor} fillOpacity={0.12} />
                        <Path
                            d={pathD}
                            fill="none"
                            stroke={dominantColor}
                            strokeWidth={1.5}
                            strokeOpacity={0.6}
                            strokeLinejoin="round"
                        />
                    </>
                ) : (
                    <Circle
                        cx={half}
                        cy={half}
                        r={baseR}
                        fill="none"
                        stroke="#D1D1D6"
                        strokeWidth={1}
                        strokeOpacity={0.4}
                        strokeDasharray="2 3"
                    />
                )}

                {/* 中心小点（种子） */}
                <Circle
                    cx={half}
                    cy={half}
                    r={1.5}
                    fill={petalCount > 0 ? dominantColor : '#D1D1D6'}
                    opacity={0.5}
                />
            </Svg>
        </View>
    );
});
DailyShape.displayName = 'DailyShape';

const s = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
    },
});

export default DailyShape;
