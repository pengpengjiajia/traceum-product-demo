import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Bounceable from '../ui/Bounceable';

const TaskItem = ({
    task,
    isChecked,
    onToggle,
    onPress
}) => {
    return (
        <View style={styles.card}>
            <Bounceable
                onPress={() => onToggle && onToggle(task)}
                scaleTo={0.88}
                contentStyle={[
                    styles.checkBtn,
                    isChecked && styles.checkBtnChecked,
                    { borderColor: '#007AFF', backgroundColor: isChecked ? '#007AFF' : 'transparent' }
                ]}
            >
                <Ionicons name="checkmark" size={18} color={isChecked ? "#FFF" : "transparent"} />
            </Bounceable>

            <Bounceable
                onPress={() => onPress && onPress(task)}
                scaleTo={0.97}
                contentStyle={styles.contentContainer}
            >
                <Text style={[styles.title, isChecked && styles.textDone]}>{task.title}</Text>
                <Text style={styles.meta}>
                    {task.due_date ? task.due_date : '随时'}
                    {task.postponed_count > 0 && ` · 延期 ${task.postponed_count} 次`}
                </Text>
            </Bounceable>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        // Shadow to match HabitItem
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
        marginRight: 12,
    },
    checkBtnChecked: {
        borderWidth: 0,
    },
    contentContainer: {
        flex: 1,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    textDone: {
        color: '#999',
        textDecorationLine: 'line-through', // Optional
    },
    meta: {
        fontSize: 12,
        color: '#999',
    },
});

export default TaskItem;
