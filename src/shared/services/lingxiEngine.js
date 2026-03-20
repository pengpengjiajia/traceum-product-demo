/**
 * lingxiEngine.js — 灵犀模式发现引擎
 *
 * 纯规则引擎，不需要 AI。从行为 × 情绪 × 想法 × 时间 × 实体 × 项目 × 目标
 * 中发现用户自己都没注意到的模式。
 *
 * 输出：一句话（纯陈述，不评判，不建议）
 *
 * 数据表映射：
 * - 行为打卡 → habit_logs (plan_id, date TEXT, mood, created_at)
 * - 专注记录 → focus_sessions (plan_id, duration INTEGER, date TEXT, created_at)
 * - 想法     → thoughts (type='thought', parent_id, created_at)
 * - 实体     → items (title, status, created_at)
 * - 关联     → links (source_id, target_id)
 * - 规划     → plans (type='goal'/'project'/'habit', parent_id)
 */

import { db } from '@shared/database/core';

// ── 工具函数 ──
const today = () => new Date().toISOString().slice(0, 10);
const daysAgoDate = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
};

// ── 公共 SQL 片段（函数形式，避免多表 JOIN 时列名歧义）──
const ACTIVE = (t) => `${t}.status != 'done' AND ${t}.status != 'farewell'`;
const ITEM_ACTIVE = (t) => `${t}.status != 'archived' AND ${t}.status != '心愿单' AND ${t}.status != '告别'`;

/**
 * 收集某个 goal 下所有 habit 的子查询（覆盖三条路径）：
 *   goal → habit
 *   goal → project → habit
 *   goal → (stage →) project → habit  (通过 stage_id 关联)
 */
const GOAL_HABITS_SUBQUERY = `
    SELECT id FROM plans WHERE parent_id = :goalId AND type = 'habit'
    UNION
    SELECT h.id FROM plans h
    JOIN plans proj ON h.parent_id = proj.id AND h.type = 'habit'
    WHERE proj.parent_id = :goalId AND proj.type = 'project'
    UNION
    SELECT h.id FROM plans h
    JOIN plans proj ON h.parent_id = proj.id AND h.type = 'habit'
    JOIN stages s ON proj.stage_id = s.id
    WHERE s.plan_id = :goalId AND proj.type = 'project'
`;

// ==============================
// 行为维度
// ==============================

/** 连续打卡天数（单次查询，消除 N+1） */
const getActionStreaks = async () => {
    try {
        // 一次性取回所有活跃 habit 最近 90 天的打卡日期
        const cutoff = daysAgoDate(90);
        const allLogs = await db.getAllAsync(`
            SELECT hl.plan_id, hl.date, p.title
            FROM habit_logs hl
            JOIN plans p ON hl.plan_id = p.id
            WHERE p.type = 'habit' AND ${ACTIVE('p')}
              AND hl.date >= ?
            ORDER BY hl.plan_id, hl.date DESC
        `, cutoff);

        // 按 plan_id 分组
        const grouped = {};
        for (const log of allLogs) {
            if (!grouped[log.plan_id]) grouped[log.plan_id] = { title: log.title, dates: [] };
            grouped[log.plan_id].dates.push(log.date);
        }

        const todayStr = today();
        const results = [];

        for (const [planId, { title, dates }] of Object.entries(grouped)) {
            // 日期已按 DESC 排序且去重（habit_logs 有 UNIQUE 约束）
            const uniqueDates = [...new Set(dates)];
            if (uniqueDates.length < 7) continue;

            let streak = 0;
            const t = new Date(todayStr);
            for (let i = 0; i < uniqueDates.length; i++) {
                const expected = new Date(t);
                expected.setDate(expected.getDate() - i);
                const expectedStr = expected.toISOString().slice(0, 10);
                if (uniqueDates[i] === expectedStr) {
                    streak++;
                } else {
                    break;
                }
            }
            if (streak >= 7) {
                results.push({ id: planId, title, streak });
            }
        }
        return results;
    } catch (e) {
        console.error('getActionStreaks failed:', e);
        return [];
    }
};

