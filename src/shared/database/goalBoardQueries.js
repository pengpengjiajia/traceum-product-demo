/**
 * goalBoardQueries.js — 规划白板（Goal Board）专用 DB 查询
 *
 * 从目标层级自动生成白板数据：
 *   stages → 分组框
 *   projects → 卡片（蓝色）
 *   habits → 卡片（绿色，自动与父 project 连线）
 */

import { db } from "./core";

/**
 * 通过 board_id 反查 goalId
 */
export const getGoalIdByBoardId = async (boardId) => {
    try {
        const row = await db.getFirstAsync(
            "SELECT id FROM plans WHERE board_id = ? AND type = 'goal'", boardId
        );
        return row?.id ?? null;
    } catch (e) {
        console.error("getGoalIdByBoardId failed:", e);
        return null;
    }
};

/**
 * 获取目标本身的计划数据，用于白板上展示目标卡片
 */
export const getGoalBoardGoal = async (goalId) => {
    try {
        return await db.getFirstAsync(
            `SELECT p.*,
                (SELECT COUNT(*) FROM plans sub WHERE sub.parent_id = p.id AND sub.type = 'project') as project_count
             FROM plans p
             WHERE p.id = ? AND p.type = 'goal'`,
            goalId
        );
    } catch (e) {
        console.error("getGoalBoardGoal failed:", e);
        return null;
    }
};




/**
 * 获取目标下所有项目（含行动统计），用于白板卡片
 */
export const getGoalBoardProjects = async (goalId) => {
    try {
        return await db.getAllAsync(
            `SELECT p.*,
                (SELECT COUNT(*) FROM plans h WHERE h.parent_id = p.id AND h.type = 'habit') as habit_count
             FROM plans p
             WHERE p.parent_id = ? AND p.type = 'project'
             ORDER BY p.stage_id ASC, p.created_at ASC`,
            goalId
        );
    } catch (e) {
        console.error("getGoalBoardProjects failed:", e);
        return [];
    }
};

/**
 * 获取目标下所有行动/习惯（所有项目的子行动），用于白板卡片
 */
export const getGoalBoardHabits = async (goalId) => {
    try {
        return await db.getAllAsync(
            `SELECT h.*
             FROM plans h
             JOIN plans p ON h.parent_id = p.id
             WHERE p.parent_id = ? AND p.type = 'project' AND h.type = 'habit'
             ORDER BY h.created_at ASC`,
            goalId
        );
    } catch (e) {
        console.error("getGoalBoardHabits failed:", e);
        return [];
    }
};

/**
 * 为规划白板的项目/行动自动分配网格坐标
 * 按阶段分组，每个阶段内的项目水平排列，行动在项目下方
 */
export const ensureGoalBoardLayout = async (goalId) => {
    try {
        const stages = await db.getAllAsync(
            "SELECT id FROM stages WHERE plan_id = ? ORDER BY sort_order ASC", goalId
        );

        const GROUP_W = 520;
        const GROUP_H = 400;
        const GAP_X = 60;
        const GAP_Y = 60;
        const COLS = 2;
        const START_X = 900;
        const START_Y = 1000;
        const CARD_COLS = 2;
        const CARD_GAP_X = 200;
        const CARD_GAP_Y = 140;
        const CARD_PADDING_X = 30;
        const CARD_PADDING_Y = 50;

        for (let i = 0; i < stages.length; i++) {
            const stage = stages[i];
            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const gx = START_X + col * (GROUP_W + GAP_X);
            const gy = START_Y + row * (GROUP_H + GAP_Y);

            // 获取阶段下的所有项目
            const projects = await db.getAllAsync(
                "SELECT id FROM plans WHERE stage_id = ? AND type = 'project' AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC",
                stage.id
            );

            // 为无坐标的项目分配位置
            for (let j = 0; j < projects.length; j++) {
                const cx = gx + CARD_PADDING_X + (j % CARD_COLS) * CARD_GAP_X;
                const cy = gy + CARD_PADDING_Y + Math.floor(j / CARD_COLS) * CARD_GAP_Y;
                await db.runAsync(
                    "UPDATE plans SET board_x = ?, board_y = ? WHERE id = ?",
                    cx, cy, projects[j].id
                );
            }
        }

        // 为"未分配阶段"的项目分配坐标（无 stage_id 的项目）
        const orphanProjects = await db.getAllAsync(
            "SELECT id FROM plans WHERE parent_id = ? AND type = 'project' AND (stage_id IS NULL OR stage_id = '') AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC",
            goalId
        );
        const orphanStartX = START_X;
        const orphanStartY = START_Y + Math.ceil(stages.length / COLS) * (GROUP_H + GAP_Y) + 100;
        for (let j = 0; j < orphanProjects.length; j++) {
            const cx = orphanStartX + (j % 3) * 200;
            const cy = orphanStartY + Math.floor(j / 3) * 140;
            await db.runAsync(
                "UPDATE plans SET board_x = ?, board_y = ? WHERE id = ?",
                cx, cy, orphanProjects[j].id
            );
        }

        // 为所有行动分配坐标（放在其父项目下方）
        const allProjects = await db.getAllAsync(
            "SELECT id, board_x, board_y FROM plans WHERE parent_id = ? AND type = 'project'",
            goalId
        );
        for (const proj of allProjects) {
            if (proj.board_x == null || proj.board_y == null) continue;
            const habits = await db.getAllAsync(
                "SELECT id FROM plans WHERE parent_id = ? AND type = 'habit' AND (board_x IS NULL OR board_y IS NULL) ORDER BY created_at ASC",
                proj.id
            );
            for (let k = 0; k < habits.length; k++) {
                const hx = proj.board_x + 20;
                const hy = proj.board_y + 120 + k * 100;
                await db.runAsync(
                    "UPDATE plans SET board_x = ?, board_y = ? WHERE id = ?",
                    hx, hy, habits[k].id
                );
            }
        }

        return true;
    } catch (e) {
        console.error("ensureGoalBoardLayout failed:", e);
        return false;
    }
};

