/**
 * usePlanCreator.js
 * 
 * 封装行动/习惯创建相关的全部状态和处理函数
 * 从 ScheduleScreen 提取 ~15 个 useState → 集中管理
 * 
 * 收益：
 * - ScheduleScreen 减少 ~60 行状态声明
 * - 创建状态变化不再触发外层组件整棵树重渲染
 * - 逻辑集中，便于维护
 */

import { useState, useCallback } from 'react';

export default function usePlanCreator({ loadPlans, pendingTimersRef }) {
    // ===== 状态 =====
    const [isHabitCreateModalVisible, setIsHabitCreateModalVisible] = useState(false);
    const [createInitialTime, setCreateInitialTime] = useState(null);
    const [planType, setPlanType] = useState("habit");
    const [planTitle, setPlanTitle] = useState("");
    const [parentPlanId, setParentPlanId] = useState(null);
    const [targetValue, setTargetValue] = useState("");
    const [planColorType, setPlanColorType] = useState("pure");
    const [unitTemplate, setUnitTemplate] = useState("");
    const [freqType, setFreqType] = useState("daily");
    const [freqValue, setFreqValue] = useState("");
    const [targetGoalType, setTargetGoalType] = useState("days");
    const [targetDate, setTargetDate] = useState(null);
    const [upgradeSourceHabit, setUpgradeSourceHabit] = useState(null);
    const [planStartDate, setPlanStartDate] = useState("");
    const [planEndDate, setPlanEndDate] = useState("");

    // ===== 处理函数 =====

    // 只有从旧弹窗切换到创建页时才延迟；首页 FAB 应下一帧直接打开，避免 300ms 假卡顿。
    const openCreator = useCallback(({ parentId = null, type = "habit", time = null, closeModals } = {}) => {
        const showCreator = () => {
            setParentPlanId(parentId);
            setPlanType(type);
            if (time) setCreateInitialTime(time);
            setIsHabitCreateModalVisible(true);
        };

        if (closeModals) {
            closeModals();
            const tid = setTimeout(showCreator, 300);
            if (pendingTimersRef?.current) pendingTimersRef.current.push(tid);
            return;
        }

        requestAnimationFrame(showCreator);
    }, [pendingTimersRef]);

    // 快速创建行动（从日历长按触发）
    const handleCreateAction = useCallback((time, closeModals) => {
        openCreator({ parentId: null, type: "habit", time: time || "09:00", closeModals });
    }, [openCreator]);

    // 打开习惯创建器
    const handleOpenHabitCreator = useCallback((parentId = null, closeModals) => {
        openCreator({ parentId, type: "habit", closeModals });
    }, [openCreator]);

    // 升级行动（从项目详情）
    const handleUpgradeHabit = useCallback((oldHabit, closeProjectModal) => {
        setUpgradeSourceHabit(oldHabit);
        if (closeProjectModal) closeProjectModal();

        const tid = setTimeout(() => {
            setParentPlanId(oldHabit.id);
            setPlanType("habit");
            setIsHabitCreateModalVisible(true);
        }, 300);
        if (pendingTimersRef?.current) pendingTimersRef.current.push(tid);
    }, [pendingTimersRef]);

    return {
        // 状态（供 ScheduleModals 使用）
        isHabitCreateModalVisible, setIsHabitCreateModalVisible,
        createInitialTime, setCreateInitialTime,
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

        // 处理函数
        handleOpenHabitCreator,
        handleUpgradeHabit,
        handleCreateAction,
    };
}
