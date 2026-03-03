
import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, RefreshControl, Dimensions, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PinchGestureHandler, State, Swipeable } from 'react-native-gesture-handler';

// 组件导入
import ActionCalendarView from './components/ActionCalendarView';
import ActionWeekView from './components/ActionWeekView';
import ActionMonthView from './components/ActionMonthView';
import DaseinView from './components/DaseinView';
import CalendarHeatmap from '@shared/components/charts/CalendarHeatmap';

// 工具 & 主题
import { useTheme } from '@shared/context/ThemeContext';
import { getSoulAttribute } from '@shared/theme/constants';
import { calculateStreak } from './utils';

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
}) => {
    const {
        plans, habitLogs, refreshing, onRefresh,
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
        const todayDate = new Date();
        const todayStr = todayDate.toISOString().split('T')[0];
        const currentJsDay = todayDate.getDay();

        const habits = plans.filter(p => {
            if (p.type !== 'habit') return false;
            if (p.status === 'done') return false;
            if (p.status === 'farewell') return false;

            const isChecked = habitLogs[p.id]?.has(todayStr);
            if (isChecked) return true;

            const freqType = p.frequency_type || 'daily';
            if (freqType === 'one_time') {
                if (!p.start_date) return false;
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

                // 逾期检查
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

        const mapped = habits.map(h => {
            const streak = calculateStreak(h.id, habitLogs);
            const freqMap = { daily: '每日', weekly: '每周', interval: h.frequency_value ? `每${h.frequency_value}天` : '间隔' };
            const freqText = freqMap[h.frequency_type] || '每日';
            const timeText = h.start_time && h.end_time ? `${h.start_time}-${h.end_time}` : '';
            const streakText = streak > 0 ? `连续 ${streak} 天 🔥` : '';
            const parts = [freqText, timeText].filter(Boolean).join(' ');
            const subtitle = [parts, streakText].filter(Boolean).join(' · ') || '加油，开始新的坚持！';

            // 追溯上下文：找到所属的目标名
            // 行动 → 项目(parent) → 目标(parent的parent), 或 行动 → 目标(parent)
            let contextText = null;
            const parent = h.parent_id ? plans.find(p => p.id === h.parent_id) : null;
            if (parent) {
                if (parent.type === 'goal') {
                    contextText = `🎯${parent.title}`;
                } else if (parent.type === 'project') {
                    const grandParent = parent.parent_id ? plans.find(p => p.id === parent.parent_id) : null;
                    if (grandParent?.type === 'goal') {
                        contextText = `🎯${grandParent.title}`;
                    } else {
                        contextText = `📂${parent.title}`;
                    }
                }
            }

            return {
                ...h,
                _class: 'habit',
                _soul: getSoulAttribute(h.color_type),
                _isChecked: habitLogs[h.id]?.has(todayStr),
                _streak: streak,
                _subtitle: subtitle,
                _contextText: contextText,
            };
        });

        // 按 start_time 时间顺序排列：有时间的在前（升序），无时间的在后
        mapped.sort((a, b) => {
            if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time);
            if (a.start_time && !b.start_time) return -1;
            if (!a.start_time && b.start_time) return 1;
            return 0;
        });

        return mapped;
    }, [plans, habitLogs]);

    // =============================================
    // Apple 日历/提醒事项同步
    // =============================================
    const [appleEvents, setAppleEvents] = useState([]);

    useEffect(() => {
        if (viewMode !== 'calendar') return;

        const todayStr = new Date().toISOString().split('T')[0];
        let isMounted = true;

        const doSync = async () => {
            try {
                // 1. 检查权限（不主动弹窗，首次由按钮触发）
                const perms = await checkPermissions();

                // 2. 如果有日历权限 → 读取 Apple 日历事件展示在时间轴上
                if (perms.calendar) {
                    const events = await fetchAppleCalendarEvents(todayStr);
                    if (isMounted) setAppleEvents(events);
                }

                // 3. 如果有权限 → 批量同步行动到 Apple
                if (perms.calendar || perms.reminders) {
                    await batchSyncActions(unifiedActions, todayStr, {
                        syncCalendar: perms.calendar,
                        syncReminders: perms.reminders,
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
                    refreshing={refreshing}
                    onRefresh={onRefresh}
                    onOpenPlanDetail={onOpenPlanDetail}
                    onOpenCreateHabit={onOpenCreateHabit}
                    onCheckIn={(id, date) => handleCheckIn(id, date)}
                    onSwitchToAction={onSwitchToAction}
                    navigation={navigation}
                    COLORS={COLORS}
                    onSearch={onSearch}
                    onAdd={onAdd}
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
