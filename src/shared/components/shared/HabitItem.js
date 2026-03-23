import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getSoulAttribute } from '../../theme/constants';
import Bounceable from '../ui/Bounceable';

const HabitItem = memo(({ habit, onCheckIn, onPress }) => {
    const soulColor = getSoulAttribute(habit.color_type).color;

    // 注意：迭代功能已移至 ScheduleView，此处不再需要 onUpgrade
    // Note: Iteration is now handled in ScheduleView, no longer need onUpgrade here

    return (
        <View style={styles.habitCard}>
            <Bounceable
                onPress={() => onCheckIn && onCheckIn(habit.id)}
                scaleTo={0.88}
                contentStyle={[styles.checkBtn, habit.isCheckedToday && styles.checkBtnChecked, { borderColor: soulColor, backgroundColor: habit.isCheckedToday ? soulColor : 'transparent' }]}
            >
                <Ionicons name="checkmark" size={18} color={habit.isCheckedToday ? "#FFF" : "transparent"} />
            </Bounceable>
            <Bounceable
                onPress={() => onPress && onPress(habit)}
                scaleTo={0.97}
                style={{ flex: 1, marginLeft: 12 }}
            >
                <Text style={styles.habitTitle}>{habit.title}</Text>
                <Text style={styles.habitStreak}>🔥 连续 {habit.streak || 0} 天</Text>
            </Bounceable>
        </View>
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
        borderRadius: 12,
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

export default React.memo(HabitItem);
