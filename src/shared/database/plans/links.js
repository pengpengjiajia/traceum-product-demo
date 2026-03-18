import { db } from "../core";

// --- Graph Data Functions: Habit ↔ Item Linking ---

export const linkHabitToItem = async (habitId, itemId) => {
    try {
        const id =
            "hi_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
        const now = Date.now();
        await db.runAsync(
            "INSERT OR IGNORE INTO habit_items (id, habit_id, item_id, created_at) VALUES (?, ?, ?, ?)",
            id, habitId, itemId, now,
        );
        return true;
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
            WHERE hi.habit_id = ?`,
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
        await db.runAsync(
            "UPDATE habit_items SET unit = ? WHERE habit_id = ? AND item_id = ?",
            unit, habitId, itemId,
        );
        return true;
    } catch (e) {
        console.error("updateHabitItemUnit failed:", e);
        return false;
    }
};




export const getItemHabitDetails = async (itemId) => {
    try {
        const habits = await db.getAllAsync(
            `SELECT p.id, p.title, p.color_type, COALESCE(hi.unit, p.unit_template) as unit
       FROM plans p
       INNER JOIN habit_items hi ON hi.habit_id = p.id
       WHERE hi.item_id = ?`,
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



