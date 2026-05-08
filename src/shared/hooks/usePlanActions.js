import { useCallback } from "react";
import {
    insertPlan,
    updatePlanStatus,
    addProject,
    linkHabitToItem,
    createLink,
    createPlantLink,
    syncMentionLinks,
} from "@shared/database";
import { prompt } from "@shared/services/platformDialogs";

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
    t,
}) => {
    // 创建行动提交（支持 startTime/endTime）；行动单位只来自关联实体，不写 plans.unit_template。
    const handleCreateHabitSubmit = useCallback(
        async (
            title,
            parentId,
            startDate,
            endDate,
            content,
            colorType,
            _unitTemplate,
            freqType,
            freqValue,
            linkedItems,
            startTime,
            endTime,
            createOptions = null,
        ) => {
            const sourceThoughtId = createOptions?.sourceThoughtId
                ? String(createOptions.sourceThoughtId)
                : null;
            const images = Array.isArray(createOptions?.images) && createOptions.images.length > 0
                ? JSON.stringify(createOptions.images)
                : null;
            const newPlan = await insertPlan(
                "habit",
                title,
                content || "",
                startDate,
                endDate,
                parentId,
                0,
                colorType,
                null,
                freqType,
                freqValue,
                startTime || null,
                endTime || null,
                sourceThoughtId,
                images,
            );

            if (newPlan) {
                if (sourceThoughtId) {
                    await createPlantLink(sourceThoughtId, "thought", String(newPlan.id), "habit");
                }
                if (content) {
                    await syncMentionLinks(newPlan.id, "habit", content || "");
                }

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
            return newPlan;
        },
        [upgradeSourceHabit, setUpgradeSourceHabit, loadPlans],
    );

    // 新建独立项目
    const handleAddStandaloneProject = useCallback(() => {
        prompt(
            t ? t("planning.create.addProjectTitle", "新建项目") : "新建项目",
            t ? t("planning.detail.enterProjectName", "输入项目名称") : "输入项目名称",
            async (text) => {
            if (text && text.trim()) {
                await addProject(null, text.trim(), null);
                loadPlans();
            }
            },
        );
    }, [loadPlans, t]);

    return {
        handleCreateHabitSubmit,
        handleAddStandaloneProject,
    };
};