/** 情绪锚：某行动平均 mood 显著高于全局 */
const getMoodAnchors = async () => {
    try {
        const global = await db.getFirstAsync(`
            SELECT AVG(mood) as avgMood FROM habit_logs WHERE mood IS NOT NULL AND mood > 0
        `);
        if (!global?.avgMood) return [];

        const perAction = await db.getAllAsync(`
            SELECT p.id, p.title,
                   AVG(hl.mood) as avgMood,
                   COUNT(*) as cnt
            FROM habit_logs hl
            JOIN plans p ON hl.plan_id = p.id
            WHERE p.type = 'habit' AND hl.mood IS NOT NULL AND hl.mood > 0
            GROUP BY p.id
            HAVING cnt >= 5
        `);

        return perAction
            .filter(a => a.avgMood - global.avgMood >= 0.5)
            .map(a => ({ ...a, globalAvg: global.avgMood }));
    } catch (e) {
        console.error('getMoodAnchors failed:', e);
        return [];
    }
};

/** 想法时间分布 */
const getThoughtRhythm = async () => {
    try {
        const cutoff = Date.now() - 30 * 86400000;
        const rows = await db.getAllAsync(`
            SELECT
                CASE CAST(strftime('%w', created_at / 1000, 'unixepoch', 'localtime') AS INTEGER)
                    WHEN 0 THEN 'weekend' WHEN 6 THEN 'weekend'
                    ELSE 'weekday'
                END as period,
                COUNT(*) as cnt
            FROM thoughts
            WHERE type = 'thought' AND parent_id IS NOT NULL
              AND created_at > ?
            GROUP BY period
        `, cutoff);

        const weekday = rows.find(r => r.period === 'weekday')?.cnt || 0;
        const weekend = rows.find(r => r.period === 'weekend')?.cnt || 0;
        const total = weekday + weekend;
        if (total < 5) return null;

        if (weekend > weekday * 2) return { type: 'weekend_heavy', weekday, weekend, total };
        if (weekday > weekend * 5) return { type: 'weekday_heavy', weekday, weekend, total };
        return null;
    } catch (e) {
        console.error('getThoughtRhythm failed:', e);
        return null;
    }
};

/** 本周 vs 上周河流宽度 */
const getRiverWidthChange = async () => {
    try {
        const now = Date.now();
        const thisWeekStart = now - 7 * 86400000;
        const lastWeekStart = now - 14 * 86400000;

        const thisWeek = await db.getFirstAsync(`
            SELECT COALESCE(SUM(duration), 0) as total
            FROM focus_sessions WHERE created_at > ?
        `, thisWeekStart);

        const lastWeek = await db.getFirstAsync(`
            SELECT COALESCE(SUM(duration), 0) as total
            FROM focus_sessions WHERE created_at > ? AND created_at <= ?
        `, lastWeekStart, thisWeekStart);

        if (!lastWeek?.total || lastWeek.total === 0) return null;

        const change = (thisWeek.total - lastWeek.total) / lastWeek.total;
        if (Math.abs(change) >= 0.3) {
            return {
                thisWeek: Math.round(thisWeek.total / 60),
                lastWeek: Math.round(lastWeek.total / 60),
                change: Math.round(change * 100),
            };
        }
        return null;
    } catch (e) {
        console.error('getRiverWidthChange failed:', e);
        return null;
    }
};

