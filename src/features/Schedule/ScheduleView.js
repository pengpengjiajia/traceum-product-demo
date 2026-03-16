
import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinchGestureHandler, State, Swipeable } from 'react-native-gesture-handler';

// 组件导入
import ActionCalendarView from './components/ActionCalendarView';
import ActionWeekView from './components/ActionWeekView';
import ActionMonthView from './components/ActionMonthView';
import DaseinView from './components/DaseinView';

// 工具 & 主题
import { useTheme } from '@shared/context/ThemeContext';

import { shouldShowActionOnDate } from './utils/actionDateFilter';
import { enrichActionForDisplay, sortActionsByTime } from './utils/actionHelpers';

// Apple 日历/提醒事项同步
import {
    requestAllPermissions,
    batchSyncActions,
    fetchAppleCalendarEvents,
    checkPermissions,
} from '@shared/services/appleSync';

const { width } = Dimensions.get('window');

/**
 * ScheduleView - 规划主视图
 * 
 * 2 主视图架构：
 * - dasein: 统一规划视图（今日+全局合并）
 * - action: 行动视图（含日/周/月子切换）
 */
const ScheduleView = ({
    viewMode = 'dasein',
    actionSubView = 'calendar',
    onChangeSubView,
    scheduleData,
    onOpenCreateHabit,
    onOpenPlanDetail,
    onCreateAction,
    onEventTimeUpdate,
    onSwitchToAction,
    navigation,
    COLORS,
    onSearch,
    onAdd,
    graphData,
    selectedDate,
    onDateChange,
}) => {
    const {
        plans, habitLogs, onRefresh,
        handleDeletePlan, handleCheckIn, handleSkipHabit, handleDelayHabit
    } = scheduleData;

    const { theme } = useTheme();

    // Sub-tab animation (3 segments: calendar=0, week=1, month=2)
    const subTabAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const segMap = { calendar: 0, week: 1, month: 2 };
        Animated.spring(subTabAnim, {
            toValue: segMap[actionSubView] ?? 0,
            useNativeDriver: true,
            bounciness: 4,
            speed: 12,
        }).start();
    }, [actionSubView]);

    // =============================================
    // 日历/周/月视图需要的统一行动列表
    // =============================================
    const unifiedActions = useMemo(() => {
        const todayStr = selectedDate || new Date().toISOString().split('T')[0];

        const habits = plans.filter(p => {
            // 已打卡的始终显示
            const isChecked = habitLogs[p.id]?.has(todayStr);
            if (isChecked && p.type === 'habit' && p.status !== 'done' && p.status !== 'farewell') return true;

            // 使用共享的日期+频率过滤
            if (!shouldShowActionOnDate(p, todayStr)) {
                // 额外逻辑：间隔行动的逾期检查
                if (p.type === 'habit' && p.status !== 'done' && p.status !== 'farewell' &&
                    p.frequency_type === 'interval' && p.frequency_value) {
                    const interval = parseInt(p.frequency_value);
                    if (interval > 0) {
                        const startD = p.start_date ? new Date(p.start_date + 'T00:00:00') : new Date(p.created_at);
                        startD.setHours(0, 0, 0, 0);
                        const todayD = new Date(); todayD.setHours(0, 0, 0, 0);
                        const diffDays = Math.floor((todayD - startD) / (1000 * 60 * 60 * 24));
                        if (diffDays >= 0) {
                            const daysSinceLastDue = diffDays % interval;
                            if (daysSinceLastDue > 0) {
                                const lastDueDateObj = new Date(todayD);
                                lastDueDateObj.setDate(todayD.getDate() - daysSinceLastDue);
                                const lastDueDateStr = lastDueDateObj.toISOString().split('T')[0];
                                const logs = habitLogs[p.id];
                                if (!logs || !logs.has(lastDueDateStr)) {
                                    p._overdueDate = lastDueDateStr;
                                    return true; // 逾期未完成，仍然显示
                                }
                            }
                        }
                    }
                }
                return false;
            }
            return true;
        });

        const mapped = habits.map(h => enrichActionForDisplay(h, plans, habitLogs, todayStr));
        return sortActionsByTime(mapped);
    }, [plans, habitLogs, selectedDate]);

    // =============================================
    // Apple 日历/提醒事项同步
    // =============================================
    const [appleEvents, setAppleEvents] = useState([]);

    useEffect(() => {
        // 同步只在 action 视图触发（日/周/月都属于 action）
        if (viewMode !== 'action') return;

        const todayStr = new Date().toISOString().split('T')[0];
        let isMounted = true;

        const doSync = async () => {
            try {
                // 0. 检查用户偏好（AsyncStorage）
                const AsyncStorage = require('@react-native-async-storage/async-storage').default;
                const [calPref, remPref] = await Promise.all([
                    AsyncStorage.getItem('apple_sync_calendar'),
                    AsyncStorage.getItem('apple_sync_reminders'),
                ]);
                const wantCalendar = calPref === 'true';
                const wantReminders = remPref === 'true';

                if (!wantCalendar && !wantReminders) return; // 用户未开启任何同步

                // 1. 检查权限（不主动弹窗，首次由设置页触发）
                const perms = await checkPermissions();

                // 2. 如果有日历权限且用户开启 → 读取 Apple 日历事件展示在时间轴上
                if (wantCalendar && perms.calendar) {
                    const events = await fetchAppleCalendarEvents(todayStr);
                    if (isMounted) setAppleEvents(events);
                }

                // 3. 按用户偏好 + 权限 批量同步
                if ((wantCalendar && perms.calendar) || (wantReminders && perms.reminders)) {
                    await batchSyncActions(unifiedActions, todayStr, {
                        syncCalendar: wantCalendar && perms.calendar,
                        syncReminders: wantReminders && perms.reminders,
                    });
                }
            } catch (e) {
                console.warn('Apple 同步失败:', e);
            }
        };

        // 延迟执行，避免阻塞渲染
        const timer = setTimeout(doSync, 500);
        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, [viewMode, unifiedActions]);

    // 行动子视图标题映射
    const subViewTitles = { calendar: '行动', week: '本周', month: '本月' };

    // =============================================
    // 渲染
    // =============================================
    return (
        <View style={{ flex: 1, backgroundColor: 'transparent' }}>

            {/* --- 统一规划视图（此在 + 全局合并） --- */}
            {viewMode === 'dasein' && (
                <DaseinView
                    plans={plans}
                    habitLogs={habitLogs}
                    unifiedActions={unifiedActions}
                    onRefresh={onRefresh}
                    onOpenPlanDetail={onOpenPlanDetail}
                    onOpenCreateHabit={onOpenCreateHabit}
                    onCheckIn={(id, date) => handleCheckIn(id, date)}
                    onSwitchToAction={onSwitchToAction}
                    onCreateAction={onCreateAction}
                    onEventTimeUpdate={onEventTimeUpdate}
                    navigation={navigation}
                    COLORS={COLORS}
                    onSearch={onSearch}
                    onAdd={onAdd}
                    graphData={graphData}
                />
            )}

            {/* --- 行动视图（日/周/月统一卡片） --- */}
            {viewMode !== 'dasein' && (
                <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 8 }}>
                    <View style={styles.viewContainer}>
                        {/* 行动内容区 */}
                        <View style={{ flex: 1 }}>
                            {/* 日视图 */}
                            {actionSubView === 'calendar' && (
                                <View style={{ flex: 1, paddingHorizontal: 16 }}>
                                    <ActionCalendarView
                                        actions={unifiedActions}
                                        appleEvents={appleEvents}
                                        onActionPress={(action) => onOpenPlanDetail(action, 'habit')}
                                        onRefresh={onRefresh}
                                        onCreateAction={onCreateAction}
                                        onEventTimeUpdate={onEventTimeUpdate}
                                        COLORS={COLORS}
                                        selectedDate={selectedDate}
                                        onDateChange={onDateChange}
                                    />
                                </View>
                            )}

                            {/* 周视图 */}
                            {actionSubView === 'week' && (
                                <ActionWeekView
                                    actions={plans}
                                    habitLogs={habitLogs}
                                    onActionPress={(action) => onOpenPlanDetail(action, 'habit')}
                                    onEventTimeUpdate={onEventTimeUpdate}
                                    currentDate={new Date()}
                                />
                            )}

                            {/* 月视图 */}
                            {actionSubView === 'month' && (
                                <ActionMonthView
                                    actions={plans}
                                    onActionPress={(action) => onOpenPlanDetail(action, 'habit')}
                                    onDayPress={(date) => {
                                        // 未来可切换到日视图
                                    }}
                                />
                            )}
                        </View>
                    </View>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    // --- 视图容器（共用） ---
    viewContainer: {
        flex: 1,
        backgroundColor: '#FFF',
        borderRadius: 36,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    viewHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 14,
        paddingHorizontal: 28,
        paddingBottom: 14,
    },
    viewTitle: {
        fontSize: 26,
        fontWeight: '800',
        color: '#1C1C1E',
        letterSpacing: -0.5,
    },
    subTabContainer: {
        flexDirection: 'row',
        backgroundColor: '#F2F2F7',
        borderRadius: 16,
        padding: 3,
        position: 'relative',
    },
    viewAddBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFF',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 2,
    },
});

export default ScheduleView;
