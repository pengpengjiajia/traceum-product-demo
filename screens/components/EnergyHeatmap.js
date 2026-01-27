import React, { useMemo, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated, Easing } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

const { width } = Dimensions.get('window');

/**
 * Particle Component
 * Floating energy particles that rise internally.
 */
const Particle = ({ color, index }) => {
    // Random start position and behavior based on index to ensure variety
    const randomStartX = useMemo(() => Math.random() * 100 + '%', []);
    const randomDuration = useMemo(() => 3000 + Math.random() * 2000, []); // 3-5s
    const randomDelay = useMemo(() => Math.random() * 2000, []);
    const size = useMemo(() => 4 + Math.random() * 6, []); // 4-10px

    const animVal = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animate = () => {
            animVal.setValue(0);
            Animated.timing(animVal, {
                toValue: 1,
                duration: randomDuration,
                easing: Easing.linear,
                delay: index === 0 ? 0 : randomDelay, // First one starts fast
                useNativeDriver: true,
            }).start(({ finished }) => {
                if (finished) animate();
            });
        };
        animate();
    }, [animVal, randomDuration, randomDelay, index]);

    const translateY = animVal.interpolate({
        inputRange: [0, 1],
        outputRange: [50, -100] // Float up 150px
    });

    const opacity = animVal.interpolate({
        inputRange: [0, 0.2, 0.8, 1],
        outputRange: [0, 0.6, 0.6, 0] // Fade in, stay, fade out
    });

    const scale = animVal.interpolate({
        inputRange: [0, 1],
        outputRange: [0.5, 1.2] // Grow slightly
    });

    return (
        <Animated.View
            style={{
                position: 'absolute',
                left: randomStartX,
                bottom: 0,
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: color,
                opacity,
                transform: [{ translateY }, { scale }]
            }}
        />
    );
};

/**
 * EnergyHeatmap Component
 * Visualizes the "Energy Input" (activity) into a Vision over time.
 * Enhanced with floating particle effects for a dynamic "Energy Field" feel.
 * 
 * 优化版：更紧凑的网格，空数据时显示提示语
 * 
 * @param {Array} logs - List of logs 
 * @param {String} color - Base color tone
 */
const EnergyHeatmap = ({ logs = [], color = '#007AFF' }) => {
    // 1. 计算近期日志数量，用于判断是否有数据
    const recentLogCount = useMemo(() => {
        const today = new Date();
        const cutoff = new Date();
        cutoff.setDate(today.getDate() - 49); // 近 7 周
        return logs.filter(log => new Date(log.date) >= cutoff).length;
    }, [logs]);

    // 3. Grid Configuration - 更大气的设计
    const BLOCK_SIZE = 10;
    const BLOCK_MARGIN = 4;
    const COLS = 13; // 近 3 个月 (91天)
    const ROWS = 7;
    const gridWidth = COLS * (BLOCK_SIZE + BLOCK_MARGIN);
    const gridHeight = ROWS * (BLOCK_SIZE + BLOCK_MARGIN);

    // Update Data Processing to match COLS
    const heatmapData = useMemo(() => {
        const counts = {};
        const today = new Date();
        const totalDays = COLS * ROWS;
        const start = new Date();
        start.setDate(today.getDate() - (totalDays - 1));

        for (let i = 0; i < totalDays; i++) {
            const d = new Date(start);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            counts[dateStr] = 0;
        }

        logs.forEach(log => {
            const dateStr = log.date;
            if (counts[dateStr] !== undefined) {
                counts[dateStr] += 1;
            }
        });
        return counts;
    }, [logs, COLS, ROWS]);

    // 4. Render Grid
    const renderGrid = () => {
        const totalDays = COLS * ROWS;
        const cells = [];
        for (let d = 0; d < totalDays; d++) {
            const date = new Date();
            date.setDate(date.getDate() - (totalDays - 1 - d));
            const dateStr = date.toISOString().split('T')[0];
            const count = heatmapData[dateStr] || 0;
            cells.push({ date: dateStr, count });
        }

        return cells.map((cell, index) => {
            const col = Math.floor(index / ROWS);
            const row = index % ROWS;
            // Empty state: distinct "slot" look (lower opacity but visible)
            // Filled state: vibrant opacity
            const isFilled = cell.count > 0;
            const opacity = isFilled ? Math.min(0.6 + (cell.count * 0.2), 1) : 0.1;

            return (
                <Rect
                    key={cell.date}
                    x={col * (BLOCK_SIZE + BLOCK_MARGIN)}
                    y={row * (BLOCK_SIZE + BLOCK_MARGIN)}
                    width={BLOCK_SIZE}
                    height={BLOCK_SIZE}
                    fill={color}
                    fillOpacity={opacity}
                    rx={3} // More rounded
                />
            );
        });
    };

    // 5. 动态粒子数量：有日志多一些，没有少一些
    const particleCount = recentLogCount > 0 ? Math.min(4, recentLogCount) : 0;


    return (
        <View style={styles.container}>
            {/* Base Heatmap */}
            <Svg width={gridWidth} height={gridHeight}>
                {renderGrid()}
            </Svg>

            {/* Overlay Particles - 数量动态 */}
            <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: 6 }]}>
                {[...Array(particleCount)].map((_, i) => (
                    <Particle key={i} index={i} color={color} />
                ))}
            </View>

            {/* Helper Text */}
            <Text style={{
                marginTop: 8,
                fontSize: 10,
                color: '#C7C7CC',
                fontWeight: '600',
                letterSpacing: 0.5
            }}>
                近 100 天能量场
            </Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        paddingVertical: 6,
        justifyContent: 'center',
        overflow: 'hidden',
        minHeight: 70, // 缩小高度
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    emptyText: {
        fontSize: 12,
        opacity: 0.6,
    }
});

export default EnergyHeatmap;