/** 最后一次河流空白 */
const getLastSilence = async () => {
    try {
        const cutoff = daysAgoDate(90);
        const days = await db.getAllAsync(`
            SELECT DISTINCT date as d FROM habit_logs
            WHERE date >= ? ORDER BY d DESC
        `, cutoff);

        if (days.length < 7) return null;

        const daySet = new Set(days.map(r => r.d));
        const t = new Date();
        let silenceDaysAgo = null;

        for (let i = 1; i < 90; i++) {
            const d = new Date(t);
            d.setDate(d.getDate() - i);
            const ds = d.toISOString().slice(0, 10);
            if (!daySet.has(ds)) {
                silenceDaysAgo = i;
                break;
            }
        }

        if (silenceDaysAgo && silenceDaysAgo >= 7) {
            return { daysAgo: silenceDaysAgo };
        }
        return null;
    } catch (e) {
        console.error('getLastSilence failed:', e);
        return null;
    }
};

// ==============================
// 实体维度
// ==============================

/** 陪伴最久的实体（排除心愿单/告别/archived） */
const getEntityCompanion = async () => {
    try {
        const row = await db.getFirstAsync(`
            SELECT id, title, created_at
            FROM items
            WHERE ${ITEM_ACTIVE('items')} AND title IS NOT NULL AND title != ''
            ORDER BY created_at ASC
            LIMIT 1
        `);
        if (!row) return null;

        const ageDays = Math.floor((Date.now() - row.created_at) / 86400000);
        if (ageDays < 30) return null;
        return { title: row.title, ageDays, ageMonths: Math.floor(ageDays / 30) };
    } catch (e) {
        console.error('getEntityCompanion failed:', e);
        return null;
    }
};

/** 实体×行动关联 */
const getEntityActionBond = async () => {
    try {
        const row = await db.getFirstAsync(`
            SELECT i.title as itemTitle, COUNT(DISTINCT l.target_id) as linkCount
            FROM links l
            JOIN items i ON l.source_id = i.id
            JOIN plans p ON l.target_id = p.id
            WHERE p.type = 'habit' AND ${ACTIVE('p')}
            GROUP BY i.id
            HAVING linkCount >= 2
            ORDER BY linkCount DESC
            LIMIT 1
        `);
        return row || null;
    } catch (e) {
        console.error('getEntityActionBond failed:', e);
        return null;
    }
};

/** 实体增长（排除心愿单/告别/archived） */
const getEntityGrowth = async () => {
    try {
        const cutoff = Date.now() - 30 * 86400000;
        const row = await db.getFirstAsync(`
            SELECT COUNT(*) as cnt FROM items
            WHERE created_at > ? AND ${ITEM_ACTIVE('items')}
        `, cutoff);
        if (!row || row.cnt < 5) return null;
        return { count: row.cnt };
    } catch (e) {
        console.error('getEntityGrowth failed:', e);
        return null;
    }
};

// ==============================
// 项目维度
// ==============================

/** 项目下活跃行动数量 */
const getProjectGrowth = async () => {
    try {
        const rows = await db.getAllAsync(`
            SELECT p.id, p.title,
                   COUNT(c.id) as actionCount
            FROM plans p
            JOIN plans c ON c.parent_id = p.id AND c.type = 'habit'
            WHERE p.type = 'project' AND ${ACTIVE('p')}
              AND ${ACTIVE('c')}
            GROUP BY p.id
            HAVING actionCount >= 3
            ORDER BY actionCount DESC
            LIMIT 1
        `);
        return rows[0] || null;
    } catch (e) {
        console.error('getProjectGrowth failed:', e);
        return null;
    }
};

// ==============================
// 长期目标维度
// ==============================

