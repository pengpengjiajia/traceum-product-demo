/**
 * tagWeights.js — 标签能量权重管理
 *
 * 每个标签（SOUL_COLORS key 或 custom|#HEX|Label）可设置能量权重 0.0~1.0
 * 权重影响 EnergyArc 的专注时间加权计算
 *
 * 未存储的标签默认权重 = 1.0
 */

import { db } from './core';

/**
 * 获取所有已设定的标签权重
 * @returns {Promise<Object>} { tagKey: { weight, customColor, customLabel } }
 */
export const getAllTagWeights = async () => {
    try {
        const rows = await db.getAllAsync('SELECT * FROM tag_weights');
        const map = {};
        rows.forEach(r => {
            map[r.tag_key] = {
                weight: r.weight ?? 1.0,
                customColor: r.custom_color,
                customLabel: r.custom_label,
            };
        });
        return map;
    } catch (e) {
        console.error('getAllTagWeights failed:', e);
        return {};
    }
};

/**
 * 设置标签权重（UPSERT）
 * @param {string} tagKey - 标签键，如 'work' 或 'custom|#FF0000|运动'
 * @param {number} weight - 0.0 ~ 1.0
 * @param {string|null} customColor - 可选，自定义颜色覆盖
 * @param {string|null} customLabel - 可选，自定义标签名覆盖
 */
export const setTagWeight = async (tagKey, weight, customColor = null, customLabel = null) => {
    try {
        await db.runAsync(
            `INSERT INTO tag_weights (tag_key, weight, custom_color, custom_label)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(tag_key) DO UPDATE SET
               weight = excluded.weight,
               custom_color = excluded.custom_color,
               custom_label = excluded.custom_label`,
            tagKey,
            Math.max(0, Math.min(1, weight)),
            customColor,
            customLabel,
        );
    } catch (e) {
        console.error('setTagWeight failed:', e);
    }
};

/**
 * 获取单个标签的权重
 * @param {string} tagKey
 * @returns {Promise<number>} 权重值，默认 1.0
 */
export const getTagWeight = async (tagKey) => {
    try {
        const row = await db.getFirstAsync(
            'SELECT weight FROM tag_weights WHERE tag_key = ?',
            tagKey,
        );
        return row?.weight ?? 1.0;
    } catch (e) {
        return 1.0;
    }
};

/**
 * 删除标签权重（恢复默认 1.0）
 */
export const deleteTagWeight = async (tagKey) => {
    try {
        await db.runAsync('DELETE FROM tag_weights WHERE tag_key = ?', tagKey);
    } catch (e) {
        console.error('deleteTagWeight failed:', e);
    }
};
