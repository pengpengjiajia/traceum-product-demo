
import React, { useRef, useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions, Animated, Easing } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, addDays, startOfWeek } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HOUR_HEIGHT = 60;
const TIME_LABEL_WIDTH = 50;
const HEADER_HEIGHT = 50;
const COLUMN_WIDTH = (SCREEN_WIDTH - TIME_LABEL_WIDTH) / 3.5; // Show ~3.5 days

const ActionWeekView = ({ actions, habitLogs, onActionPress, currentDate }) => {
    const scrollViewRef = useRef(null);
    const headerScrollViewRef = useRef(null);
    const [weekStart, setWeekStart] = useState(startOfWeek(currentDate || new Date(), { weekStartsOn: 1 }));

    // Generate week days
    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

    // Filter actions for each day
    // Note: We need a helper to filter actions for each specific day of the week
    // Since 'actions' prop here might be all plans, or already filtered?
    // The previous design filtered actions in ScheduleView for 'today'.
    // We need 'all plans' to filter for the week.
    // Assuming 'actions' passed here are ALL active plans.

    const getActionsForDay = (date) => {
        // 过滤指定日期需要显示的行动
        // 只显示已安排时间的行动（有 start_time 和 end_time）
        if (!actions) return [];

        const dateStr = format(date, 'yyyy-MM-dd');
        const dayOfWeek = date.getDay(); // 0-6 (周日=0)

        return actions.filter(p => {
            // 只显示行动类型 (habit)
            if (p.type !== 'habit') return false;
            // 必须有时间安排才能在日历中显示
            if (!p.start_time || !p.end_time) return false;
            // 排除已完成的
            if (p.status === 'done') return false;

            // 检查日期范围
            const start = p.start_date ? new Date(p.start_date) : new Date(p.created_at);
            start.setHours(0, 0, 0, 0);
            const checkDate = new Date(date);
            checkDate.setHours(0, 0, 0, 0);

            if (checkDate < start) return false;

            if (p.end_date) {
                const end = new Date(p.end_date);
                end.setHours(0, 0, 0, 0);
                if (checkDate > end) return false;
            }

            // 检查重复频率
            const type = p.frequency_type || 'daily';
            if (type === 'daily') return true;
            if (type === 'weekly') {
                if (!p.frequency_value) return true;
                return p.frequency_value.split(',').includes(String(dayOfWeek));
            }
            if (type === 'interval') {
                const interval = parseInt(p.frequency_value);
                if (!interval || interval <= 0) return true;
                const diff = Math.floor((checkDate - start) / (1000 * 60 * 60 * 24));
                return diff >= 0 && (diff % interval === 0);
            }
            return true;
        });
    };

    // Calculate position for an action
    const getPosition = (time) => {
        if (!time) return 0;
        const [h, m] = time.split(':').map(Number);
        return (h + m / 60) * HOUR_HEIGHT;
    };

    // Render Event Block
    const renderEvent = (action, dayIndex) => {
        const top = getPosition(action.start_time);
        const bottom = getPosition(action.end_time);
        const height = Math.max(bottom - top, 30);

        return (
            <TouchableOpacity
                key={action.id}
                style={[
                    styles.eventBlock,
                    {
                        top,
                        height,
                        backgroundColor: (action.color || '#007AFF') + '20',
                        borderLeftColor: action.color || '#007AFF'
                    }
                ]}
                onPress={() => onActionPress(action)}
            >
                <Text style={styles.eventTitle} numberOfLines={1}>{action.title}</Text>
            </TouchableOpacity>
        );
    };

    // Current Time Line
    const CurrentTimeLine = () => {
        const now = new Date();
        const minutes = now.getHours() * 60 + now.getMinutes();
        const top = (minutes / 60) * HOUR_HEIGHT;
        return (
            <View style={[styles.currentTimeLine, { top }]} />
        );
    };

    return (
        <View style={styles.container}>
            {/* Header: Days */}
            <View style={styles.headerContainer}>
                <View style={{ width: TIME_LABEL_WIDTH }} />
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    ref={headerScrollViewRef}
                    scrollEventThrottle={16}
                    scrollEnabled={false} // Controlled by main scroll? Or sync?
                // Currently let's sync them or just put header inside main if simplest
                >
                    {weekDays.map((day, i) => (
                        <View key={i} style={[styles.headerCell, { width: COLUMN_WIDTH }]}>
                            <Text style={styles.headerDayText}>{format(day, 'EEE', { locale: zhCN })}</Text>
                            <View style={[
                                styles.headerDateCircle,
                                isSameDay(day, new Date()) && styles.headerDateCircleActive
                            ]}>
                                <Text style={[
                                    styles.headerDateText,
                                    isSameDay(day, new Date()) && styles.headerDateTextActive
                                ]}>{format(day, 'd')}</Text>
                            </View>
                        </View>
                    ))}
                </ScrollView>
            </View>

            {/* Body: Time + Grid */}
            <ScrollView
                style={styles.bodyScrollView}
                ref={scrollViewRef}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.bodyContainer}>
                    {/* Time Labels */}
                    <View style={styles.timeLabelColumn}>
                        {Array.from({ length: 24 }).map((_, h) => (
                            <View key={h} style={styles.timeLabelCell}>
                                <Text style={styles.timeLabelText}>{h.toString().padStart(2, '0')}:00</Text>
                            </View>
                        ))}
                    </View>

                    {/* Grid Columns */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        onScroll={Animated.event(
                            [{ nativeEvent: { contentOffset: { x: new Animated.Value(0) } } }],
                            {
                                useNativeDriver: false, listener: (e) => {
                                    headerScrollViewRef.current?.scrollTo({ x: e.nativeEvent.contentOffset.x, animated: false });
                                }
                            }
                        )}
                        scrollEventThrottle={16}
                    >
                        {weekDays.map((day, dayIdx) => {
                            const dayActions = getActionsForDay(day);
                            return (
                                <View key={dayIdx} style={[styles.dayColumn, { width: COLUMN_WIDTH }]}>
                                    {/* Grid Lines */}
                                    {Array.from({ length: 24 }).map((_, h) => (
                                        <View key={h} style={styles.gridCell} />
                                    ))}

                                    {/* Events */}
                                    {dayActions.map(action => renderEvent(action, dayIdx))}

                                    {/* Current Time Line (Only if today) */}
                                    {isSameDay(day, new Date()) && <CurrentTimeLine />}
                                </View>
                            );
                        })}
                    </ScrollView>
                </View>
            </ScrollView>
        </View>
    );
};