/** 哪个目标占据最多时间 */
const getGoalTimeDominance = async () => {
    try {
        const cutoff = Date.now() - 30 * 86400000;
        const activeGoals = await db.getAllAsync(`
            SELECT id, title FROM plans
            WHERE type = 'goal' AND ${ACTIVE('plans')}
        `);

        if (activeGoals.length < 2) return null;

        const goalTotals = [];
        for (const g of activeGoals) {
            const result = await db.getFirstAsync(`
                SELECT COALESCE(SUM(fs.duration), 0) as totalSecs
                FROM focus_sessions fs
                WHERE fs.plan_id IN (
                    SELECT id FROM plans WHERE parent_id = ? AND type = 'habit'
                    UNION
                    SELECT h.id FROM plans h
                    JOIN plans proj ON h.parent_id = proj.id AND h.type = 'habit'
                    WHERE proj.parent_id = ? AND proj.type = 'project'
                    UNION
                    SELECT h.id FROM plans h
                    JOIN plans proj ON h.parent_id = proj.id AND h.type = 'habit'
                    JOIN stages s ON proj.stage_id = s.id
                    WHERE s.plan_id = ? AND proj.type = 'project'
                ) AND fs.created_at > ?
            `, g.id, g.id, g.id, cutoff);

            const secs = result?.totalSecs || 0;
            if (secs > 0) goalTotals.push({ ...g, totalSecs: secs });
        }

        if (goalTotals.length < 2) return null;
        goalTotals.sort((a, b) => b.totalSecs - a.totalSecs);
        const total = goalTotals.reduce((s, r) => s + r.totalSecs, 0);
        const top = goalTotals[0];
        const percent = Math.round((top.totalSecs / total) * 100);
        if (percent >= 40) return { title: top.title, percent };
        return null;
    } catch (e) {
        console.error('getGoalTimeDominance failed:', e);
        return null;
    }
};

/** 哪个目标的行动情绪最高 */
const getGoalMood = async () => {
    try {
        const activeGoals = await db.getAllAsync(`
            SELECT id, title FROM plans
            WHERE type = 'goal' AND ${ACTIVE('plans')}
        `);

        if (activeGoals.length === 0) return null;

        let bestGoal = null;
        for (const g of activeGoals) {
            const result = await db.getFirstAsync(`
                SELECT AVG(hl.mood) as avgMood, COUNT(*) as cnt
                FROM habit_logs hl
                WHERE hl.plan_id IN (
                    SELECT id FROM plans WHERE parent_id = ? AND type = 'habit'
                    UNION
                    SELECT h.id FROM plans h
                    JOIN plans proj ON h.parent_id = proj.id AND h.type = 'habit'
                    WHERE proj.parent_id = ? AND proj.type = 'project'
                    UNION
                    SELECT h.id FROM plans h
                    JOIN plans proj ON h.parent_id = proj.id AND h.type = 'habit'
                    JOIN stages s ON proj.stage_id = s.id
                    WHERE s.plan_id = ? AND proj.type = 'project'
                ) AND hl.mood IS NOT NULL AND hl.mood > 0
            `, g.id, g.id, g.id);

            if (result && result.cnt >= 5) {
                if (!bestGoal || result.avgMood > bestGoal.avgMood) {
                    bestGoal = { title: g.title, avgMood: result.avgMood };
                }
            }
        }

        if (!bestGoal) return null;

        const global = await db.getFirstAsync(`
            SELECT AVG(mood) as avg FROM habit_logs WHERE mood IS NOT NULL AND mood > 0
        `);
        if (!global?.avg || bestGoal.avgMood - global.avg < 0.3) return null;
        return { title: bestGoal.title };
    } catch (e) {
        console.error('getGoalMood failed:', e);
        return null;
    }
};

// ==============================
// 模式句子（纯陈述，不评判）
// ==============================

const T = {
    streak:           d => `你的${d.title}已经悄悄持续了 ${d.streak} 天。`,
    mood_anchor:      d => `每次做完${d.title}的那天，河流的颜色都更暖一些。`,
    thought_weekend:  d => `这个月的 ${d.total} 个想法，大多降落在周末。`,
    thought_weekday:  () => `你的想法几乎都在工作日涌现——周末反而安静。`,
    river_wider:      d => `这一周，河流比上一周宽了 ${Math.abs(d.change)}%。`,
    river_narrower:   () => `这一周，河流比上一周窄了一些。也许在酝酿什么。`,
    silence_ended:    d => `上一次河流完全空白，是 ${d.daysAgo} 天前。`,
    entity_companion: d => d.ageMonths >= 12
        ? `${d.title}已经陪了你 ${d.ageMonths} 个月了。`
        : `${d.title}来到你身边，已经 ${d.ageDays} 天。`,
    entity_bond:      d => `${d.itemTitle}连接着你的 ${d.linkCount} 个行动。`,
    entity_growth:    d => `这个月，你的世界里多了 ${d.count} 件新事物。`,
    project_growing:  d => `「${d.title}」下面已经生长出 ${d.actionCount} 个行动了。`,
    goal_dominance:   d => `通向「${d.title}」的行动，占了你这个月 ${d.percent}% 的时间。`,
    goal_warm:        d => `做和「${d.title}」有关的事时，你的情绪总是更亮一些。`,
};

