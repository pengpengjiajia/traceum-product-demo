import React, { useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';

// Default Constants
const DEF_BLOCK_SIZE = 10;
const DEF_BLOCK_MARGIN = 4;
const DEF_COLS = 13; // 91 days
const DEF_ROWS = 7;

// Timezone-safe local date formatter
const formatLocalDate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

// Parse 'YYYY-MM-DD' as local date (not UTC)
const parseLocalDate = (str) => {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
};

/**
 * Particle Component (Standard Animated)
 */
const Particle = React.memo(({ color, index }) => {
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
});

/**
 * EnergyHeatmap (Standard Animated + View Grid)
 * No Reanimated, No SVG for robust animation.
 */
const EnergyHeatmap = React.memo(({
    logs = [],
    color = '#007AFF',
    cols = DEF_COLS,
    rows = DEF_ROWS,
    blockSize = DEF_BLOCK_SIZE,
    blockMargin = DEF_BLOCK_MARGIN,
    startDate = null,
    maxDays = null,
    horizontal = false, // true = row-first (week rows), false = column-first
}) => {
    // 1. Logs Processing
    const effectiveDays = maxDays || (cols * rows);

    const recentLogCount = useMemo(() => {
        return logs.length;
    }, [logs]);

    const heatmapData = useMemo(() => {
        const counts = {};
        let start;
        if (startDate) {
            start = parseLocalDate(startDate);
        } else {
            start = new Date();
            start.setDate(start.getDate() - (effectiveDays - 1));
            start.setHours(0, 0, 0, 0);
        }

        for (let i = 0; i < effectiveDays; i++) {
            const d = new Date(start);
            d.setDate(d.getDate() + i);
            const dateStr = formatLocalDate(d);
            counts[dateStr] = 0;
        }

        logs.forEach(log => {
            const dateStr = log.date;
            if (counts[dateStr] !== undefined) {
                counts[dateStr] += 1;
            }
        });
        return counts;
    }, [logs, effectiveDays, startDate]);

    // 2. Animations — animate per-row when horizontal, per-col otherwise
    const animCount = horizontal ? rows : cols;
    const animValues = useRef([...Array(animCount)].map(() => new Animated.Value(0))).current;

    useEffect(() => {
        if (recentLogCount > 0) {
            const animations = animValues.map(anim => {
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
            animValues.forEach(anim => anim.setValue(0));
        }
    }, [recentLogCount]);

    // 3. Render Grid (memoized to avoid rebuilding 91+ View nodes)
    const gridColumns = useMemo(() => {
        const cells = [];
        let gridStart;
        if (startDate) {
            gridStart = parseLocalDate(startDate);
        } else {
            gridStart = new Date();
            gridStart.setDate(gridStart.getDate() - (effectiveDays - 1));
            gridStart.setHours(0, 0, 0, 0);
        }

        for (let d = 0; d < effectiveDays; d++) {
            const date = new Date(gridStart);
            date.setDate(date.getDate() + d);
            const dateStr = formatLocalDate(date);
            const count = heatmapData[dateStr] || 0;
            cells.push({ date: dateStr, count });
        }

        // Render columns
        const columns = [];
        for (let c = 0; c < cols; c++) {
            const colCells = [];
            for (let r = 0; r < rows; r++) {
                // horizontal: row-first (r*cols+c), vertical: col-first (c*rows+r)
                const index = horizontal ? (r * cols + c) : (c * rows + r);
                const animIdx = horizontal ? r : c;
                if (index < effectiveDays && index < cells.length) {
                    const cell = cells[index];
                    const isFilled = cell.count > 0;
                    const baseOpacity = isFilled ? Math.min(0.6 + (cell.count * 0.2), 1) : 0.15;

                    const animatedOpacity = animValues[animIdx].interpolate({
                        inputRange: [0, 1],
                        outputRange: [baseOpacity, isFilled ? 1 : Math.min(baseOpacity * 2, 0.4)]
                    });

                    colCells.push(
                        <Animated.View
                            key={`${c}-${r}`}
                            style={{
                                width: blockSize,
                                height: blockSize,
                                borderRadius: Math.max(2, blockSize * 0.3),
                                backgroundColor: color,
                                marginBottom: r === rows - 1 ? 0 : blockMargin,
                                opacity: animatedOpacity
                            }}
                        />
                    );
                } else {
                    // Empty spacer for cells beyond maxDays
                    colCells.push(
                        <View key={`${c}-${r}`} style={{
                            width: blockSize, height: blockSize,
                            marginBottom: r === rows - 1 ? 0 : blockMargin,
                        }} />
                    );
                }
            }
            columns.push(
                <View key={c} style={{ flexDirection: 'column', marginRight: c === cols - 1 ? 0 : blockMargin }}>
                    {colCells}
                </View>
            );
        }
        return columns;
    }, [heatmapData, cols, rows, blockSize, blockMargin, color, effectiveDays, startDate, animValues, horizontal]);

    const particleCount = recentLogCount > 0 ? Math.min(8, recentLogCount + 3) : 0;

    return (
        <View style={styles.container}>
            <View style={styles.gridContainer}>
                {gridColumns}
            </View>

            {/* Particles Overlay */}
            <View style={[StyleSheet.absoluteFill, styles.particleContainer]} pointerEvents="none">
                {recentLogCount > 0 && [...Array(particleCount)].map((_, i) => (
                    <Particle key={i} index={i} color={color} />
                ))}
            </View>
        </View>
    );
});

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
