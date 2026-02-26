import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';

// Constants
const BLOCK_SIZE = 10;
const BLOCK_MARGIN = 4;
const COLS = 13; // 91 days
const ROWS = 7;

/**
 * Particle Component (Standard Animated)
 */
const Particle = ({ color, index }) => {
    const animVal = useRef(new Animated.Value(0)).current;

    // Random params
    const randomStartX = useMemo(() => Math.random() * 100 + '%', []);
    const duration = useMemo(() => 3000 + Math.random() * 2000, []); // 3-5s
    const delay = useMemo(() => Math.random() * 2000, []);
    const size = useMemo(() => 4 + Math.random() * 6, []);

    useEffect(() => {
        const runAnimation = () => {
            animVal.setValue(0);
            Animated.timing(animVal, {
                toValue: 1,
                duration: duration,
                easing: Easing.linear,
                delay: index === 0 ? 0 : delay,
                useNativeDriver: true,
            }).start(({ finished }) => {
                if (finished) runAnimation();
            });
        };
        runAnimation();
    }, [animVal, duration, delay, index]);

    const translateY = animVal.interpolate({
        inputRange: [0, 1],
        outputRange: [50, -100] // Float up
    });

    const opacity = animVal.interpolate({
        inputRange: [0, 0.2, 0.8, 1],
        outputRange: [0, 0.6, 0.6, 0]
    });

    const scale = animVal.interpolate({
        inputRange: [0, 1],
        outputRange: [0.5, 1.2]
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
 * EnergyHeatmap (Standard Animated + View Grid)
 * No Reanimated, No SVG for robust animation.
 */
const EnergyHeatmap = ({ logs = [], color = '#007AFF' }) => {
    // 1. Logs Processing
    const recentLogCount = useMemo(() => {
        const today = new Date();
        const cutoff = new Date();
        cutoff.setDate(today.getDate() - 49);
        return logs.filter(log => new Date(log.date) >= cutoff).length;
    }, [logs]);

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
    }, [logs]);

    // 2. Animations
    const colAnims = useRef([...Array(COLS)].map(() => new Animated.Value(0))).current;

    useEffect(() => {
        if (recentLogCount > 0) {
            // Wave Animation
            const animations = colAnims.map(anim => {
                return Animated.sequence([
                    Animated.timing(anim, {
                        toValue: 1,
                        duration: 800,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    }),
                    Animated.timing(anim, {
                        toValue: 0,
                        duration: 800,
                        easing: Easing.inOut(Easing.ease),
                        useNativeDriver: true,
                    })
                ]);
            });

            Animated.loop(
                Animated.stagger(100, animations)
            ).start();
        } else {
            // Reset
            colAnims.forEach(anim => anim.setValue(0));
        }
    }, [recentLogCount]);

    // 3. Render Grid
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

        // We render columns
        const columns = [];
        for (let c = 0; c < COLS; c++) {
            const colCells = [];
            for (let r = 0; r < ROWS; r++) {
                const index = c * ROWS + r;
                if (index < cells.length) {
                    const cell = cells[index];
                    const isFilled = cell.count > 0;
                    const baseOpacity = isFilled ? Math.min(0.6 + (cell.count * 0.2), 1) : 0.15;

                    // Interpolate specific for this cell based on column animation
                    // If colAnim goes 0 -> 1:
                    // Filled: base -> 1.0
                    // Empty: base -> base * 2 (pulse)
                    const animatedOpacity = colAnims[c].interpolate({
                        inputRange: [0, 1],
                        outputRange: [baseOpacity, isFilled ? 1 : Math.min(baseOpacity * 2, 0.4)]
                    });

                    colCells.push(
                        <Animated.View
                            key={`${c}-${r}`}
                            style={{
                                width: BLOCK_SIZE,
                                height: BLOCK_SIZE,
                                borderRadius: 3,
                                backgroundColor: color,
                                marginBottom: r === ROWS - 1 ? 0 : BLOCK_MARGIN,
                                opacity: animatedOpacity
                            }}
                        />
                    );
                }
            }
            columns.push(
                <View key={c} style={{ flexDirection: 'column', marginRight: c === COLS - 1 ? 0 : BLOCK_MARGIN }}>
                    {colCells}
                </View>
            );
        }
        return columns;
    };

    const particleCount = recentLogCount > 0 ? Math.min(8, recentLogCount + 3) : 0;

    return (
        <View style={styles.container}>
            <View style={styles.gridContainer}>
                {renderGrid()}
            </View>

            {/* Particles Overlay */}
            <View style={[StyleSheet.absoluteFill, styles.particleContainer]} pointerEvents="none">
                {recentLogCount > 0 && [...Array(particleCount)].map((_, i) => (
                    <Particle key={i} index={i} color={color} />
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        paddingVertical: 4,
        justifyContent: 'center',
        minHeight: 60,
    },
    gridContainer: {
        flexDirection: 'row',
    },
    particleContainer: {
        overflow: 'hidden',
        borderRadius: 6
    }
});

export default EnergyHeatmap;