const isSameDay = (d1, d2) => {
    return d1.getDate() === d2.getDate() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getFullYear() === d2.getFullYear();
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    headerContainer: {
        flexDirection: 'row',
        height: HEADER_HEIGHT,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#fff',
        zIndex: 10,
    },
    headerCell: {
        justifyContent: 'center',
        alignItems: 'center',
        height: HEADER_HEIGHT,
        borderRightWidth: 1,
        borderRightColor: '#f5f5f5',
    },
    headerDayText: {
        fontSize: 12,
        color: '#999',
        marginBottom: 2,
    },
    headerDateCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerDateCircleActive: {
        backgroundColor: '#007AFF',
    },
    headerDateText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
    },
    headerDateTextActive: {
        color: '#fff',
    },
    bodyScrollView: {
        flex: 1,
    },
    bodyContainer: {
        flexDirection: 'row',
    },
    timeLabelColumn: {
        width: TIME_LABEL_WIDTH,
        backgroundColor: '#fafafa',
    },
    timeLabelCell: {
        height: HOUR_HEIGHT,
        justifyContent: 'flex-start', // Align to top line
        alignItems: 'center',
        paddingTop: 0, // Align with grid line? Usually label is centered on line or above line
        // Standard: Label is centered on the line (top: -10).
        // Here simplified: Top of cell.
    },
    timeLabelText: {
        fontSize: 10,
        color: '#999',
        transform: [{ translateY: -6 }], // Move up to align with line
        backgroundColor: '#fafafa',
    },
    dayColumn: {
        borderRightWidth: 1,
        borderRightColor: '#f0f0f0',
        position: 'relative',
    },
    gridCell: {
        height: HOUR_HEIGHT,
        borderBottomWidth: 1,
        borderBottomColor: '#f5f5f5',
    },
    eventBlock: {
        position: 'absolute',
        left: 2,
        right: 2,
        borderRadius: 4,
        padding: 2,
        borderLeftWidth: 3,
        overflow: 'hidden',
    },
    eventTitle: {
        fontSize: 10,
        color: '#333',
        fontWeight: '600',
    },
    currentTimeLine: {
        position: 'absolute',
        left: 0,
        right: 0,
        height: 2,
        backgroundColor: 'red',
        zIndex: 10,
    },
});

export default ActionWeekView;