/**
 * 确保阶段分组框在 board_groups 表有记录
 * 将 stages 映射为 board_groups（使用 stage_id 字段关联）
 */
export const ensureStageGroups = async (boardId, goalId) => {
    try {
        const stages = await db.getAllAsync(
            "SELECT id, title FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
            goalId
        );
        if (stages.length === 0) return;

        // 安全兜底：确保 stage_id 列存在（core.js 迁移可能未执行）
        try {
            const cols = await db.getAllAsync("PRAGMA table_info(board_groups)");
            if (!cols.some(c => c.name === 'stage_id')) {
                await db.execAsync("ALTER TABLE board_groups ADD COLUMN stage_id TEXT");
            }
        } catch (e) { /* 已存在则忽略 */ }

        const GROUP_W = 520;
        const GROUP_H = 400;
        const GAP_X = 60;
        const GAP_Y = 60;
        const COLS = 2;
        const START_X = 900;
        const START_Y = 1000;

        for (let i = 0; i < stages.length; i++) {
            const stage = stages[i];
            const existing = await db.getFirstAsync(
                "SELECT id FROM board_groups WHERE board_id = ? AND stage_id = ?",
                boardId, stage.id
            );
            if (existing) {
                // 更新标题（阶段可能重命名）
                await db.runAsync(
                    "UPDATE board_groups SET title = ? WHERE id = ?",
                    stage.title, existing.id
                );
                continue;
            }

            const col = i % COLS;
            const row = Math.floor(i / COLS);
            const gx = START_X + col * (GROUP_W + GAP_X);
            const gy = START_Y + row * (GROUP_H + GAP_Y);

            const groupId = 'sg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
            await db.runAsync(
                "INSERT INTO board_groups (id, board_id, title, x, y, width, height, stage_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                groupId, boardId, stage.title, gx, gy, GROUP_W, GROUP_H, stage.id, Date.now()
            );
        }

        // 删除已不存在的阶段对应的分组框
        const stageIds = stages.map(s => s.id);
        const allStageGroups = await db.getAllAsync(
            "SELECT id, stage_id FROM board_groups WHERE board_id = ? AND stage_id IS NOT NULL",
            boardId
        );
        for (const sg of allStageGroups) {
            if (!stageIds.includes(sg.stage_id)) {
                await db.runAsync("DELETE FROM board_groups WHERE id = ?", sg.id);
            }
        }
    } catch (e) {
        console.error("ensureStageGroups failed:", e);
    }
};

/**
 * 自动生成项目→行动的连线关系
 * 返回 links 数组格式 [{ source_id, target_id, label }]
 */
export const getGoalBoardAutoLinks = async (goalId) => {
    try {
        // 项目→行动的父子关系
        const links = await db.getAllAsync(
            `SELECT p.id as project_id, h.id as habit_id
             FROM plans h
             JOIN plans p ON h.parent_id = p.id
             WHERE p.parent_id = ? AND p.type = 'project' AND h.type = 'habit'`,
            goalId
        );
        return links.map(l => ({
            source_id: `plan_${l.project_id}`,
            target_id: `plan_${l.habit_id}`,
            label: '',
        }));
    } catch (e) {
        console.error("getGoalBoardAutoLinks failed:", e);
        return [];
    }
};

