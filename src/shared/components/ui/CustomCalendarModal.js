import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, PanResponder, Animated, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';

const CALENDAR_WIDTH = 288; // 日历网格宽度

const CustomCalendarModal = ({ visible, onClose, onDateSelect, selectedDate, title }) => {
    const [calendarMonth, setCalendarMonth] = useState(new Date());

    // 动画值 - 用于滑动位移
    const slideAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(1)).current;

    // 滑动方向追踪
    const directionRef = useRef(0); // -1=左, 1=右

    // 带动画的月份切换
    const animateToMonth = (direction) => {
        directionRef.current = direction;

        // 先滑出当前月份
        Animated.parallel([
            Animated.timing(slideAnim, {
                toValue: direction * CALENDAR_WIDTH,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(fadeAnim, {
                toValue: 0.3,
                duration: 200,
                useNativeDriver: true,
            })
        ]).start(() => {
            // 更新月份
            setCalendarMonth(prev => {
                const newMonth = new Date(prev);
                newMonth.setMonth(newMonth.getMonth() - direction);
                return newMonth;
            });

            // 重置位置到反方向（准备滑入）
            slideAnim.setValue(-direction * CALENDAR_WIDTH);

            // 新月份滑入
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    friction: 8,
                    tension: 40,
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                })
            ]).start();
        });
    };

    // 切换到上一个月（带动画）
    const goToPreviousMonth = () => {
        animateToMonth(1); // 向右滑 = 上一个月
    };

    // 切换到下一个月（带动画）
    const goToNextMonth = () => {
        animateToMonth(-1); // 向左滑 = 下一个月
    };

    // 滑动手势检测
    const panResponder = useRef(
        PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                // 只有水平滑动超过15px时才响应
                return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 30;
            },
            onPanResponderMove: (_, gestureState) => {
                // 实时跟随手指滑动
                slideAnim.setValue(gestureState.dx);
                // 根据滑动距离调整透明度
                const opacity = 1 - Math.min(Math.abs(gestureState.dx) / CALENDAR_WIDTH, 0.5);
                fadeAnim.setValue(opacity);
            },
            onPanResponderRelease: (_, gestureState) => {
                // 滑动距离超过阈值时切换月份
                if (gestureState.dx > 60 || (gestureState.dx > 20 && gestureState.vx > 0.5)) {
                    // 向右滑动 = 上一个月
                    Animated.parallel([
                        Animated.timing(slideAnim, {
                            toValue: CALENDAR_WIDTH,
                            duration: 150,
                            useNativeDriver: true,
                        }),
                        Animated.timing(fadeAnim, {
                            toValue: 0,
                            duration: 150,
                            useNativeDriver: true,
                        })
                    ]).start(() => {
                        setCalendarMonth(prev => {
                            const newMonth = new Date(prev);
                            newMonth.setMonth(newMonth.getMonth() - 1);
                            return newMonth;
                        });
                        slideAnim.setValue(-CALENDAR_WIDTH);
                        Animated.parallel([
                            Animated.spring(slideAnim, {
                                toValue: 0,
                                friction: 8,
                                tension: 40,
                                useNativeDriver: true,
                            }),
                            Animated.timing(fadeAnim, {
                                toValue: 1,
                                duration: 150,
                                useNativeDriver: true,
                            })
                        ]).start();
                    });
                } else if (gestureState.dx < -60 || (gestureState.dx < -20 && gestureState.vx < -0.5)) {
                    // 向左滑动 = 下一个月
                    Animated.parallel([
                        Animated.timing(slideAnim, {
                            toValue: -CALENDAR_WIDTH,
                            duration: 150,
                            useNativeDriver: true,
                        }),
                        Animated.timing(fadeAnim, {
                            toValue: 0,
                            duration: 150,
                            useNativeDriver: true,
                        })
                    ]).start(() => {
                        setCalendarMonth(prev => {
                            const newMonth = new Date(prev);
                            newMonth.setMonth(newMonth.getMonth() + 1);
                            return newMonth;
                        });
                        slideAnim.setValue(CALENDAR_WIDTH);
                        Animated.parallel([
                            Animated.spring(slideAnim, {
                                toValue: 0,
                                friction: 8,
                                tension: 40,
                                useNativeDriver: true,
                            }),
                            Animated.timing(fadeAnim, {
                                toValue: 1,
                                duration: 150,
                                useNativeDriver: true,
                            })
                        ]).start();
                    });
                } else {
                    // 弹回原位
                    Animated.parallel([
                        Animated.spring(slideAnim, {
                            toValue: 0,
                            friction: 8,
                            useNativeDriver: true,
                        }),
                        Animated.timing(fadeAnim, {
                            toValue: 1,
                            duration: 150,
                            useNativeDriver: true,
                        })
                    ]).start();
                }
            },
        })
    ).current;

    useEffect(() => {
        if (visible) {
            // console.log('[CustomCalendarModal] Modal became VISIBLE. SelectedDate:', selectedDate);
            if (selectedDate) {
                setCalendarMonth(new Date(selectedDate));
            } else {
                setCalendarMonth(new Date());
            }
            // 重置动画状态
            slideAnim.setValue(0);
            fadeAnim.setValue(1);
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
                <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
                <TouchableOpacity activeOpacity={1} onPress={e => e.stopPropagation()}>
                    <View style={styles.container}>
                        {title && <Text style={styles.title}>{title}</Text>}

                        {/* Month Navigation */}
                        <View style={styles.navHeader}>
                            <TouchableOpacity onPress={goToPreviousMonth} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="chevron-back" size={24} color="#FF6B6B" />
                            </TouchableOpacity>
                            <Animated.Text style={[styles.monthTitle, { opacity: fadeAnim }]}>
                                {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
                            </Animated.Text>
                            <TouchableOpacity onPress={goToNextMonth} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                <Ionicons name="chevron-forward" size={24} color="#FF6B6B" />
                            </TouchableOpacity>
                        </View>

                        {/* Weekday Header */}
                        <View style={styles.weekHeader}>
                            {['日', '一', '二', '三', '四', '五', '六'].map((day, i) => (
                                <Text key={i} style={styles.weekDayText}>{day}</Text>
                            ))}
                        </View>

                        {/* Calendar Grid with Swipe Animation - 支持左右滑动切换月份 */}
                        <View style={styles.calendarWrapper}>
                            <Animated.View
                                {...panResponder.panHandlers}
                                style={[
                                    styles.calendarGrid,
                                    {
                                        transform: [{ translateX: slideAnim }],
                                        opacity: fadeAnim,
                                    }
                                ]}
                            >
                                {renderCalendarGrid()}
                            </Animated.View>
                        </View>

                        {/* 滑动提示 */}
                        <Text style={styles.swipeHint}>← 左右滑动切换月份 →</Text>
                    </View>
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.15)',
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
    // 日历容器 - 用于裁剪溢出内容
    calendarWrapper: {
        overflow: 'hidden',
        minHeight: 220,
    },
    // 日历网格区域 - 支持动画
    calendarGrid: {
        minHeight: 220,
    },
    // 滑动提示文字
    swipeHint: {
        textAlign: 'center',
        fontSize: 11,
        color: '#666',
        marginTop: 10,
    },
});

export default CustomCalendarModal;
