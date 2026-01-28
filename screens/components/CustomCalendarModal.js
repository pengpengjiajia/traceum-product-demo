import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const CustomCalendarModal = ({ visible, onClose, onDateSelect, selectedDate, title }) => {
    const [calendarMonth, setCalendarMonth] = useState(new Date());

    useEffect(() => {
        if (visible) {
            console.log('[CustomCalendarModal] Modal became VISIBLE. SelectedDate:', selectedDate);
            if (selectedDate) {
                setCalendarMonth(new Date(selectedDate));
            } else {
                setCalendarMonth(new Date());
            }
        } else {
            // console.log('[CustomCalendarModal] Modal Hidden');
        }
    }, [visible, selectedDate]);

    const renderCalendarGrid = () => {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

        const weeks = [];
        let days = [];

        for (let i = 0; i < firstDay; i++) {
            days.push(<View key={`e${i}`} style={{ flex: 1, height: 36 }} />);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;

            days.push(
                <TouchableOpacity
                    key={day}
                    onPress={() => onDateSelect(dateStr)}
                    style={{
                        flex: 1,
                        height: 36,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: isSelected ? '#FF6B6B' : isToday ? 'rgba(255,107,107,0.15)' : 'transparent',
                        borderRadius: 18,
                    }}
                >
                    <Text style={{
                        fontSize: 15,
                        fontWeight: isToday || isSelected ? 'bold' : 'normal',
                        color: isSelected ? '#FFF' : isToday ? '#FF6B6B' : '#FFF',
                    }}>
                        {day}
                    </Text>
                </TouchableOpacity>
            );

            if ((firstDay + day) % 7 === 0 || day === daysInMonth) {
                while (days.length < 7) {
                    days.push(<View key={`x${days.length}`} style={{ flex: 1, height: 36 }} />);
                }
                weeks.push(
                    <View key={`w${weeks.length}`} style={{ flexDirection: 'row', marginBottom: 2 }}>
                        {days}
                    </View>
                );
                days = [];
            }
        }
        return weeks;
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                activeOpacity={1}
                onPress={onClose}
                style={styles.overlay}
            >
                <TouchableOpacity activeOpacity={1} onPress={e => e.stopPropagation()}>
                    <View style={styles.container}>
                        {title && <Text style={styles.title}>{title}</Text>}

                        {/* Month Navigation */}
                        <View style={styles.navHeader}>
                            <TouchableOpacity onPress={() => {
                                const newMonth = new Date(calendarMonth);
                                newMonth.setMonth(newMonth.getMonth() - 1);
                                setCalendarMonth(newMonth);
                            }}>
                                <Ionicons name="chevron-back" size={24} color="#FF6B6B" />
                            </TouchableOpacity>
                            <Text style={styles.monthTitle}>
                                {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
                            </Text>
                            <TouchableOpacity onPress={() => {
                                const newMonth = new Date(calendarMonth);
                                newMonth.setMonth(newMonth.getMonth() + 1);
                                setCalendarMonth(newMonth);
                            }}>
                                <Ionicons name="chevron-forward" size={24} color="#FF6B6B" />
                            </TouchableOpacity>
                        </View>

                        {/* Weekday Header */}
                        <View style={styles.weekHeader}>
                            {['日', '一', '二', '三', '四', '五', '六'].map((day, i) => (
                                <Text key={i} style={styles.weekDayText}>{day}</Text>
                            ))}
                        </View>

                        {/* Grid */}
                        {renderCalendarGrid()}
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    container: {
        width: 320,
        backgroundColor: '#1C1C1E',
        borderRadius: 16,
        padding: 16,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 10,
    },
    title: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FFF',
        marginBottom: 12,
        alignSelf: 'center',
    },
    navHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    monthTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: '#FF6B6B',
    },
    weekHeader: {
        flexDirection: 'row',
        marginBottom: 6,
    },
    weekDayText: {
        flex: 1,
        textAlign: 'center',
        fontSize: 12,
        color: '#888',
    },
});

export default CustomCalendarModal;
