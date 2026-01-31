
import React, { useState, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, RefreshControl, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinchGestureHandler, State, Swipeable } from 'react-native-gesture-handler';

// Components
import TimelineItem from './components/TimelineItem';
import MinimalistProjectCard from './components/MinimalistProjectCard';
import CalendarHeatmap from '../../../screens/components/CalendarHeatmap';

// Utils & Theme
import { useTheme } from '../../../context/ThemeContext';
import { getSoulAttribute } from '../../../screens/constants';
import { calculateStreak } from './utils';

const { width } = Dimensions.get('window');

const ScheduleView = ({
    scheduleData,
    onOpenCreateHabit,
    onOpenPlanDetail,
    COLORS
}) => {
    const {
        plans, habitLogs, goalMilestones, refreshing, onRefresh,
        handleDeletePlan, handleCheckIn, handleSkipHabit, handleDelayHabit, toggleMilestone
    } = scheduleData;

    const { theme } = useTheme();

    // View Modes
    const [projectViewMode, setProjectViewMode] = useState('timeline');
    const [heatmapMode, setHeatmapMode] = useState('year');

    // Timeline Zoom State
    const [dayWidth, setDayWidth] = useState(50);
    const [isTimelineScrollEnabled, setIsTimelineScrollEnabled] = useState(true);
    const timelineScrollViewRef = useRef(null);
    const baseScaleRef = useRef(50);
    const scrollOffsetRef = useRef(0);

    // Pinch Handler
    const onPinchGestureEvent = Animated.event(
        [{ nativeEvent: { scale: new Animated.Value(1) } }],
        {
            useNativeDriver: false, listener: (e) => {
                const scale = e.nativeEvent.scale;
                let newWidth = baseScaleRef.current * scale;
                if (newWidth < 20) newWidth = 20;
                if (newWidth > 150) newWidth = 150;
                setDayWidth(newWidth);
            }
        }
    );

    const onPinchHandlerStateChange = (event) => {
        if (event.nativeEvent.state === State.BEGAN) {
            baseScaleRef.current = dayWidth;
            setIsTimelineScrollEnabled(false);
        } else if (event.nativeEvent.state === State.END) {
            setIsTimelineScrollEnabled(true);
        }
    };


    // Aggregate logs for Heatmap
    const allHabitLogs = useMemo(() => {
        const dateColors = {};
        Object.entries(habitLogs).forEach(([planId, dateSet]) => {
            const plan = plans.find(p => p.id === planId);
            const colorType = plan ? (plan.color_type || 'pure') : 'pure';
            dateSet.forEach(date => {
                if (!dateColors[date]) dateColors[date] = [];
                dateColors[date].push(colorType);
            });
        });
        return dateColors;
    }, [habitLogs, plans]);


    // Prepare Unified Actions List
    const unifiedActions = useMemo(() => {
        const todayDate = new Date();
        const todayStr = todayDate.toISOString().split('T')[0];
        const currentJsDay = todayDate.getDay();

        const habits = plans.filter(p => {
            if (p.type !== 'habit') return false;
            if (p.status === 'done') return false;

            const isChecked = habitLogs[p.id]?.has(todayStr);
            if (isChecked) return true;

            const freqType = p.frequency_type || 'daily';
            if (freqType === 'daily') return true;
            if (freqType === 'weekly') {
                if (!p.frequency_value) return true;
                return p.frequency_value.split(',').includes(String(currentJsDay));
            }
            if (freqType === 'interval') {
                if (!p.frequency_value) return true;
                const interval = parseInt(p.frequency_value);
                if (isNaN(interval) || interval <= 0) return true;

                const startD = p.start_date ? new Date(p.start_date) : new Date(p.created_at);
                startD.setHours(0, 0, 0, 0);
                const todayD = new Date();
                todayD.setHours(0, 0, 0, 0);

                const diffTime = todayD.getTime() - startD.getTime();
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays < 0) return false;

                if (diffDays % interval === 0) return true;

                // Overdue check
                const daysSinceLastDue = diffDays % interval;
                if (daysSinceLastDue > 0) {
                    const lastDueDateObj = new Date(todayD);
                    lastDueDateObj.setDate(todayD.getDate() - daysSinceLastDue);
                    const lastDueDateStr = lastDueDateObj.toISOString().split('T')[0];

                    const logs = habitLogs[p.id];
                    if (!logs || !logs.has(lastDueDateStr)) {
                        p._overdueDate = lastDueDateStr;
                        return true;
                    }
                }
                return false;
            }
            return true;
        });

        const tasks = Object.values(goalMilestones).flat().filter(m => m.type === 'checklist' && !m.is_completed);

        return [
            ...habits.map(h => ({
                ...h,
                _class: 'habit',
                _soul: getSoulAttribute(h.color_type),
                _isChecked: habitLogs[h.id]?.has(todayStr),
                _streak: calculateStreak(h.id, habitLogs),
                _subtitle: calculateStreak(h.id, habitLogs) > 0 ? `连续坚持 ${calculateStreak(h.id, habitLogs)} 天 🔥` : '加油，开始新的坚持！'
            })),
            ...tasks.map(t => ({
                ...t,
                _class: 'task',
                _soul: { color: '#8E8E93', label: '任务', desc: 'Task' },
                _isChecked: false,
                _streak: 0,
                _subtitle: '一次性任务'
            }))
        ];
    }, [plans, habitLogs, goalMilestones]);


    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: COLORS.background }}
            contentContainerStyle={{ paddingBottom: 100 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
            {/* --- Long Term Goals (Vision) --- */}
            <View style={styles.planSection}>
                <View style={styles.planSectionHeader}>
                    <Ionicons name="telescope-outline" size={20} color="#333" />
                    <Text style={styles.planSectionTitle}>长期目标 (Goals)</Text>

                    <TouchableOpacity onPress={() => onOpenPlanDetail && onOpenPlanDetail(null, 'goal')}>
                        <Ionicons name="add" size={20} color={COLORS.accent} />
                    </TouchableOpacity>
                </View>

                {plans.filter(p => p.type === 'goal').length > 0 ? (
                    plans.filter(p => p.type === 'goal').map(item => (
                        <MinimalistProjectCard
                            key={item.id}
                            item={item}
                            onPress={() => onOpenPlanDetail(item, 'goal')}
                            theme={theme}
                            COLORS={COLORS}
                        />
                    ))
                ) : (
                    <Text style={styles.emptyTextSmall}>暂无长期目标</Text>
                )}
            </View>

            {/* --- Personal Projects & Timeline --- */}
            <View style={styles.planSection}>
                <View style={styles.planSectionHeader}>
                    <Ionicons name="briefcase-outline" size={20} color="#333" />
                    <Text style={styles.planSectionTitle}>个人项目 ({projectViewMode === 'timeline' ? 'Timeline' : 'List'})</Text>

                    <TouchableOpacity
                        style={styles.viewSwitchBtn}
                        onPress={() => setProjectViewMode(prev => prev === 'timeline' ? 'list' : 'timeline')}
                    >
                        <Text style={styles.viewSwitchText}>
                            {projectViewMode === 'timeline' ? 'Timeline' : 'List'}
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => onOpenPlanDetail && onOpenPlanDetail(null, 'project')}>
                        <Ionicons name="add" size={20} color={COLORS.accent} />
                    </TouchableOpacity>
                </View>

                {/* Timeline Mode */}
                {projectViewMode === 'timeline' && plans.filter(p => p.type === 'project').length > 0 && (
                    <View style={{ height: 180, marginBottom: 12 }}>
                        <PinchGestureHandler
                            onGestureEvent={onPinchGestureEvent}
                            onHandlerStateChange={onPinchHandlerStateChange}
                        >
                            <Animated.ScrollView
                                ref={timelineScrollViewRef}
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                scrollEnabled={isTimelineScrollEnabled}
                                onScroll={(e) => scrollOffsetRef.current = e.nativeEvent.contentOffset.x}
                                scrollEventThrottle={16}
                            >
                                <View>
                                    <View style={{ flexDirection: 'row', height: 30, borderBottomWidth: 1, borderBottomColor: '#EEE' }}>
                                        {Array.from({ length: 60 }).map((_, i) => {
                                            const d = new Date();
                                            d.setDate(d.getDate() - 7 + i);
                                            const isToday = d.toISOString().split('T')[0] === new Date().toISOString().split('T')[0];
                                            return (
                                                <View key={i} style={{ width: dayWidth, justifyContent: 'center', alignItems: 'center', backgroundColor: isToday ? '#F0F8FF' : 'transparent' }}>
                                                    <Text style={{ fontSize: 10, color: isToday ? COLORS.accent : '#999', fontWeight: isToday ? '700' : '400' }}>
                                                        {d.getDate()}/{d.getMonth() + 1}
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                    <View style={{ paddingTop: 10 }}>
                                        {plans.filter(p => p.type === 'project').map(project => {
                                            const minDate = new Date();
                                            minDate.setDate(minDate.getDate() - 7);
                                            return (
                                                <TimelineItem
                                                    key={project.id}
                                                    item={project}
                                                    timelineStart={minDate}
                                                    dayWidth={dayWidth}
                                                    milestones={goalMilestones[project.id] || []}
                                                    onPress={() => onOpenPlanDetail(project)}
                                                    onUpdate={() => {
                                                        // Placeholder: Real update logic handled by item pan release + refresh
                                                        onRefresh();
                                                    }}
                                                />
                                            );
                                        })}
                                    </View>
                                </View>
                            </Animated.ScrollView>
                        </PinchGestureHandler>
                    </View>
                )}

                {/* List Mode */}
                {projectViewMode === 'list' && (plans.filter(p => p.type === 'project').length > 0 ? (
                    plans.filter(p => p.type === 'project').map(item => (
                        <MinimalistProjectCard
                            key={item.id}
                            item={item}
                            onPress={() => onOpenPlanDetail(item)}
                            theme={theme}
                            COLORS={COLORS}
                        />
                    ))
                ) : (
                    <Text style={styles.emptyTextSmall}>暂无个人项目</Text>
                ))}
            </View>


            {/* --- Actions Section --- */}
            <View style={styles.planSection}>
                <View style={styles.planSectionHeader}>
                    <Ionicons name="bicycle-outline" size={20} color="#333" />
                    <Text style={styles.planSectionTitle}>今日行动 (Actions)</Text>

                    <TouchableOpacity
                        style={styles.viewSwitchBtn}
                        onPress={() => {
                            const modes = ['year', 'month', 'week'];
                            const nextIndex = (modes.indexOf(heatmapMode) + 1) % modes.length;
                            setHeatmapMode(modes[nextIndex]);
                        }}
                    >
                        <Text style={styles.viewSwitchText}>{heatmapMode.toUpperCase()}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => onOpenCreateHabit()}>
                        <Ionicons name="add" size={20} color={COLORS.accent} />
                    </TouchableOpacity>
                </View>

                <View style={{ marginBottom: 4, paddingHorizontal: 10 }}>
                    <CalendarHeatmap values={allHabitLogs} mode={heatmapMode} />
                </View>

                {unifiedActions.length === 0 ? (
                    <Text style={styles.emptyTextSmall}>暂无今日行动</Text>
                ) : (
                    unifiedActions.map(item => {
                        const isOverdue = !!item._overdueDate;
                        return (
                            <View key={`${item._class}-${item.id}`} style={{ marginBottom: 10 }}>
                                {isOverdue && (
                                    <View style={styles.overdueBanner}>
                                        <Text style={{ color: '#FF3B30', fontSize: 12 }}>上次任务未完成</Text>
                                        <View style={{ flexDirection: 'row', gap: 12 }}>
                                            <TouchableOpacity onPress={() => handleSkipHabit(item, item._overdueDate)}>
                                                <Text style={{ color: '#8E8E93', fontSize: 12 }}>放弃</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity onPress={() => handleDelayHabit(item, item._overdueDate)}>
                                                <Text style={{ color: '#FF3B30', fontSize: 12 }}>顺延</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}

                                <Swipeable
                                    renderRightActions={() => (
                                        <View style={styles.deleteAction}>
                                            <TouchableOpacity onPress={() => handleDeletePlan(item.id)}>
                                                <Ionicons name="trash" size={24} color="#FFF" />
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                >
                                    <TouchableOpacity
                                        style={styles.actionCard}
                                        onPress={() => item._class === 'habit' ? onOpenPlanDetail(item, 'habit') : {}}
                                    >
                                        <TouchableOpacity
                                            style={[styles.checkbox, item._isChecked && styles.checkboxChecked]}
                                            onPress={() => item._class === 'habit' ? handleCheckIn(item.id, new Date().toISOString().split('T')[0]) : toggleMilestone(item.id)}
                                        >
                                            {item._isChecked && <Ionicons name="checkmark" size={16} color="#FFF" />}
                                        </TouchableOpacity>

                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.actionTitle, item._isChecked && styles.actionTitleDone]}>{item.title}</Text>
                                            <Text style={{ fontSize: 12, color: '#999' }}>{item._subtitle}</Text>
                                        </View>
                                    </TouchableOpacity>
                                </Swipeable>
                            </View>
                        )
                    })
                )}
            </View>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    planSection: {
        backgroundColor: '#FFF',
        marginHorizontal: 16,
        marginTop: 16,
        borderRadius: 12,
        padding: 16,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
    },
    planSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    planSectionTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginLeft: 8,
    },
    viewSwitchBtn: {
        marginRight: 12,
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: '#F0F0F0',
        borderRadius: 8
    },
    viewSwitchText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#666'
    },
    emptyTextSmall: {
        color: '#999',
        fontSize: 13,
        fontStyle: 'italic',
        textAlign: 'center',
        marginTop: 8,
    },
    overdueBanner: {
        backgroundColor: '#FFEFEE',
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: -8,
        paddingBottom: 12,
        zIndex: -1,
    },
    actionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        padding: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#F0F0F0'
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#E5E5EA',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    checkboxChecked: {
        backgroundColor: '#34C759',
        borderColor: '#34C759',
    },
    actionTitle: {
        fontSize: 16,
        color: '#333',
    },
    actionTitleDone: {
        color: '#999',
        textDecorationLine: 'line-through',
    },
    deleteAction: {
        backgroundColor: '#FF3B30',
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingRight: 20,
        width: 80,
        height: '100%',
        borderRadius: 12,
    }
});

export default ScheduleView;