// ════════════════════════════════════════
// 统一规划白板（Panorama Board）
// ════════════════════════════════════════

/**
 * 获取所有活跃目标（用于全景白板渲染）
 * 返回 goal 数据和 color_type（灵魂色）
 */
export const getPanoramaAllGoals = async () => {
    try {
        return await db.getAllAsync(
            `SELECT p.*, p.color_type
             FROM plans p
             WHERE p.type = 'goal'
               AND (p.status IS NULL OR p.status NOT IN ('done','farewell'))
               AND p.deleted_at IS NULL
             ORDER BY p.created_at ASC`
        );
    } catch (e) {
        console.error("getPanoramaAllGoals failed:", e);
        return [];
    }
};

/**
 * 获取指定项目下的所有行动（用于 PlanWhiteboardCard 内嵌列表）
 */
export const getPanoramaProjectActions = async (projectId) => {
    try {
        return await db.getAllAsync(
            `SELECT id, title, status FROM plans
             WHERE parent_id = ? AND type = 'habit'
             ORDER BY created_at ASC`,
            projectId
        );
    } catch (e) {
        console.error("getPanoramaProjectActions failed:", e);
        return [];
    }
};

/**
 * 统一规划白板布局引擎
 * 将所有 Goals（浮动卡片）、Stages（分组框）、Projects（框内卡片）自动投影到 boardId
 *
 * 布局策略：
 *   Goal 卡片在左上依次排列（垂直向下）
 *   每个 Goal 的 Stages 在其右侧依次排列（分组框）
 *   Projects 在 Stage 框内排列
 */
export const ensurePanoramaBoardLayout = async (boardId) => {
    try {
        const goals = await db.getAllAsync(
            `SELECT id, title, color_type FROM plans
             WHERE type = 'goal'
               AND (status IS NULL OR status NOT IN ('done','farewell'))
               AND deleted_at IS NULL
             ORDER BY created_at ASC`
        );
        if (goals.length === 0) return;

        const GOAL_X = 900;
        const STAGE_START_X = 1150;
        const START_Y = 900;
        const GOAL_GAP_Y = 600;
        const GROUP_W = 520;
        const GROUP_H = 400;
        const STAGE_GAP_X = 60;
        const CARD_PADDING_X = 30;
        const CARD_PADDING_Y = 50;
        const CARD_GAP_X = 200;
        const CARD_GAP_Y = 140;

        for (let gi = 0; gi < goals.length; gi++) {
            const goal = goals[gi];
            const goalY = START_Y + gi * GOAL_GAP_Y;

            // ── 1. Goal 卡片坐标（始终强制布局） ──
            await db.runAsync(
                "UPDATE plans SET board_x = ?, board_y = ? WHERE id = ?",
                GOAL_X, goalY, goal.id
            );

            // ── 2. Stages → 分组框 ──
            const stages = await db.getAllAsync(
                "SELECT id, title FROM stages WHERE plan_id = ? ORDER BY sort_order ASC, created_at ASC",
                goal.id
            );

            for (let si = 0; si < stages.length; si++) {
                const stage = stages[si];
                const gx = STAGE_START_X + si * (GROUP_W + STAGE_GAP_X);
                const gy = goalY;

                const existingGroup = await db.getFirstAsync(
                    "SELECT id FROM board_groups WHERE board_id = ? AND stage_id = ?",
                    boardId, stage.id
                );
                if (existingGroup) {
                    // 更新标题 + 位置
                    await db.runAsync(
                        "UPDATE board_groups SET title = ?, x = ?, y = ? WHERE id = ?",
                        stage.title, gx, gy, existingGroup.id
                    );
                } else {
                    const groupId = 'sg_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
                    await db.runAsync(
                        "INSERT INTO board_groups (id, board_id, title, x, y, width, height, stage_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        groupId, boardId, stage.title, gx, gy, GROUP_W, GROUP_H, stage.id, Date.now()
                    );
                }

                // ── 3. Projects → Stage 框内排列（强制布局） ──
                const projects = await db.getAllAsync(
                    "SELECT id FROM plans WHERE stage_id = ? AND type = 'project' ORDER BY created_at ASC",
                    stage.id
                );
                for (let j = 0; j < projects.length; j++) {
                    const cx = gx + CARD_PADDING_X + (j % 2) * CARD_GAP_X;
                    const cy = gy + CARD_PADDING_Y + Math.floor(j / 2) * CARD_GAP_Y;
                    await db.runAsync(
                        "UPDATE plans SET board_x = ?, board_y = ? WHERE id = ?",
                        cx, cy, projects[j].id
                    );
                }
            }

            // 无阶段的游离项目（强制布局）
            const orphanProjects = await db.getAllAsync(
                "SELECT id FROM plans WHERE parent_id = ? AND type = 'project' AND (stage_id IS NULL OR stage_id = '') ORDER BY created_at ASC",
                goal.id
            );
            const orphanX = STAGE_START_X + stages.length * (GROUP_W + STAGE_GAP_X);
            for (let j = 0; j < orphanProjects.length; j++) {
                await db.runAsync(
                    "UPDATE plans SET board_x = ?, board_y = ? WHERE id = ?",
                    orphanX + (j % 2) * CARD_GAP_X, goalY + CARD_PADDING_Y + Math.floor(j / 2) * CARD_GAP_Y,
                    orphanProjects[j].id
                );
            }
        }

        // 清理已删除阶段对应的分组框
        const allStageIds = (await db.getAllAsync("SELECT id FROM stages")).map(s => s.id);
        const allStageGroups = await db.getAllAsync(
            "SELECT id, stage_id FROM board_groups WHERE board_id = ? AND stage_id IS NOT NULL",
            boardId
        );
        for (const sg of allStageGroups) {
            if (!allStageIds.includes(sg.stage_id)) {
                await db.runAsync("DELETE FROM board_groups WHERE id = ?", sg.id);
            }
        }
    } catch (e) {
        console.error("ensurePanoramaBoardLayout failed:", e);
    }
};

