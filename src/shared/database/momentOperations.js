/**
 * momentOperations.js — 此刻 (Moment) 系统 CRUD
 * 
 * Moment = thoughts(type='moment') + moment_meta（薄扩展表）
 * 核心身份在 thoughts 表（自动获得图谱/搜索/@提及），
 * 领域特征在 moment_meta 表（action_id, time_point, mood, date）。
 */

import { db } from './core';

/**
 * 创建一条「此刻」记录
 * @param {Object} params
 * @param {string} params.content  - 文字内容
 * @param {string} params.timePoint - 时间点 "HH:mm"
 * @param {number} params.mood     - 情绪 1-4 (😣😐😊🔥)
 * @param {string} params.date     - 日期 "YYYY-MM-DD"
 * @param {string} [params.actionId] - 关联的行动 ID (plans.id)
 * @param {string} [params.images]  - 图片 JSON 数组
 * @returns {Object} { id, content, timePoint, mood, date, actionId }
 */
export const createMoment = async ({ content, timePoint, mood, date, actionId = null, images = null }) => {
    const id = 'moment_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const now = Date.now();

    // 1. 在 thoughts 表中创建核心记录
    // type='thought' 确保被 getLifeTextureDetailedData 查询命中（TimeRiver 寄生珠）
    // parent_id='__capsule_moments__' 标识为时间胶囊记录，防止混入普通想法列表
    await db.runAsync(
        `INSERT INTO thoughts (id, title, content, type, parent_id, date, images, created_at, updated_at)
         VALUES (?, ?, ?, 'thought', '__capsule_moments__', ?, ?, ?, ?)`,
        id, content || '', content || '', date, images, now, now
    );

    // 2. 在 moment_meta 表中创建扩展记录
    await db.runAsync(
        `INSERT INTO moment_meta (thought_id, action_id, time_point, mood, date)
         VALUES (?, ?, ?, ?, ?)`,
        id, actionId, timePoint, mood, date
    );

    return { id, content, timePoint, mood, date, actionId, images };
};

/**
 * 获取指定日期的所有「此刻」记录（用于时间轴 ○ 点渲染）
 * 返回: [{ id, title, time_point, action_id }]
 */
export const getMomentsForDate = async (dateStr) => {
    try {
        return await db.getAllAsync(
            `SELECT t.id, t.title, mm.time_point, mm.action_id
             FROM thoughts t
             JOIN moment_meta mm ON mm.thought_id = t.id
             WHERE mm.date = ? AND t.deleted_at IS NULL
             ORDER BY mm.time_point ASC`,
            dateStr
        );
    } catch (e) {
        console.error('getMomentsForDate failed:', e);
        return [];
    }
};

/**
 * 获取日期范围内的「此刻」记录（用于时间河流详情页回放）
 * @param {string} startDate - 日期 "YYYY-MM-DD"
 * @param {string} endDate   - 日期 "YYYY-MM-DD"
 * @returns {Array<{ id, title, date, created_at, time_point, action_id, action_title, mood }>}
 */
export const getMomentsByRange = async (startDate, endDate) => {
    try {
        return await db.getAllAsync(
            `SELECT t.id, t.title, t.content, t.created_at,
                    mm.date, mm.time_point, mm.action_id, mm.mood,
                    p.title as action_title
             FROM thoughts t
             JOIN moment_meta mm ON mm.thought_id = t.id
             LEFT JOIN plans p ON p.id = mm.action_id
             WHERE mm.date >= ? AND mm.date <= ? AND t.deleted_at IS NULL
             ORDER BY mm.date DESC, mm.time_point DESC, t.created_at DESC`,
            startDate,
            endDate
        );
    } catch (e) {
        console.error('getMomentsByRange failed:', e);
        return [];
    }
};

/**
 * 单独写入 moment_meta 行（BioDetail onSave 首次保存后使用）
 * @param {string} thoughtId
 * @param {{ timePoint, actionId, mood, date }} params
 */
export const insertMomentMeta = async (thoughtId, { timePoint, actionId = null, mood = null, date }) => {
    await db.runAsync(
        `INSERT INTO moment_meta (thought_id, action_id, time_point, mood, date)
         VALUES (?, ?, ?, ?, ?)`,
        thoughtId, actionId, timePoint, mood, date
    );
};
