import { useCallback } from "react";
import { Alert } from "react-native";
import {
    insertPlan,
    updatePlanStatus,
    addProject,
    linkHabitToItem,
    getEntityLinks,
    addItemLog,
    createLink,
} from "@shared/database";

/**
 * usePlanActions - 计划/项目的共享操作逻辑
 *
 * 纯函数 Hook，不管理自己的状态。
 *
 * @param {Object}   params.loadPlans - 刷新 plans 的函数
 * @param {Object|null} params.upgradeSourceHabit - 正在升级的旧行动
 * @param {Function} params.setUpgradeSourceHabit - 设置升级来源
 */
export const usePlanActions = ({
    loadPlans,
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

    return {
        handleCreateHabitSubmit,
        handleAddStandaloneProject,
    };
};
