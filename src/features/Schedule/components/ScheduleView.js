import React, { useMemo } from 'react';
import { View } from 'react-native';

import DaseinView from './DaseinView';
import { shouldShowActionOnDate } from '../utils/actionDateFilter';
import { enrichActionForDisplay, sortActionsByTime } from '../utils/actionHelpers';
import { getTodayDate } from "@shared/utils/date";

/**
 * ScheduleView — 规划主视图容器
 *
 * 只渲染 DaseinView（此在视图）。
 * 日历/月视图已移除（2026-04-05）；当前只保留轻量日期切换与当下行动。
 */
const ScheduleView = ({
    scheduleData,
    onOpenCreateHabit,
    onOpenPlanDetail,
    onCreateAction,
    onEventTimeUpdate,
    navigation,
    COLORS,
    isDarkBg,
    onSearch,
    onAdd,
    graphData,
    selectedDate,
    onDateChange,
}) => {
    const {
        plans, habitLogs, habitMoods, onRefresh,
        handleCheckIn,
    } = scheduleData;

    // 当日统一行动列表（传给 DaseinView）
    const unifiedActions = useMemo(() => {
        const todayStr = selectedDate || getTodayDate();
        const habits = plans.filter(p => {
            const isChecked = habitLogs[p.id]?.has(todayStr);
            if (isChecked && p.type === 'habit' && p.status !== 'done' && p.status !== 'farewell') return true;
            if (!shouldShowActionOnDate(p, todayStr, habitLogs[p.id])) return false;
            return true;
        });
        const mapped = habits.map(h => enrichActionForDisplay(h, plans, habitLogs, todayStr, habitMoods));
        return sortActionsByTime(mapped);
    }, [plans, habitLogs, habitMoods, selectedDate]);

    return (
        <View style={{ flex: 1, backgroundColor: 'transparent' }}>
            <DaseinView
                plans={plans}
                habitLogs={habitLogs}
                habitMoods={habitMoods}
                unifiedActions={unifiedActions}
                onRefresh={onRefresh}
                onOpenPlanDetail={onOpenPlanDetail}
                onOpenCreateHabit={onOpenCreateHabit}
                onCheckIn={(id, date, options) => handleCheckIn(id, date, options)}
                onCreateAction={onCreateAction}
                onEventTimeUpdate={onEventTimeUpdate}
                navigation={navigation}
                COLORS={COLORS}
                isDarkBg={isDarkBg}
                onSearch={onSearch}
                onAdd={onAdd}
                graphData={graphData}
            />
        </View>
    );
};

export default React.memo(ScheduleView);
