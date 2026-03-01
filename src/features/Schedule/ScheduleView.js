
import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, RefreshControl, Dimensions, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinchGestureHandler, State, Swipeable } from 'react-native-gesture-handler';

// Components
import TimelineItem from './components/TimelineItem';
import MinimalistProjectCard from './components/MinimalistProjectCard';
import CalendarHeatmap from '@shared/components/charts/CalendarHeatmap';
import ActionCalendarView from './components/ActionCalendarView';
import ActionWeekView from './components/ActionWeekView';
import ActionMonthView from './components/ActionMonthView';

// Utils & Theme
import { useTheme } from '@shared/context/ThemeContext';
import { getSoulAttribute } from '@shared/theme/constants';
import { calculateStreak } from './utils';
import { iterateAction } from '@shared/database';

const { width } = Dimensions.get('window');

const ScheduleView = ({
    scheduleTab = 'action',
    scheduleData,
    onOpenCreateHabit,
    onOpenPlanDetail,
    onCreateAction,
    onEventTimeUpdate,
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
    const [actionViewMode, setActionViewMode] = useState('calendar'); // 'list' | 'calendar' - 默认日历视图

    // Timeline Zoom State
    const [dayWidth, setDayWidth] = useState(50);
    const [isTimelineScrollEnabled, setIsTimelineScrollEnabled] = useState(true);
    const timelineScrollViewRef = useRef(null);
    const baseScaleRef = useRef(50);
    const scrollX = useRef(new Animated.Value(0)).current; // Track Horizontal Scroll
    const TIMELINE_DAYS_BEFORE = 30; // 前后各30天
    const TIMELINE_DAYS_AFTER = 30;
    const TIMELINE_TOTAL_DAYS = TIMELINE_DAYS_BEFORE + TIMELINE_DAYS_AFTER + 1; // 61天

    // 跳转到今日（使今日在屏幕中央）
    const scrollToToday = useCallback(() => {
        const screenWidth = 350; // 大约屏幕宽度
        const todayOffset = TIMELINE_DAYS_BEFORE * dayWidth - (screenWidth / 2) + (dayWidth / 2);
        timelineScrollViewRef.current?.scrollTo({ x: Math.max(0, todayOffset), animated: true });
    }, [dayWidth]);

    // 页面加载时自动滚动到今日
    useEffect(() => {
        // 延迟执行以确保 ScrollView 已渲染
        const timer = setTimeout(() => {
            const screenWidth = 350;
            const todayOffset = TIMELINE_DAYS_BEFORE * dayWidth - (screenWidth / 2) + (dayWidth / 2);
            timelineScrollViewRef.current?.scrollTo({ x: Math.max(0, todayOffset), animated: false });
        }, 100);
        return () => clearTimeout(timer);
    }, []); // 只在首次加载时执行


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
            if (freqType === 'one_time') {
                if (!p.start_date) return false;
                // Only show if start_date is today
                // Assuming start_date is YYYY-MM-DD or ISO
                return p.start_date.split('T')[0] === todayStr;
            }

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
        <View style={{ flex: 1, backgroundColor: COLORS.background }}>
            {/* --- Personal Projects & Timeline --- */}
            {scheduleTab === 'project' && (
                <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 8 }}>
                    <View style={{
                        flex: 1,
                        backgroundColor: '#FFF',
                        borderRadius: 36,
                        overflow: 'hidden',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: -4 },
                        shadowOpacity: 0.1,
                        shadowRadius: 12,
                        elevation: 5,
                    }}>
                        <View style={[styles.planSectionHeader, { paddingTop: 14, paddingHorizontal: 28, paddingBottom: 14, marginBottom: 0 }]}>
                            <Text style={{ fontSize: 26, fontWeight: '800', color: COLORS.primaryText, letterSpacing: -0.5 }}>个人项目</Text>

                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                {/* Unified View Controls Pill */}
                                <View style={{
                                    flexDirection: 'row',
                                    backgroundColor: '#F0F0F5',
                                    borderRadius: 10,
                                    padding: 2,
                                    marginRight: 12,
                                }}>
                                    {/* Main View Switcher */}
                                    <TouchableOpacity
                                        style={{
                                            width: 28,
                                            height: 28,
                                            backgroundColor: '#FFF',
                                            borderRadius: 8,
                                            justifyContent: 'center',
                                            alignItems: 'center',
                                            shadowColor: '#000',
                                            shadowOffset: { width: 0, height: 1 },
                                            shadowOpacity: 0.08,
                                            shadowRadius: 2,
                                            elevation: 2,
                                        }}
                                        onPress={() => setProjectViewMode(prev => prev === 'timeline' ? 'list' : 'timeline')}
                                    >
                                        <Ionicons
                                            name={projectViewMode === 'timeline' ? 'git-commit' : 'list'}
                                            size={14}
                                            color={'#333'}
                                        />
                                    </TouchableOpacity>

                                    {/* Contextual Action (Today) / Label */}
                                    {projectViewMode === 'timeline' ? (
                                        <TouchableOpacity
                                            style={{
                                                minWidth: 28,
                                                height: 28,
                                                borderRadius: 8,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                marginLeft: 2,
                                                paddingHorizontal: 4,
                                            }}
                                            onPress={scrollToToday}
                                        >
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#666' }}>今日</Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <View
                                            style={{
                                                minWidth: 28,
                                                height: 28,
                                                borderRadius: 8,
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                marginLeft: 2,
                                                paddingHorizontal: 4,
                                            }}
                                        >
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: '#666' }}>列表</Text>
                                        </View>
                                    )}
                                </View>

                                {/* Prominent Add Button */}
                                <TouchableOpacity
                                    style={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 20,
                                        backgroundColor: '#FFF',
                                        shadowColor: "#000",
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 6,
                                        elevation: 2,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                    onPress={() => onOpenPlanDetail && onOpenPlanDetail(null, 'project')}
                                >
                                    <Ionicons name="add" size={24} color="#1C1C1E" style={{ marginLeft: 1, marginBottom: 1 }} />
                                </TouchableOpacity>
                            </View>
                        </View>
                        <ScrollView
                            style={{ flex: 1 }}
                            contentContainerStyle={{ flexGrow: 1 }}
                            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                        >

                            {/* Timeline Mode */}
                            {projectViewMode === 'timeline' && plans.filter(p => p.type === 'project').length > 0 && (
                                <View style={{ marginBottom: 12, paddingHorizontal: 16 }}>
                                    <PinchGestureHandler
                                        onGestureEvent={onPinchGestureEvent}
                                        onHandlerStateChange={onPinchHandlerStateChange}
                                    >
                                        <Animated.ScrollView
                                            ref={timelineScrollViewRef}
                                            horizontal
                                            showsHorizontalScrollIndicator={false}
                                            scrollEnabled={isTimelineScrollEnabled}
                                            onScroll={Animated.event(
                                                [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                                                { useNativeDriver: false }
                                            )}
                                            scrollEventThrottle={16}
                                        >
                                            <View>
                                                <View style={{ flexDirection: 'row', height: 30, borderBottomWidth: 1, borderBottomColor: '#EEE' }}>
                                                    {Array.from({ length: TIMELINE_TOTAL_DAYS }).map((_, i) => {
                                                        const d = new Date();
                                                        d.setDate(d.getDate() - TIMELINE_DAYS_BEFORE + i);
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
                                                        minDate.setDate(minDate.getDate() - TIMELINE_DAYS_BEFORE);
                                                        return (
                                                            <TimelineItem
                                                                key={project.id}
                                                                item={project}
                                                                timelineStart={minDate}
                                                                dayWidth={dayWidth}
                                                                scrollX={scrollX}
                                                                milestones={goalMilestones[project.id] || []}
                                                                onPress={() => onOpenPlanDetail(project)}
                                                                COLORS={COLORS}
                                                                onUpdate={() => {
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
                            {projectViewMode === 'list' && (
                                <View style={{ paddingHorizontal: 16, paddingBottom: 24 }}>
                                    {plans.filter(p => p.type === 'project').length > 0 ? (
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
                                    )}
                                </View>
                            )}
                        </ScrollView>
                    </View>
                </View>
            )}


            {/* --- Actions Section --- */}
            {scheduleTab === 'action' && (
                <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 8 }}>
                    <View style={{
                        flex: 1,
                        backgroundColor: '#FFF',
                        borderRadius: 36,
                        overflow: 'hidden',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: -4 },
                        shadowOpacity: 0.1,
                        shadowRadius: 12,
                        elevation: 5,
                    }}>
                        <View style={[styles.planSectionHeader, { paddingTop: 14, paddingHorizontal: 28, paddingBottom: 14, marginBottom: 0 }]}>
                            <Text style={{ fontSize: 26, fontWeight: '800', color: COLORS.primaryText, letterSpacing: -0.5 }}>行动</Text>

                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                {/* List <-> Calendar Toggle Button */}
                                <TouchableOpacity
                                    style={{
                                        width: 36,
                                        height: 36,
                                        backgroundColor: '#FFF',
                                        borderRadius: 18,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 6,
                                        elevation: 2,
                                        marginRight: 8,
                                    }}
                                    onPress={() => setActionViewMode(actionViewMode === 'list' ? 'calendar' : 'list')}
                                >
                                    <Ionicons
                                        name={actionViewMode === 'list' ? 'list' : 'calendar'}
                                        size={16}
                                        color={'#1C1C1E'}
                                    />
                                </TouchableOpacity>

                                {/* Contextual Mode (Day/Week/Month/Year) Text Toggle Button */}
                                <TouchableOpacity
                                    style={{
                                        minWidth: 36,
                                        height: 36,
                                        paddingHorizontal: 12,
                                        backgroundColor: '#FFF',
                                        borderRadius: 18,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        shadowColor: '#000',
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 6,
                                        elevation: 2,
                                        marginRight: 12,
                                    }}
                                    onPress={() => {
                                        if (actionViewMode === 'list') {
                                            const modes = ['year', 'month', 'week'];
                                            const nextIndex = (modes.indexOf(heatmapMode) + 1) % modes.length;
                                            setHeatmapMode(modes[nextIndex]);
                                        } else {
                                            // 日 → 周 → 月 → 日 循环
                                            const calModes = ['calendar', 'week', 'month'];
                                            const idx = calModes.indexOf(actionViewMode);
                                            setActionViewMode(calModes[(idx + 1) % calModes.length]);
                                        }
                                    }}
                                >
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#1C1C1E' }}>
                                        {actionViewMode === 'list'
                                            ? (heatmapMode === 'year' ? '年' : heatmapMode === 'month' ? '月' : '周')
                                            : (actionViewMode === 'calendar' ? '日' : actionViewMode === 'week' ? '周' : '月')
                                        }
                                    </Text>
                                </TouchableOpacity>

                                {/* Prominent Add Button */}
                                <TouchableOpacity
                                    style={{
                                        width: 36,
                                        height: 36,
                                        backgroundColor: '#FFF',
                                        borderRadius: 18,
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        shadowColor: "#000",
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 6,
                                        elevation: 2,
                                    }}
                                    onPress={() => onOpenCreateHabit()}
                                >
                                    <Ionicons name="add" size={22} color={'#1C1C1E'} style={{ marginLeft: 1, marginBottom: 1 }} />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Heatmap: 仅在列表视图显示 */}
                        {actionViewMode === 'list' && (
                            <View style={{ marginBottom: 4, paddingHorizontal: 26 }}>
                                <CalendarHeatmap values={allHabitLogs} mode={heatmapMode} boxSize={16} />
                            </View>
                        )}

                        {/* 日历视图 */}
                        {actionViewMode === 'calendar' && (
                            <View style={{ flex: 1, paddingHorizontal: 16 }}>
                                <ActionCalendarView
                                    actions={unifiedActions}
                                    onActionPress={(action) => onOpenPlanDetail(action, 'habit')}
                                    onRefresh={onRefresh}
                                    onCreateAction={onCreateAction}
                                    onEventTimeUpdate={onEventTimeUpdate}
                                    COLORS={COLORS}
                                />
                            </View>
                        )}

                        {/* 周视图 */}
                        {actionViewMode === 'week' && (
                            <View style={{ flex: 1 }}>
                                <ActionWeekView
                                    actions={plans}
                                    habitLogs={habitLogs}
                                    onActionPress={(action) => onOpenPlanDetail(action, 'habit')}
                                    currentDate={new Date()}
                                />
                            </View>
                        )}

                        {/* 月视图 */}
                        {actionViewMode === 'month' && (
                            <View style={{ flex: 1 }}>
                                <ActionMonthView
                                    actions={plans}
                                    onActionPress={(action) => onOpenPlanDetail(action, 'habit')}
                                    onDayPress={(date) => {
                                        // 点击日期 → 切换到日视图
                                        setActionViewMode('calendar');
                                    }}
                                />
                            </View>
                        )}

                        {/* 列表视图 */}
                        {actionViewMode === 'list' && (
                            <ScrollView
                                style={{ flex: 1 }}
                                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
                                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                            >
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
                                                        <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8 }}>
                                                            {/* 迭代按钮：仅对关联了项目的行动显示 */}
                                                            {item.parent_id && (
                                                                <TouchableOpacity
                                                                    onPress={() => {
                                                                        Alert.prompt(
                                                                            '迭代行动',
                                                                            '输入新行动的名称（原行动将自动完结）',
                                                                            async (newTitle) => {
                                                                                if (newTitle && newTitle.trim()) {
                                                                                    await iterateAction(item.id, newTitle.trim());
                                                                                    onRefresh();
                                                                                }
                                                                            },
                                                                            'plain-text',
                                                                            item.title + ' v2'
                                                                        );
                                                                    }}
                                                                    style={styles.iterateAction}
                                                                >
                                                                    <Ionicons name="git-branch-outline" size={20} color="#FFF" />
                                                                    <Text style={{ color: '#FFF', fontSize: 10, marginTop: 4 }}>迭代</Text>
                                                                </TouchableOpacity>
                                                            )}
                                                            <View style={styles.deleteAction}>
                                                                <TouchableOpacity onPress={() => handleDeletePlan(item.id)}>
                                                                    <Ionicons name="trash" size={24} color="#FFF" />
                                                                </TouchableOpacity>
                                                            </View>
                                                        </View>
                                                    )}
                                                >
                                                    <TouchableOpacity
                                                        style={[styles.actionCard, { borderWidth: 1, borderColor: COLORS.line || '#E5E5EA' }]}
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
                                        );
                                    })
                                )}
                            </ScrollView>
                        )}
                    </View>
                </View >
            )}

            {/* --- Long Term Goals (Vision) --- */}
            {
                scheduleTab === 'goal' && (
                    <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 8 }}>
                        <View style={{
                            flex: 1,
                            backgroundColor: '#FFF',
                            borderRadius: 36,
                            overflow: 'hidden',
                            shadowColor: '#000',
                            shadowOffset: { width: 0, height: -4 },
                            shadowOpacity: 0.1,
                            shadowRadius: 12,
                            elevation: 5,
                        }}>
                            <View style={[styles.planSectionHeader, { paddingTop: 14, paddingHorizontal: 28, paddingBottom: 14, marginBottom: 0 }]}>
                                <Text style={{ fontSize: 26, fontWeight: '800', color: COLORS.primaryText, letterSpacing: -0.5 }}>长期目标</Text>

                                <TouchableOpacity
                                    style={{
                                        width: 40,
                                        height: 40,
                                        borderRadius: 20,
                                        backgroundColor: '#FFF',
                                        shadowColor: "#000",
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 6,
                                        elevation: 2,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                    onPress={() => onOpenPlanDetail && onOpenPlanDetail(null, 'goal')}
                                >
                                    <Ionicons name="add" size={24} color="#1C1C1E" style={{ marginLeft: 1, marginBottom: 1 }} />
                                </TouchableOpacity>
                            </View>
                            <ScrollView
                                style={{ flex: 1 }}
                                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
                                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                            >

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
                            </ScrollView>
                        </View>
                    </View>
                )
            }
        </View >
    );
};

