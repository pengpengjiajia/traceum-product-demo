import { db } from './core';

// =============================================
// 自定义颜色标签 CRUD
// =============================================

/** 获取所有用户自定义颜色标签（按 sort_order 排序） */
export const getCustomColorLabels = async () => {
    return db.getAllAsync('SELECT * FROM color_labels ORDER BY sort_order ASC, created_at ASC');
};

/** 新增自定义颜色标签 */
export const addColorLabel = async (key, color, label) => {
    const maxOrder = await db.getFirstAsync('SELECT MAX(sort_order) as m FROM color_labels');
    const order = (maxOrder?.m ?? -1) + 1;
    await db.runAsync(
        'INSERT OR REPLACE INTO color_labels (key, color, label, sort_order, created_at) VALUES (?, ?, ?, ?, ?)',
        key, color, label, order, Date.now()
    );
};



/** 删除颜色标签 */
export const deleteColorLabel = async (key) => {
    const row = await db.getFirstAsync(
        'SELECT color, label FROM color_labels WHERE key = ?',
        key
    );

    await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM color_labels WHERE key = ?', key);

        if (row?.color && row?.label) {
            await db.runAsync(
                "UPDATE plans SET color_type = 'pure', updated_at = ? WHERE color_type = ?",
                Date.now(),
                `custom|${row.color}|${row.label}`
            );
        }
    });
};