/**
 * Goal→Project 自动归属连线（细灰线，幂等 upsert）
 * link_origin = 'auto_goal_project'
 */
export const ensurePanoramaGoalLinks = async (boardId) => {
    try {
        const goals = await db.getAllAsync(
            "SELECT id FROM plans WHERE type = 'goal' AND (status IS NULL OR status NOT IN ('done','farewell')) AND deleted_at IS NULL"
        );
        for (const goal of goals) {
            const projects = await db.getAllAsync(
                "SELECT id FROM plans WHERE parent_id = ? AND type = 'project'",
                goal.id
            );
            for (const proj of projects) {
                const sourceId = `plan_${goal.id}`;
                const targetId = `plan_${proj.id}`;
                const existing = await db.getFirstAsync(
                    "SELECT id FROM links WHERE source_id = ? AND target_id = ? AND link_origin = 'auto_goal_project'",
                    sourceId, targetId
                );
                if (!existing) {
                    const linkId = 'lnk_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
                    await db.runAsync(
                        "INSERT INTO links (id, source_id, source_type, target_id, target_type, link_origin, created_at) VALUES (?, ?, 'plan', ?, 'plan', 'auto_goal_project', ?)",
                        linkId, sourceId, targetId, Date.now()
                    );
                }
            }
        }
    } catch (e) {
        console.error("ensurePanoramaGoalLinks failed:", e);
    }
};

/**
 * 全景白板专用连线查询 — 不依赖 board_parent_id
 * 直接收集所有活跃 goals + 其 projects 的 ID，查询 links 表
 */
export const getPanoramaBoardLinks = async () => {
    try {
        const goals = await db.getAllAsync(
            "SELECT id FROM plans WHERE type = 'goal' AND (status IS NULL OR status NOT IN ('done','farewell')) AND deleted_at IS NULL"
        );
        if (goals.length === 0) return [];

        const cardIds = [];
        for (const goal of goals) {
            cardIds.push(`plan_${goal.id}`);
            const projects = await db.getAllAsync(
                "SELECT id FROM plans WHERE parent_id = ? AND type = 'project'",
                goal.id
            );
            projects.forEach(p => cardIds.push(`plan_${p.id}`));
        }

        if (cardIds.length === 0) return [];
        const placeholders = cardIds.map(() => '?').join(',');
        return await db.getAllAsync(
            `SELECT source_id, target_id, label, source_port, target_port FROM links
             WHERE source_id IN (${placeholders}) OR target_id IN (${placeholders})`,
            ...cardIds, ...cardIds
        );
    } catch (e) {
        console.error("getPanoramaBoardLinks failed:", e);
        return [];
    }
};

