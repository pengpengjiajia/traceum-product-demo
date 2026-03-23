import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Modal, StyleSheet, PanResponder, Animated, Dimensions, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useAdaptiveColors from '@shared/hooks/useAdaptiveColors';
import Bounceable from './Bounceable';

const CALENDAR_WIDTH = 288; // 日历网格宽度
const { height: SCREEN_H } = Dimensions.get('window');

const CustomCalendarModal = ({ visible, onClose, onDateSelect, selectedDate, title }) => {
    const [calendarMonth, setCalendarMonth] = useState(new Date());
    const [showYearMonthPicker, setShowYearMonthPicker] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
    const [pickerMonth, setPickerMonth] = useState(new Date().getMonth());
    const ac = useAdaptiveColors('schedule');

    // 动画值 - 用于滑动位移
    const slideAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(1)).current;

    // 铺开动画值
    const animProgress = useRef(new Animated.Value(0)).current; // 0 = 收起, 1 = 展开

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
            onStartShouldSetPanResponderCapture: () => false,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                // 只有水平滑动明显超过垂直时才响应，提高阈值避免误拦截点击
                return Math.abs(gestureState.dx) > 20 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5;
            },
            onMoveShouldSetPanResponderCapture: () => false,
            // 允许子组件（TouchableOpacity 日期按钮）获取响应器
            onPanResponderTerminationRequest: () => true,
            onShouldBlockNativeResponder: () => false,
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
            if (selectedDate) {
                setCalendarMonth(new Date(selectedDate));
            } else {
                setCalendarMonth(new Date());
            }
            // 重置动画状态
            slideAnim.setValue(0);
            fadeAnim.setValue(1);
            // 铺开动画
            animProgress.setValue(0);
            Animated.spring(animProgress, {
                toValue: 1,
                friction: 7,
                tension: 80,
                useNativeDriver: true,
            }).start();
        }
    }, [visible, selectedDate]);

    const handleClose = () => {
        Animated.timing(animProgress, {
            toValue: 0,
            duration: 220,
            useNativeDriver: true,
        }).start(() => {
            setIsRendered(false);
            onClose();
        });
    };

    // 插值动画值
    const modalScale = animProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0.01, 1],
    });
    const modalOpacity = animProgress.interpolate({
        inputRange: [0, 0.4, 1],
        outputRange: [0, 1, 1],
    });
    const overlayOpacity = animProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
    });
    // 从上方偏移到中心
    const modalTranslateY = animProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [-SCREEN_H * 0.15, 0],
    });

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
                <Bounceable
                    key={day}
                    onPress={() => onDateSelect(dateStr)}
                    style={{
                        flex: 1,
                        height: 36,
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: isSelected ? '#FF6B6B' : isToday ? 'rgba(255,107,107,0.12)' : 'transparent',
                        borderRadius: 20,
                    }}
                >
                    <Text style={{
                        fontSize: 15,
                        fontWeight: isToday || isSelected ? 'bold' : 'normal',
                        color: isSelected ? '#FFF' : isToday ? '#FF6B6B' : ac.text1,
                    }}>
                        {day}
                    </Text>
                </Bounceable>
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

    // 控制渲染（关闭动画结束后才卸载）
    const [isRendered, setIsRendered] = useState(false);

    useEffect(() => {
        if (visible) {
            setIsRendered(true);
        }
    }, [visible]);

    if (!isRendered) return null;

    return (
        <Modal
            visible={isRendered}
            animationType="none"
            transparent={true}
            statusBarTranslucent={true}
            onRequestClose={handleClose}
        >
            <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
                <Bounceable
                    style={StyleSheet.absoluteFill}
                   
                    onPress={handleClose}
                />
                <Animated.View style={[styles.container, {
                    backgroundColor: ac.cardBg,
                    transform: [
                        { scale: modalScale },
                        { translateY: modalTranslateY },
                    ],
                    opacity: modalOpacity,
                }]}>
                    {title && <Text style={[styles.title, { color: ac.text1 }]}>{title}</Text>}

                    {/* Month Navigation */}
                    <View style={styles.navHeader}>
                        <Bounceable onPress={goToPreviousMonth} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="chevron-back" size={24} color="#FF6B6B" />
                        </Bounceable>
                        <Bounceable
                            onPress={() => {
                                setPickerYear(calendarMonth.getFullYear());
                                setPickerMonth(calendarMonth.getMonth());
                                setShowYearMonthPicker(!showYearMonthPicker);
                            }}
                            hitSlop={{ top: 6, bottom: 6, left: 10, right: 10 }}
                        >
                            <Animated.Text style={[styles.monthTitle, { opacity: fadeAnim }]}>
                                {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
                            </Animated.Text>
                        </Bounceable>
                        <Bounceable onPress={goToNextMonth} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <Ionicons name="chevron-forward" size={24} color="#FF6B6B" />
                        </Bounceable>
                    </View>

                    {showYearMonthPicker ? (
                        /* 年月选择器 */
                        <View style={{ height: 240 }}>
                            <View style={{ flexDirection: 'row', height: 200 }}>
                                {/* 年列 */}
                                <ScrollView
                                    style={{ flex: 1 }}
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={{ paddingVertical: 80 }}
                                >
                                    {Array.from({ length: 41 }, (_, i) => 2000 + i).map(year => (
                                        <Bounceable
                                            key={year}
                                            onPress={() => setPickerYear(year)}
                                            style={{
                                                paddingVertical: 8, alignItems: 'center',
                                                backgroundColor: pickerYear === year ? 'rgba(255,107,107,0.10)' : 'transparent',
                                                borderRadius: 10, marginHorizontal: 8, marginVertical: 1,
                                            }}
                                        >
                                            <Text style={{
                                                fontSize: 17,
                                                fontWeight: pickerYear === year ? '700' : '400',
                                                color: pickerYear === year ? '#FF6B6B' : ac.text1,
                                            }}>{year}年</Text>
                                        </Bounceable>
                                    ))}
                                </ScrollView>
                                {/* 月列 */}
                                <ScrollView
                                    style={{ flex: 1 }}
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={{ paddingVertical: 80 }}
                                >
                                    {Array.from({ length: 12 }, (_, i) => i).map(month => (
                                        <Bounceable
                                            key={month}
                                            onPress={() => setPickerMonth(month)}
                                            style={{
                                                paddingVertical: 8, alignItems: 'center',
                                                backgroundColor: pickerMonth === month ? 'rgba(255,107,107,0.10)' : 'transparent',
                                                borderRadius: 10, marginHorizontal: 8, marginVertical: 1,
                                            }}
                                        >
                                            <Text style={{
                                                fontSize: 17,
                                                fontWeight: pickerMonth === month ? '700' : '400',
                                                color: pickerMonth === month ? '#FF6B6B' : ac.text1,
                                            }}>{month + 1}月</Text>
                                        </Bounceable>
                                    ))}
                                </ScrollView>
                            </View>
                            <Bounceable
                                onPress={() => {
                                    setCalendarMonth(new Date(pickerYear, pickerMonth, 1));
                                    setShowYearMonthPicker(false);
                                }}
                                style={{
                                    alignSelf: 'center', paddingHorizontal: 32, paddingVertical: 8,
                                    backgroundColor: '#FF6B6B', borderRadius: 16, marginTop: 6,
                                }}
                            >
                                <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '600' }}>确定</Text>
                            </Bounceable>
                        </View>
                    ) : (
                        <>

                    {/* Weekday Header */}
                    <View style={styles.weekHeader}>
                        {['日', '一', '二', '三', '四', '五', '六'].map((day, i) => (
                            <Text key={i} style={styles.weekDayText}>{day}</Text>
                        ))}
                    </View>

                    {/* Calendar Grid with Swipe Animation */}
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
                        </>
                    )}
                </Animated.View>
            </Animated.View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    fullScreenOverlay: {
        ...StyleSheet.absoluteFillObject,
        zIndex: 9999,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.25)',
    },
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.25)',
    },
    container: {
        width: 320,
        backgroundColor: '#FFF',
        borderRadius: 24,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
        elevation: 8,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1C1C1E',
        marginBottom: 14,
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
        fontWeight: '700',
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
        color: '#8E8E93',
        fontWeight: '500',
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
        color: '#B0B0B0',
        marginTop: 12,
    },
});

export default CustomCalendarModal;
