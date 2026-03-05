/**
 * planHelpers - 计划/项目相关的纯工具函数
 *
 * 使用方：ScheduleScreen, ThoughtsScreen
 */

/**
 * 获取某个项目下所有后代行动（递归 BFS）
 * @param {string} projectId 项目 ID
 * @param {Array} allPlans 全部计划列表
 * @returns {Array} 后代行动列表
 */
export const getProjectHabits = (projectId, allPlans) => {
    if (!projectId) return [];
    const descendants = [];
    const queue = [projectId];
    while (queue.length > 0) {
        const pid = queue.shift();
        const children = allPlans.filter(
            (p) => p.type === "habit" && p.parent_id === pid,
        );
        children.forEach((c) => {
            descendants.push(c);
            queue.push(c.id);
        });
    }
    return descendants;
};
