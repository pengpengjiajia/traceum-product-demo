import { useCallback } from "react";
import { Alert } from "react-native";
import {
    insertPlan,
    updatePlanStatus,
    addProject,
    linkHabitToItem,
    addGoalMilestone,
    toggleGoalMilestone,
    deleteGoalMilestone,
    getEntityLinks,
    addItemLog,
    createLink,
} from "@shared/database";

/**
 * usePlanActions - 计划/项目/里程碑的共享操作逻辑
 *
 * 纯函数 Hook，不管理自己的状态。
 * 状态（selectedPlan, milestoneInput, upgradeSourceHabit 等）仍由屏幕自行管理。
 *
 * @param {Object} params
 * @param {Object}   params.goalMilestones - { planId: [milestone, ...] }
 * @param {Function} params.loadPlans - 刷新 plans 的函数
 * @param {Function} params.loadGoalMilestones - 刷新里程碑的函数
 * @param {Object|null} params.upgradeSourceHabit - 正在升级的旧行动
 * @param {Function} params.setUpgradeSourceHabit - 设置升级来源
 */
export const usePlanActions = ({
    goalMilestones,
    loadPlans,
    loadGoalMilestones,
    upgradeSourceHabit,
    setUpgradeSourceHabit,
}) => {
    // 创建行动提交（支持 startTime/endTime）
    const handleCreateHabitSubmit = useCallback(
        async (
            title,
            parentId,
            startDate,
            endDate,
            content,
            colorType,
            unitTemplate,
            freqType,
            freqValue,
            linkedItems,
            startTime,
            endTime,
        ) => {
            const newPlan = await insertPlan(
                "habit",
                title,
                content || "",
                startDate,
                endDate,
                parentId,
                0,
                colorType,
                unitTemplate,
                freqType,
                freqValue,
                startTime || null,
                endTime || null,
            );

            if (newPlan) {
                // 关联实体
                if (linkedItems && linkedItems.length > 0) {
                    for (const item of linkedItems) {
                        await linkHabitToItem(newPlan.id, item.id);
                    }
                }

                // 升级逻辑：如果有旧行动，归档并关联
                if (upgradeSourceHabit) {
                    await updatePlanStatus(upgradeSourceHabit.id, "done");
                    await createLink(upgradeSourceHabit.id, "plan", newPlan.id, "plan", "upgrade");
                    setUpgradeSourceHabit(null);
                }
            }

            loadPlans();
        },
        [upgradeSourceHabit, setUpgradeSourceHabit, loadPlans],
    );

    // 新建独立项目
    const handleAddStandaloneProject = useCallback(() => {
        Alert.prompt("新建项目", "输入项目名称", async (text) => {
            if (text && text.trim()) {
                await addProject(null, text.trim(), null);
                loadPlans();
            }
        });
    }, [loadPlans]);

    // 添加里程碑（需要传入 selectedPlan 和 milestoneInput）
    const handleAddMilestone = useCallback(
        async (selectedPlan, milestoneInput, clearInput) => {
            if (!selectedPlan || !milestoneInput.trim()) return;
            await addGoalMilestone(selectedPlan.id, milestoneInput.trim());
            clearInput();
            loadGoalMilestones();
        },
        [loadGoalMilestones],
    );

    // 切换里程碑完成状态
    const handleToggleMilestone = useCallback(
        async (id) => {
            const allMilestones = Object.values(goalMilestones).flat();
            const milestone = allMilestones.find((m) => m.id === id);
            const isCompleting = milestone && !milestone.is_completed;

            await toggleGoalMilestone(id);

            if (isCompleting) {
                // 记录关联实体使用日志
                const linkedItems = await getEntityLinks(id);
                if (linkedItems.length > 0) {
                    const today = new Date().toISOString().split("T")[0];
                    for (const item of linkedItems) {
                        await addItemLog(
                            item.id,
                            "use",
                            id,
                            `完成一次性任务: ${milestone.title}`,
                            today,
                        );
                    }
                }
            }

            loadGoalMilestones();
        },
        [goalMilestones, loadGoalMilestones],
    );

    // 删除里程碑
    const handleDeleteMilestone = useCallback(
        async (id) => {
            Alert.alert("删除里程碑", "确定要删除吗？", [
                { text: "取消", style: "cancel" },
                {
                    text: "删除",
                    style: "destructive",
                    onPress: async () => {
                        await deleteGoalMilestone(id);
                        loadGoalMilestones();
                    },
                },
            ]);
        },
        [loadGoalMilestones],
    );

    return {
        handleCreateHabitSubmit,
        handleAddStandaloneProject,
        handleAddMilestone,
        handleToggleMilestone,
        handleDeleteMilestone,
    };
};