const styles = StyleSheet.create({
    sectionCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingTop: 16,
        minHeight: Dimensions.get('window').height * 0.7,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 5,
    },
    planSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        paddingHorizontal: 16,
    },
    planSectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#1A1A1A',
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
    // New Mode Switch Styles
    modeSwitchContainer: {
        flexDirection: 'row',
        backgroundColor: '#F0F0F0',
        borderRadius: 8,
        padding: 2,
        marginRight: 12,
        alignItems: 'center',
    },
    modeSwitchItem: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 6,
    },
    modeSwitchItemActive: {
        backgroundColor: '#FFF',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 1,
    },
    modeDivider: {
        width: 1,
        height: 12,
        backgroundColor: '#DDD',
        marginHorizontal: 1,
    },
    modeSwitchText: {
        fontSize: 12,
        color: '#999',
        fontWeight: '500',
    },
    modeSwitchTextActive: {
        color: '#333',
        fontWeight: '600',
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
        padding: 16,
        borderRadius: 16,
        marginBottom: 2, // Spacing for shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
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
        alignItems: 'center',
        width: 60,
        height: '100%',
        borderRadius: 12,
    },
    iterateAction: {
        backgroundColor: '#007AFF',
        justifyContent: 'center',
        alignItems: 'center',
        width: 60,
        height: '100%',
        borderRadius: 12,
        marginRight: 8,
    },
});

export default ScheduleView;
