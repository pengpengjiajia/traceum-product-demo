import { useCallback } from "react";
import { Alert } from "react-native";
import { calculateStreak as calculateStreakFromUtils } from "../../features/Schedule/utils";
import {
    checkInHabit,
    removeHabitLog,
    getEntityLinks,
    addItemLog,
    updatePlanStartDate,
    getHabitLinkedItems,
} from "@shared/database";

/**
 * useHabitActions - 打卡相关的共享逻辑
 *
 * 从 ScheduleScreen 和 ThoughtsScreen 中提取出来的重复代码。
 * 这两个屏幕之前各自有一份几乎相同的实现。
 *
 * @param {Object} params
 * @param {Object} params.habitLogs - { planId: Set<dateStr> }
 * @param {Array}  params.plans - 所有 plan 数组
 * @param {Function} params.loadHabitLogs - 刷新 habitLogs 的函数
 * @param {Function} params.loadPlans - 刷新 plans 的函数
 * @param {Function} params.onQuantifiedCheckIn - 需要量化输入时的回调 (plan) => void
 */
export const useHabitActions = ({
    habitLogs,
    plans,
    loadHabitLogs,
    loadPlans,
    onQuantifiedCheckIn,
}) => {
    // 执行实际的打卡操作（内部使用）
    const performCheckIn = useCallback(
        async (planId, date, value, unit, plan) => {
            await checkInHabit(planId, date, value, unit);

            // --- 实体关联：记录使用日志 ---
            const linkedItems = await getEntityLinks(planId);
            if (linkedItems.length > 0) {
                const title = plan ? plan.title : "未知任务";
                const valueStr = value && unit ? ` ${value}${unit}` : "";
                for (const item of linkedItems) {
                    await addItemLog(
                        item.id,
                        "use",
                        planId,
                        `${title}${valueStr}`,
                        date,
                    );
                }
            }
            loadHabitLogs();
        },
        [loadHabitLogs],
    );

    // 打卡入口：检查是否已打卡、是否需要量化输入
    const handleCheckIn = useCallback(
        async (planId, customValue = null, customUnit = null) => {
            const today = new Date().toISOString().split("T")[0];
            const currentLogs = habitLogs[planId] || new Set();
            const plan = plans.find((p) => p.id === planId);

            if (currentLogs.has(today)) {
                // 已打卡 -> 取消打卡
                await removeHabitLog(planId, today);
            } else {
                // 获取关联实体，检查是否有需要量化的单位
                const linkedItems = await getHabitLinkedItems(planId);
                const hasQuantifiableUnit = linkedItems.some(
                    (item) => item.link_unit && item.link_unit !== "次",
                );

                // 如果行动本身配置了单位，或者关联实体有量化单位，并且没有传入具体数值
                if (
                    (plan?.unit_template || hasQuantifiableUnit) &&
                    customValue === null
                ) {
                    // 打开详情弹窗，让用户在弹窗内填写数值
                    onQuantifiedCheckIn?.(plan);
                    return;
                }
                // 直接打卡
                await performCheckIn(planId, today, customValue, customUnit, plan);
            }
            loadHabitLogs();
        },
        [habitLogs, plans, loadHabitLogs, performCheckIn, onQuantifiedCheckIn],
    );

    // 连续打卡天数计算（委托给 Schedule/utils.js 的统一实现）
    const calculateStreak = useCallback(
        (planId) => calculateStreakFromUtils(planId, habitLogs),
        [habitLogs],
    );

    // 跳过打卡（放弃本次）
    const handleSkipHabit = useCallback(
        async (habit, overdueDateStr) => {
            Alert.alert(
                "彻底放弃",
                "确定放弃这次打卡吗？系统将记录为「已跳过」，并等待下一个周期。",
                [
                    { text: "取消", style: "cancel" },
                    {
                        text: "确定放弃",
                        style: "destructive",
                        onPress: async () => {
                            await checkInHabit(habit.id, overdueDateStr, "skipped");
                            loadPlans();
                        },
                    },
                ],
            );
        },
        [loadPlans],
    );

    // 顺延到今天
    const handleDelayHabit = useCallback(
        async (habit, overdueDateStr) => {
            Alert.alert(
                "顺延任务",
                "是否将该任务顺延到今天？\n\n这会调整计划的开始日期，使今天成为新的打卡日。",
                [
                    { text: "取消", style: "cancel" },
                    {
                        text: "顺延到今天",
                        onPress: async () => {
                            const overDate = new Date(overdueDateStr);
                            const today = new Date();
                            overDate.setHours(0, 0, 0, 0);
                            today.setHours(0, 0, 0, 0);

                            const diffTime = today.getTime() - overDate.getTime();
                            const originalStart = new Date(
                                habit.start_date || habit.created_at,
                            );
                            const newStart = new Date(originalStart.getTime() + diffTime);
                            const newStartStr = newStart.toISOString().split("T")[0];

                            await updatePlanStartDate(habit.id, newStartStr);
                            loadPlans();
                            Alert.alert("已顺延", "任务已移动到今天，请记得打卡！");
                        },
                    },
                ],
            );
        },
        [loadPlans],
    );

    // 今天的日期字符串
    const getTodayStr = useCallback(
        () => new Date().toISOString().split("T")[0],
        [],
    );

    return {
        handleCheckIn,
        performCheckIn,
        calculateStreak,
        handleSkipHabit,
        handleDelayHabit,
        getTodayStr,
    };
};
