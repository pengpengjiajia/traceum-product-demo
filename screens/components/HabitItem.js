import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { getSoulAttribute } from '../constants';

const HabitItem = memo(({ habit, onUpgrade, onCheckIn, onPress }) => {
    const soulColor = getSoulAttribute(habit.color_type).color;

    const renderRightActions = (progress, dragX) => {
        return (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, marginLeft: 8 }}>
                <TouchableOpacity
                    onPress={() => onUpgrade && onUpgrade(habit)}
                    style={{
                        backgroundColor: '#007AFF',
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: 80,
                        height: '100%',
                        borderRadius: 16,
                    }}
                >
                    <Ionicons name="rocket-outline" size={24} color="#FFF" style={{ marginBottom: 4 }} />
                    <Text style={{ color: '#FFF', fontSize: 10, fontWeight: 'bold' }}>完结并升级</Text>
                </TouchableOpacity>
            </View>
        );
    };

    return (
        <Swipeable renderRightActions={renderRightActions}>
            <View style={styles.habitCard}>
                <TouchableOpacity
                    style={[styles.checkBtn, habit.isCheckedToday && styles.checkBtnChecked, { borderColor: habit.isCheckedToday ? soulColor : soulColor, backgroundColor: habit.isCheckedToday ? soulColor : 'transparent' }]}
                    onPress={() => onCheckIn && onCheckIn(habit.id)}
                >
                    <Ionicons name="checkmark" size={18} color={habit.isCheckedToday ? "#FFF" : "transparent"} />
                </TouchableOpacity>
                <TouchableOpacity style={{ flex: 1, marginLeft: 12 }} onPress={() => onPress && onPress(habit)}>
                    <Text style={styles.habitTitle}>{habit.title}</Text>
                    <Text style={styles.habitStreak}>🔥 连续 {habit.streak || 0} 天</Text>
                </TouchableOpacity>
            </View>
        </Swipeable>
    );
});

const styles = StyleSheet.create({
    habitCard: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    checkBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkBtnChecked: {
        borderWidth: 0,
    },
    habitTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    habitStreak: {
        fontSize: 12,
        color: '#FF9500',
    }
});

export default HabitItem;
