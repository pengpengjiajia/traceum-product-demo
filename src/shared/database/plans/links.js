import { db } from "../core";

// --- Graph Data Functions: Habit ↔ Item Linking ---

const normalizeHabitItemUnit = (unit) => {
    if (typeof unit !== "string") return null;
    const trimmed = unit.trim();
    return trimmed.length > 0 ? trimmed : null;
};

export const linkHabitToItem = async (habitId, itemId, unit = null) => {
    try {
        const id =
            "hi_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        const now = Date.now();
        const normalizedUnit = normalizeHabitItemUnit(unit);
        await db.runAsync(
            `INSERT OR IGNORE INTO habit_items (id, habit_id, item_id, created_at, unit)
             SELECT ?, ?, ?, ?, ?
             WHERE EXISTS (
               SELECT 1 FROM plans p
               WHERE p.id = ?
                 AND p.type = 'habit'
                 AND p.deleted_at IS NULL
             )
               AND EXISTS (
                 SELECT 1 FROM items i
                 WHERE i.id = ?
                   AND i.deleted_at IS NULL
                   AND (i.status IS NULL OR i.status != '告别')
             )`,
            id, habitId, itemId, now, normalizedUnit, habitId, itemId,
        );
        if (normalizedUnit) {
            await updateHabitItemUnit(habitId, itemId, normalizedUnit);
        }
        const linked = await db.getFirstAsync(
            `SELECT hi.id
             FROM habit_items hi
             INNER JOIN plans p ON p.id = hi.habit_id
             INNER JOIN items i ON i.id = hi.item_id
             WHERE hi.habit_id = ?
               AND hi.item_id = ?
               AND p.type = 'habit'
               AND p.deleted_at IS NULL
               AND i.deleted_at IS NULL
               AND (i.status IS NULL OR i.status != '告别')`,
            habitId, itemId,
        );
        return !!linked;
    } catch (e) {
        console.error("linkHabitToItem failed:", e);
        return false;
    }
};




export const getHabitLinkedItems = async (habitId) => {
    try {
        const results = await db.getAllAsync(
            `SELECT i.*, hi.unit as link_unit FROM items i
            INNER JOIN habit_items hi ON hi.item_id = i.id
            INNER JOIN plans p ON p.id = hi.habit_id
            WHERE hi.habit_id = ?
              AND p.type = 'habit'
              AND p.deleted_at IS NULL
              AND i.deleted_at IS NULL
              AND (i.status IS NULL OR i.status != '告别')`,
            habitId,
        );
        return results;
    } catch (e) {
        console.error("getHabitLinkedItems failed:", e);
        return [];
    }
};

export const updateHabitItemUnit = async (habitId, itemId, unit) => {
    try {
        const normalizedUnit = normalizeHabitItemUnit(unit);
        if (!normalizedUnit) {
            return false;
        }
        const result = await db.runAsync(
            `UPDATE habit_items
             SET unit = ?
             WHERE habit_id = ?
               AND item_id = ?
               AND EXISTS (
                 SELECT 1 FROM plans p
                 WHERE p.id = habit_items.habit_id
                   AND p.type = 'habit'
                   AND p.deleted_at IS NULL
               )
               AND EXISTS (
                 SELECT 1 FROM items i
                 WHERE i.id = habit_items.item_id
                   AND i.deleted_at IS NULL
                   AND (i.status IS NULL OR i.status != '告别')
               )`,
            normalizedUnit, habitId, itemId,
        );
        return (result?.changes || 0) > 0;
    } catch (e) {
        console.error("updateHabitItemUnit failed:", e);
        return false;
    }
};

export const unlinkHabitFromItem = async (habitId, itemId) => {
    try {
        const result = await db.runAsync(
            `DELETE FROM habit_items
             WHERE habit_id = ?
               AND item_id = ?
               AND EXISTS (
                 SELECT 1 FROM plans p
                 WHERE p.id = habit_items.habit_id
                   AND p.type = 'habit'
                   AND p.deleted_at IS NULL
               )`,
            habitId, itemId,
        );
        return (result?.changes || 0) > 0;
    } catch (e) {
        console.error("unlinkHabitFromItem failed:", e);
        return false;
    }
};




export const getItemHabitDetails = async (itemId) => {
    try {
        const habits = await db.getAllAsync(
            `SELECT p.id, p.title, p.color_type, hi.unit as unit
       FROM plans p
       INNER JOIN habit_items hi ON hi.habit_id = p.id
       WHERE hi.item_id = ?
         AND p.type = 'habit'
         AND p.deleted_at IS NULL`,
            itemId,
        );

        const result = [];
        for (const habit of habits) {
            const logs = await db.getAllAsync(
                `SELECT date, value, COALESCE(unit, ?) as unit
         FROM habit_logs
         WHERE plan_id = ?
         ORDER BY date DESC`,
                habit.unit || '次', habit.id,
            );
            let totalValue = 0;
            logs.forEach(l => {
                if (l.value) totalValue += parseFloat(l.value) || 0;
            });
            result.push({
                habitId: habit.id,
                habitTitle: habit.title,
                colorType: habit.color_type,
                unit: habit.unit || '次',
                totalCount: logs.length,
                totalValue: Math.round(totalValue * 10) / 10,
                logs,
            });
        }
        return result;
    } catch (e) {
        console.error("getItemHabitDetails failed:", e);
        return [];
    }
};
