import React, { useRef, useState, useEffect } from 'react';
import { View, Text, StyleSheet, PanResponder, Animated, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const THUMB_SIZE = 24;

const GlassSlider = ({
    value,
    onValueChange,
    onSlidingComplete,
    minimumValue = 0,
    maximumValue = 100,
    step = 1,
    leftIcon = 'water-outline',
    rightIcon = 'water',
    label = '毛玻璃强度',
    width = Dimensions.get('window').width - 64 // default padding
}) => {
    const trackWidth = width - 40; // Icon paddings
    const [sliderWidth, setSliderWidth] = useState(trackWidth);

    // Convert value to percentage [0, 1]
    const getPercent = (val) => (val - minimumValue) / (maximumValue - minimumValue);

    const pan = useRef(new Animated.Value(getPercent(value) * sliderWidth)).current;

    useEffect(() => {
        // Sync external value changes
        Animated.spring(pan, {
            toValue: getPercent(value) * sliderWidth,
            useNativeDriver: false,
            friction: 9,
            tension: 40
        }).start();
    }, [value, sliderWidth]);

    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: () => true,
            onPanResponderGrant: () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            },
            onPanResponderMove: (_, gestureState) => {
                let newX = gestureState.dx + getPercent(value) * sliderWidth;
                newX = Math.max(0, Math.min(newX, sliderWidth));
                pan.setValue(newX);

                const ratio = newX / sliderWidth;
                let newVal = minimumValue + ratio * (maximumValue - minimumValue);
                newVal = Math.round(newVal / step) * step;

                if (onValueChange) {
                    onValueChange(newVal);
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                let newX = gestureState.dx + getPercent(value) * sliderWidth;
                newX = Math.max(0, Math.min(newX, sliderWidth));
                const ratio = newX / sliderWidth;
                let newVal = minimumValue + ratio * (maximumValue - minimumValue);
                newVal = Math.round(newVal / step) * step;

                Haptics.selectionAsync();

                if (onSlidingComplete) {
                    onSlidingComplete(newVal);
                }
            }
        })
    ).current;

    return (
        <View style={[styles.container, { width }]}>
            <View style={styles.header}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.valText}>{Math.round(value)}</Text>
            </View>

            <View style={styles.trackContainer}>
                <Ionicons name={leftIcon} size={16} color="#B0B0B0" style={{ marginRight: 12 }} />

                <View
                    style={styles.trackWrapper}
                    onLayout={(e) => setSliderWidth(e.nativeEvent.layout.width)}
                >
                    {/* Background Track */}
                    <View style={styles.trackBg} />

                    {/* Active Track */}
                    <Animated.View style={[styles.trackActive, { width: pan }]} />

                    {/* Thumb */}
                    <Animated.View
                        {...panResponder.panHandlers}
                        style={[
                            styles.thumbWrapper,
                            { transform: [{ translateX: pan }] }
                        ]}
                    >
                        <BlurView intensity={80} tint="light" style={styles.thumb}>
                            <View style={styles.thumbInner} />
                        </BlurView>
                    </Animated.View>
                </View>

                <Ionicons name={rightIcon} size={20} color="#8E8E93" style={{ marginLeft: 12 }} />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        marginVertical: 12,
        alignSelf: 'center',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
        paddingHorizontal: 4,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1C1C1E',
        letterSpacing: -0.3,
    },
    valText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#007AFF',
        fontVariant: ['tabular-nums'],
    },
    trackContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    trackWrapper: {
        flex: 1,
        height: 40,
        justifyContent: 'center',
    },
    trackBg: {
        position: 'absolute',
        left: 0, right: 0,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#E5E5EA',
    },
    trackActive: {
        position: 'absolute',
        left: 0,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#007AFF',
    },
    thumbWrapper: {
        position: 'absolute',
        left: -THUMB_SIZE / 2,
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        justifyContent: 'center',
        alignItems: 'center',
        // Shadow for the thumb
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
        elevation: 4,
    },
    thumb: {
        width: THUMB_SIZE,
        height: THUMB_SIZE,
        borderRadius: THUMB_SIZE / 2,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255, 255, 255, 0.8)',
    },
    thumbInner: {
        flex: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
    }
});

export default GlassSlider;