// ==============================
// 主发现函数
// ==============================

export const discoverLingxi = async () => {
    try {
        const candidates = [];

        // 门槛：至少有 3 天打卡
        const totalDays = await db.getFirstAsync(`
            SELECT COUNT(DISTINCT date) as cnt FROM habit_logs WHERE date >= ?
        `, daysAgoDate(90));
        const hasBehavior = totalDays && totalDays.cnt >= 3;

        // ══════ 行为 ══════
        if (hasBehavior) {
            const streaks = await getActionStreaks();
            const best = streaks.sort((a, b) => b.streak - a.streak)[0];
            if (best && best.streak >= 14)
                candidates.push({ id: `streak-${best.id}-${best.streak}`, text: T.streak(best), priority: 10 + best.streak });

            const anchors = await getMoodAnchors();
            if (anchors.length > 0) {
                const top = anchors.sort((a, b) => (b.avgMood - b.globalAvg) - (a.avgMood - a.globalAvg))[0];
                candidates.push({ id: `mood-anchor-${top.id}`, text: T.mood_anchor(top), priority: 15 });
            }

            const width = await getRiverWidthChange();
            if (width)
                candidates.push({ id: `river-w-${width.change > 0 ? 'w' : 'n'}`, text: width.change > 0 ? T.river_wider(width) : T.river_narrower(width), priority: 6 });

            const silence = await getLastSilence();
            if (silence)
                candidates.push({ id: `silence-${silence.daysAgo}`, text: T.silence_ended(silence), priority: 5 });
        }

        // ══════ 想法 ══════
        const rhythm = await getThoughtRhythm();
        if (rhythm)
            candidates.push({ id: `thought-${rhythm.type}`, text: rhythm.type === 'weekend_heavy' ? T.thought_weekend(rhythm) : T.thought_weekday(rhythm), priority: 8 });

        // ══════ 实体 ══════
        const companion = await getEntityCompanion();
        if (companion)
            candidates.push({ id: `entity-c-${companion.ageDays}`, text: T.entity_companion(companion), priority: companion.ageMonths >= 6 ? 12 : 7 });

        const bond = await getEntityActionBond();
        if (bond)
            candidates.push({ id: `entity-b-${bond.itemTitle}`, text: T.entity_bond(bond), priority: 9 });

        const eg = await getEntityGrowth();
        if (eg)
            candidates.push({ id: `entity-g-${eg.count}`, text: T.entity_growth(eg), priority: 4 });

        // ══════ 项目 ══════
        const project = await getProjectGrowth();
        if (project)
            candidates.push({ id: `proj-${project.id}`, text: T.project_growing(project), priority: 8 });

        // ══════ 目标 ══════
        if (hasBehavior) {
            const goalDom = await getGoalTimeDominance();
            if (goalDom)
                candidates.push({ id: `goal-d-${goalDom.title}`, text: T.goal_dominance(goalDom), priority: 11 });

            const goalMood = await getGoalMood();
            if (goalMood)
                candidates.push({ id: `goal-m-${goalMood.title}`, text: T.goal_warm(goalMood), priority: 13 });
        }

        candidates.sort((a, b) => b.priority - a.priority);
        return candidates[0] || null;
    } catch (e) {
        console.error('discoverLingxi failed:', e);
        return null;
    }
};

export default discoverLingxi;
