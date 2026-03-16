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
 * - 专注记录 → focus_sessions (plan_id, duration_seconds, ended_at)
 * - 想法     → thoughts (type='thought', parent_id, created_at)
 * - 实体     → items (title, status, created_at)
 * - 关联     → links (source_id, target_id)
 * - 规划     → plans (type='goal'/'project'/'action', parent_id, goal_id)
 */

import { db } from './core';

// ── 工具函数 ──
const today = () => new Date().toISOString().slice(0, 10);
const daysAgoDate = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
};

// ==============================
// 行为维度
// ==============================

/** 连续打卡天数 */
const getActionStreaks = async () => {
    try {
        const rows = await db.getAllAsync(`
            SELECT p.id, p.title,
                   COUNT(DISTINCT hl.date) as total_days
            FROM habit_logs hl
            JOIN plans p ON hl.plan_id = p.id
            WHERE p.type = 'action' AND p.status != 'done' AND p.status != 'farewell'
            GROUP BY p.id
            HAVING total_days >= 7
        `);

        const results = [];
        const todayStr = today();
        for (const row of rows) {
            const days = await db.getAllAsync(`
                SELECT DISTINCT date as d FROM habit_logs
                WHERE plan_id = ? ORDER BY d DESC
            `, row.id);

            let streak = 0;
            const t = new Date(todayStr);
            for (let i = 0; i < days.length; i++) {
                const expected = new Date(t);
                expected.setDate(expected.getDate() - i);
                const expectedStr = expected.toISOString().slice(0, 10);
                if (days[i].d === expectedStr) {
                    streak++;
                } else {
                    break;
                }
            }
            if (streak >= 7) {
                results.push({ ...row, streak });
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
            WHERE hl.mood IS NOT NULL AND hl.mood > 0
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
            SELECT COALESCE(SUM(duration_seconds), 0) as total
            FROM focus_sessions WHERE ended_at > ?
        `, thisWeekStart);

        const lastWeek = await db.getFirstAsync(`
            SELECT COALESCE(SUM(duration_seconds), 0) as total
            FROM focus_sessions WHERE ended_at > ? AND ended_at <= ?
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

/** 陪伴最久的实体 */
const getEntityCompanion = async () => {
    try {
        const row = await db.getFirstAsync(`
            SELECT id, title, created_at
            FROM items
            WHERE status != 'archived' AND title IS NOT NULL AND title != ''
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
            WHERE p.type = 'action' AND p.status != 'done'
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

/** 实体增长 */
const getEntityGrowth = async () => {
    try {
        const cutoff = Date.now() - 30 * 86400000;
        const row = await db.getFirstAsync(`
            SELECT COUNT(*) as cnt FROM items WHERE created_at > ? AND status != 'archived'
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
            JOIN plans c ON c.parent_id = p.id AND c.type = 'action'
            WHERE p.type = 'project' AND p.status != 'done' AND p.status != 'farewell'
              AND c.status != 'done' AND c.status != 'farewell'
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
        const rows = await db.getAllAsync(`
            SELECT g.id, g.title,
                   COALESCE(SUM(fs.duration_seconds), 0) as totalSecs
            FROM plans g
            JOIN plans act ON act.goal_id = g.id AND act.type = 'action'
            JOIN focus_sessions fs ON fs.plan_id = act.id
            WHERE g.type = 'goal' AND g.status != 'done' AND g.status != 'farewell'
              AND fs.ended_at > ?
            GROUP BY g.id
            HAVING totalSecs > 0
            ORDER BY totalSecs DESC
        `, cutoff);

        if (rows.length < 2) return null;
        const total = rows.reduce((s, r) => s + r.totalSecs, 0);
        const top = rows[0];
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
        const rows = await db.getAllAsync(`
            SELECT g.id, g.title,
                   AVG(hl.mood) as avgMood,
                   COUNT(*) as cnt
            FROM plans g
            JOIN plans act ON act.goal_id = g.id AND act.type = 'action'
            JOIN habit_logs hl ON hl.plan_id = act.id
            WHERE g.type = 'goal' AND g.status != 'done' AND g.status != 'farewell'
              AND hl.mood IS NOT NULL AND hl.mood > 0
            GROUP BY g.id
            HAVING cnt >= 5
            ORDER BY avgMood DESC
            LIMIT 1
        `);
        if (!rows[0]) return null;

        const global = await db.getFirstAsync(`
            SELECT AVG(mood) as avg FROM habit_logs WHERE mood IS NOT NULL AND mood > 0
        `);
        if (!global?.avg || rows[0].avgMood - global.avg < 0.3) return null;
        return { title: rows[0].title };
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
