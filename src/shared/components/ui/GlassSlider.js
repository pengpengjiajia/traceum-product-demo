import React, { useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const GlassSlider = ({
    value,
    onValueChange,
    onSlidingComplete,
    minimumValue = 0,
    maximumValue = 100,
    step = 1,
    leftIcon = 'water-outline',
    rightIcon = 'water',
    label = '全局毛玻璃透视度',
}) => {
    const lastHapticVal = React.useRef(value);

    const handleValueChange = (val) => {
        const rounded = Math.round(val / step) * step;
        // 每变化 10 个单位触发一次触感
        if (Math.abs(rounded - lastHapticVal.current) >= 10) {
            lastHapticVal.current = rounded;
            Haptics.selectionAsync();
        }
        if (onValueChange) onValueChange(rounded);
    };

    const handleSlidingComplete = (val) => {
        const rounded = Math.round(val / step) * step;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (onSlidingComplete) onSlidingComplete(rounded);
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.valText}>{Math.round(value)}</Text>
            </View>

            <View style={styles.sliderRow}>
                <Ionicons name={leftIcon} size={16} color="#B0B0B0" style={{ marginRight: 8 }} />

                <Slider
                    style={styles.slider}
                    value={value}
                    minimumValue={minimumValue}
                    maximumValue={maximumValue}
                    step={step}
                    onValueChange={handleValueChange}
                    onSlidingComplete={handleSlidingComplete}
                    minimumTrackTintColor="#007AFF"
                    maximumTrackTintColor="#E5E5EA"
                    thumbTintColor="#FFFFFF"
                />

                <Ionicons name={rightIcon} size={18} color="#8E8E93" style={{ marginLeft: 8 }} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginVertical: 8,
        paddingHorizontal: 4,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    label: {
        fontSize: 15,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: -0.3,
    },
    valText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#007AFF',
        fontVariant: ['tabular-nums'],
    },
    sliderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    slider: {
        flex: 1,
        height: 40,
    },
});

export default GlassSlider;
