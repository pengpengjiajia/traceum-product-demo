/**
 * VitalityRings - 生命体征环
 * 
 * 类似 Apple Watch 健身环的三圈同心圆进度指示器
 * - 外圈 (Green): 行动完成率
 * - 中圈 (Blue): 专注投入 (120分钟封顶)
 * - 内圈 (Yellow): 想法涌现 (5个封顶)
 */

import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const Ring = ({ radius, strokeWidth, progress, color, delay }) => {
    const circumference = 2 * Math.PI * radius;
    const animatedProgress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(animatedProgress, {
            toValue: Math.min(Math.max(progress, 0), 1),
            duration: 1000,
            delay: delay,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [progress, delay]);

    const strokeDashoffset = animatedProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [circumference, 0]
    });

    return (
        <G>
            {/* 背景轨道 */}
            <Circle
                r={radius}
                stroke={color}
                strokeWidth={strokeWidth}
                strokeOpacity={0.15}
                fill="none"
            />
            {/* 进度轨道 */}
            <AnimatedCircle
                r={radius}
                stroke={color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
            />
        </G>
    );
};

const VitalityRings = ({
    size = 100,
    actionProgress = 0, // 0 - 1
    focusProgress = 0,  // 0 - 1
    thoughtProgress = 0, // 0 - 1
}) => {
    const center = size / 2;
    const baseStrokeWidth = size * 0.12;
    const gap = size * 0.04;

    const actionRadius = (size / 2) - (baseStrokeWidth / 2);
    const focusRadius = actionRadius - baseStrokeWidth - gap;
    const thoughtRadius = focusRadius - baseStrokeWidth - gap;

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            {/* 整个 SVG 逆时针旋转 90 度，让起点在正上方 */}
            <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
                <G x={center} y={center}>
                    <Ring radius={actionRadius} strokeWidth={baseStrokeWidth} progress={actionProgress} color="#34C759" delay={100} />
                    <Ring radius={focusRadius} strokeWidth={baseStrokeWidth} progress={focusProgress} color="#007AFF" delay={250} />
                    <Ring radius={thoughtRadius} strokeWidth={baseStrokeWidth} progress={thoughtProgress} color="#F59E0B" delay={400} />
                </G>
            </Svg>
        </View>
    );
};

export default VitalityRings;
