
import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
    primary: '#4A90E2',
    secondary: '#50E3C2',
    accent: '#FFD700',
    background: '#F5F5F5',
    card: '#FFFFFF',
    primaryText: '#333333',
    secondaryText: '#666666',
    border: '#E0E0E0',
    success: '#34C759', // Green for success
};

const TaskItem = ({ task, onToggle, style }) => {
    const [isChecked, setIsChecked] = useState(false);
    const fadeAnim = useRef(new Animated.Value(1)).current; // Opacity & Scale

    const handlePress = () => {
        setIsChecked(true);
        Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 500, // 0.5s fade out
            useNativeDriver: true,
        }).start(() => {
            onToggle(); // Trigger actual deletion/completion after animation
        });
    };

    return (
        <Animated.View
            style={[
                styles.habitCard,
                style,
                {
                    opacity: fadeAnim,
                    transform: [{ scale: fadeAnim }],
                    marginBottom: 8
                }
            ]}
        >
            <TouchableOpacity
                style={{ padding: 8, marginRight: 4 }}
                onPress={handlePress}
                disabled={isChecked}
            >
                <View style={{
                    width: 24, height: 24, borderRadius: 12, // Round like habits
                    borderWidth: 2,
                    borderColor: isChecked ? COLORS.accent : '#DDD',
                    backgroundColor: isChecked ? COLORS.accent : 'transparent',
                    justifyContent: 'center', alignItems: 'center'
                }}>
                    {isChecked && <Ionicons name="checkmark" size={16} color="#FFF" />}
                </View>
            </TouchableOpacity>

            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                        <Text style={[styles.habitTitle, isChecked && { textDecorationLine: 'line-through', color: '#999' }]}>{task.title}</Text>
                        {/* Generic Task Badge */}
                        <View style={{ backgroundColor: '#F0F0F0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, marginLeft: 6 }}>
                            <Text style={{ fontSize: 10, color: '#999', fontWeight: '600' }}>行动</Text>
                        </View>
                    </View>
                    <Text style={[styles.habitStreak, { color: '#CCC' }]}>一次性任务 (One-off)</Text>
                </View>
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    habitCard: {
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    checkBtn: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#DDD',
        justifyContent: 'center',
        alignItems: 'center',
    },
    habitTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    habitStreak: {
        fontSize: 12,
        color: '#FF9500',
        marginTop: 4,
    },
});

export default TaskItem;
