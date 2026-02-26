import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const BOX_SIZE = 16; // Smaller boxes for Year view compatibility
const GAP = 3;
const MONTH_BOX_SIZE = 36; // Keep original size for Month view
const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

import { getSoulAttribute } from '../../theme/constants';

// Helper to parse hex to rgb array
const hexToRgb = (hex) => {
    hex = hex.replace('#', '');
    if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
    const bigint = parseInt(hex, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return [r, g, b];
};

const CalendarHeatmap = ({
    values = {},
    mode = 'month', // 'week', 'month', 'year'
    endDate = new Date(),
    onModeChange,
    colors, // Receive theme colors
    boxSize // Optional override
}) => {
    // Determine box size based on mode or prop
    const effectiveBoxSize = boxSize || (mode === 'month' ? MONTH_BOX_SIZE : BOX_SIZE);

    // ... (rest of the code using effectiveBoxSize instead of constants where appropriate)

    // Helper: Mix colors based on task purity
    // values[date] is now expected to be an array of types: ['pure', 'muddy', 'pure']
    const getMixedColor = (types) => {
        if (!types || types.length === 0) return colors ? colors.line : '#EAEDF0';

        const WHITE = [255, 255, 255];

        let totalR = 0, totalG = 0, totalB = 0;
        let count = 0;

        types.forEach(t => {
            const attr = getSoulAttribute(t);
            const rgb = hexToRgb(attr.color || '#8E8E93'); // Fallback to grey

            totalR += rgb[0];
            totalG += rgb[1];
            totalB += rgb[2];
            count++;
        });

        if (count === 0) return '#EAEDF0';

        // Average Base Color
        const baseR = totalR / count;
        const baseG = totalG / count;
        const baseB = totalB / count;

        // Intensity (Depth) based on Count
        let intensity = 0.3;
        if (count >= 2) intensity = 0.55;
        if (count >= 3) intensity = 0.8;
        if (count >= 4) intensity = 1.0;

        // Mix Base Color with White
        const r = Math.round(baseR * intensity + WHITE[0] * (1 - intensity));
        const g = Math.round(baseG * intensity + WHITE[1] * (1 - intensity));
        const b = Math.round(baseB * intensity + WHITE[2] * (1 - intensity));
        return `rgb(${r}, ${g}, ${b})`;
    };

    // Helper: Generate Year Data (GitHub Style: Col=Week, Row=Day)
    const yearGrid = useMemo(() => {
        if (mode !== 'year') return [];

        const today = new Date(endDate);
        const startOfYear = new Date(today.getFullYear(), 0, 1);

        // Adjust start to previous Sunday to aling columns
        const dayOffset = startOfYear.getDay();
        const startDate = new Date(startOfYear);
        startDate.setDate(startDate.getDate() - dayOffset);

        const cols = [];
        let currentDate = new Date(startDate);

        // Generate 53 weeks
        for (let i = 0; i < 53; i++) {
            const week = [];
            for (let j = 0; j < 7; j++) {
                const dateStr = currentDate.toISOString().split('T')[0];
                week.push(dateStr);
                currentDate.setDate(currentDate.getDate() + 1);
            }
            cols.push(week);
        }
        return cols;
    }, [mode, endDate]);

    // Helper: Generate Month Data (Calendar Grid)
    const monthGrid = useMemo(() => {
        if (mode !== 'month') return [];
        const year = endDate.getFullYear();
        const month = endDate.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstDayOfWeek = new Date(year, month, 1).getDay();

        const _weeks = [];
        let currentWeek = Array(firstDayOfWeek).fill(null);

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            currentWeek.push(dateStr);
            if (currentWeek.length === 7) {
                _weeks.push(currentWeek);
                currentWeek = [];
            }
        }
        if (currentWeek.length > 0) {
            while (currentWeek.length < 7) currentWeek.push(null);
            _weeks.push(currentWeek);
        }
        return _weeks;
    }, [mode, endDate]);

    // Helper: Generate Week Data
    const weekGrid = useMemo(() => {
        if (mode !== 'week') return [];
        const today = new Date(); // Always show current week for now, or relative to endDate
        const dayOfWeek = today.getDay();
        const startDate = new Date(today);
        startDate.setDate(today.getDate() - dayOfWeek);

        const week = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date(startDate);
            d.setDate(startDate.getDate() + i);
            week.push(d.toISOString().split('T')[0]);
        }
        return week;
    }, [mode]);
    // ...

    const renderYearView = () => (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: GAP }}>
                {yearGrid.map((week, wIndex) => (
                    <View key={wIndex} style={{ gap: GAP }}>
                        {week.map((dateStr, dIndex) => (
                            <View
                                key={dateStr}
                                style={{
                                    width: effectiveBoxSize,
                                    height: effectiveBoxSize,
                                    borderRadius: 2, // Slightly rounded squares
                                    backgroundColor: getMixedColor(values[dateStr]),
                                }}
                            />
                        ))}
                    </View>
                ))}
            </View>
        </ScrollView>
    );

    const renderMonthView = () => (
        <View style={{ gap: GAP, alignSelf: 'center' }}>
            {monthGrid.map((week, wIndex) => (
                <View key={wIndex} style={styles.row}>
                    {week.map((dateStr, dIndex) => {
                        if (!dateStr) return <View key={dIndex} style={{ width: effectiveBoxSize, height: effectiveBoxSize }} />;
                        const isToday = dateStr === new Date().toISOString().split('T')[0];
                        return (
                            <View key={dIndex} style={[
                                styles.boxBase,
                                {
                                    width: effectiveBoxSize,
                                    height: effectiveBoxSize,
                                    backgroundColor: getMixedColor(values[dateStr])
                                },
                                isToday && styles.boxTodaySmall // Optional: Highlight today border
                            ]} />
                        );
                    })}
                </View>
            ))}
        </View>
    );

    const renderWeekView = () => (
        <View style={{ gap: GAP, alignSelf: 'center' }}>
            <View style={styles.row}>
                {weekGrid.map((dateStr, i) => {
                    const isToday = dateStr === new Date().toISOString().split('T')[0];
                    return (
                        <View key={i} style={[
                            styles.boxBase,
                            {
                                width: effectiveBoxSize,
                                height: effectiveBoxSize,
                                backgroundColor: getMixedColor(values[dateStr])
                            },
                            isToday && styles.boxTodaySmall
                        ]} />
                    );
                })}
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            {mode === 'year' && renderYearView()}
            {mode === 'month' && renderMonthView()}
            {mode === 'week' && renderWeekView()}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        // backgroundColor: '#FFF', // Removed static background
        padding: 5, // Reduced padding
        borderRadius: 12,
        alignItems: 'center',
    },
    row: {
        flexDirection: 'row',
        gap: GAP, // Use gap for spacing between items in a row
    },
    boxBase: {
        borderRadius: 4, // More rounded for larger boxes
        justifyContent: 'center',
        alignItems: 'center',
    },
    boxTodaySmall: {
        borderWidth: 2, // Thicker border
        borderColor: '#34C759', // Green border for Today
    },
});

export default CalendarHeatmap;
