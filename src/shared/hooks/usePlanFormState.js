/**
 * usePlanFormState — 规划创建表单状态 Hook
 *
 * 提取自 ThoughtsScreen.js / ScheduleScreen.js 中重复出现的
 * Plan/Habit/Goal 创建表单所需要的所有 state。
 *
 * 使用方式：
 *   const planForm = usePlanFormState();
 *   const { planType, setPlanType, planTitle, ... } = planForm;
 */

import { useState } from 'react';

export default function usePlanFormState() {
    const [isPlanModalVisible, setIsPlanModalVisible] = useState(false);
    const [isHabitCreateModalVisible, setIsHabitCreateModalVisible] = useState(false);
    const [planType, setPlanType] = useState('habit');
    const [planTitle, setPlanTitle] = useState('');
    const [parentPlanId, setParentPlanId] = useState(null);
    const [targetValue, setTargetValue] = useState('');
    const [planColorType, setPlanColorType] = useState('pure');
    const [unitTemplate, setUnitTemplate] = useState('');
    const [freqType, setFreqType] = useState('daily');
    const [freqValue, setFreqValue] = useState('');
    const [targetGoalType, setTargetGoalType] = useState('days');
    const [targetDate, setTargetDate] = useState(null);
    const [upgradeSourceHabit, setUpgradeSourceHabit] = useState(null);
    const [planStartDate, setPlanStartDate] = useState('');
    const [planEndDate, setPlanEndDate] = useState('');
    const [planContent, setPlanContent] = useState('');
    const [isCalendarVisible, setIsCalendarVisible] = useState(false);
    const [calendarMode, setCalendarMode] = useState('start');
    const [calendarMonth, setCalendarMonth] = useState(new Date());
    const [isParentContextPickerVisible, setIsParentContextPickerVisible] = useState(false);

    const resetForm = () => {
        setPlanType('habit');
        setPlanTitle('');
        setParentPlanId(null);
        setTargetValue('');
        setPlanColorType('pure');
        setUnitTemplate('');
        setFreqType('daily');
        setFreqValue('');
        setTargetGoalType('days');
        setTargetDate(null);
        setPlanStartDate('');
        setPlanEndDate('');
        setPlanContent('');
    };

    return {
        isPlanModalVisible, setIsPlanModalVisible,
        isHabitCreateModalVisible, setIsHabitCreateModalVisible,
        planType, setPlanType,
        planTitle, setPlanTitle,
        parentPlanId, setParentPlanId,
        targetValue, setTargetValue,
        planColorType, setPlanColorType,
        unitTemplate, setUnitTemplate,
        freqType, setFreqType,
        freqValue, setFreqValue,
        targetGoalType, setTargetGoalType,
        targetDate, setTargetDate,
        upgradeSourceHabit, setUpgradeSourceHabit,
        planStartDate, setPlanStartDate,
        planEndDate, setPlanEndDate,
        planContent, setPlanContent,
        isCalendarVisible, setIsCalendarVisible,
        calendarMode, setCalendarMode,
        calendarMonth, setCalendarMonth,
        isParentContextPickerVisible, setIsParentContextPickerVisible,
        resetForm,
    };
}
