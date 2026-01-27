import { useState, useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import {
    getPlans, deletePlan, updatePlanStartDate,
    checkInHabit, removeHabitLog, getAllHabitLogs,
    toggleGoalMilestone, getAllGoalMilestones,
    deleteGoalMilestone, addGoalMilestone,
    addItemLog, getEntityLinks
} from '../../../../database';
import { calculateStreak } from '../utils';

export const useScheduleData = () => {
    const [plans, setPlans] = useState([]);
    const [habitLogs, setHabitLogs] = useState({});
    const [goalMilestones, setGoalMilestones] = useState({});
    const [refreshing, setRefreshing] = useState(false);

    // Initial Load
    const loadPlans = useCallback(async () => {
        try {
            const data = await getPlans();
            setPlans(data);
        } catch (e) {
            console.error("Failed to load plans", e);
        }
    }, []);

    const loadHabitLogs = useCallback(async () => {
        try {
            const logs = await getAllHabitLogs();
            const logsMap = {};
            logs.forEach(log => {
                if (!logsMap[log.plan_id]) {
                    logsMap[log.plan_id] = new Set();
                }
                logsMap[log.plan_id].add(log.date);
            });
            setHabitLogs(logsMap);
        } catch (e) {
            console.error("Failed to load habit logs", e);
        }
    }, []);

    const loadGoalMilestones = useCallback(async () => {
        try {
            const ms = await getAllGoalMilestones();
            const msMap = {};
            ms.forEach(m => {
                if (!msMap[m.plan_id]) msMap[m.plan_id] = [];
                msMap[m.plan_id].push(m);
            });
            setGoalMilestones(msMap);
        } catch (e) {
            console.error("Failed to load milestones", e);
        }
    }, []);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([loadPlans(), loadHabitLogs(), loadGoalMilestones()]);
        } finally {
            setRefreshing(false);
        }
    }, [loadPlans, loadHabitLogs, loadGoalMilestones]);

    // Initial fetch
    useEffect(() => {
        onRefresh();
    }, [onRefresh]);


    // Actions
    const handleDeletePlan = async (id) => {
        try {
            await deletePlan(id);
            loadPlans();
        } catch (e) {
            console.error("Delete failed", e);
            Alert.alert("删除失败", "无法删除该计划");
        }
    };

    const handleCheckIn = async (id, dateStr) => {
        try {
            const isChecked = habitLogs[id]?.has(dateStr);
            if (isChecked) {
                await removeHabitLog(id, dateStr);
            } else {
                await checkInHabit(id, dateStr);
            }
            loadHabitLogs();
        } catch (e) {
            console.error("Check-in failed", e);
        }
    };

    const handleSkipHabit = async (habit, overdueDate) => {
        Alert.alert(
            "放弃此次",
            "确定要放弃上次未完成的任务吗？（将不会记录）",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "确定放弃",
                    style: "destructive",
                    onPress: async () => {
                        // Logic: Just ignore it (UI shows overdue based on calculation).
                        // To "skip", we might need to record a "skip" log or just update the start date/last run date?
                        // MemoryScreen logic was: updatePlanStartDate(habit.id, today + 1) or something?
                        // Let's check MemoryScreen logic later.
                        // Assuming simplest: reset start date to today?
                        // MemoryScreen logic: 
                        // const newStart = new Date(); ... updatePlanStartDate(habit.id, newStartStr);
                        const newStartStr = new Date().toISOString().split('T')[0];
                        await updatePlanStartDate(habit.id, newStartStr);
                        loadPlans();
                    }
                }
            ]
        );
    };

    const handleDelayHabit = async (habit, overdueDate) => {
        Alert.alert(
            "顺延任务",
            "确定要将上次任务顺延到今天吗？",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "确定顺延",
                    onPress: async () => {
                        // Calculate diff
                        const today = new Date();
                        // Logic from MemoryScreen: shift start date by diff
                        // For now, simpler: just set start date effectively to realign
                        // If we want to strictly keep the interval structure, we shift start date.

                        const originalStart = new Date(habit.start_date || habit.created_at);
                        const overdueD = new Date(overdueDate);
                        const diff = today - overdueD;

                        const newStart = new Date(originalStart.getTime() + diff);
                        const newStartStr = newStart.toISOString().split('T')[0];

                        await updatePlanStartDate(habit.id, newStartStr);
                        loadPlans();
                        Alert.alert("已顺延", "任务已移动到今天，请记得打卡！");
                    }
                }
            ]
        );
    };

    const toggleMilestone = async (id) => {
        // Check current status
        const allMilestones = Object.values(goalMilestones).flat();
        const milestone = allMilestones.find(m => m.id === id);
        const isCompleting = milestone && !milestone.is_completed;

        await toggleGoalMilestone(id);

        if (isCompleting) {
            // Link Integration
            const linkedItems = await getEntityLinks(id);
            if (linkedItems.length > 0) {
                const today = new Date().toISOString().split('T')[0];
                for (const item of linkedItems) {
                    await addItemLog(item.id, 'use', id, `完成一次性任务: ${milestone.title}`, today);
                }
            }
        }
        loadGoalMilestones();
    };

    const deleteMilestone = async (id) => {
        await deleteGoalMilestone(id);
        loadGoalMilestones();
    };

    const addMilestone = async (planId, title) => {
        if (!title.trim()) return;
        await addGoalMilestone(planId, title.trim());
        loadGoalMilestones();
    }


    return {
        plans,
        habitLogs,
        goalMilestones,
        refreshing,
        onRefresh,
        loadPlans,
        loadHabitLogs,
        loadGoalMilestones,
        handleDeletePlan,
        handleCheckIn,
        handleSkipHabit,
        handleDelayHabit,
        toggleMilestone,
        deleteMilestone,
        addMilestone
    };
};
