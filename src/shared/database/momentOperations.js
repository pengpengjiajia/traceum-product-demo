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
    await db.runAsync(
        `INSERT INTO thoughts (id, title, content, type, images, created_at, updated_at)
         VALUES (?, ?, ?, 'moment', ?, ?, ?)`,
        id, content || '', content || '', images, now, now
    );

    // 2. 在 moment_meta 表中创建扩展记录
    await db.runAsync(
        `INSERT INTO moment_meta (thought_id, action_id, time_point, mood, date)
         VALUES (?, ?, ?, ?, ?)`,
        id, actionId, timePoint, mood, date
    );

    return { id, content, timePoint, mood, date, actionId, images };
};

