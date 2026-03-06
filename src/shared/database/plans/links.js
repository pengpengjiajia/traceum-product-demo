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

export const unlinkHabitFromItem = async (habitId, itemId) => {
    try {
        await db.runAsync(
            "DELETE FROM habit_items WHERE habit_id = ? AND item_id = ?",
            habitId, itemId,
        );
        return true;
    } catch (e) {
        console.error("unlinkHabitFromItem failed:", e);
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

export const getHabitItemUnit = async (habitId, itemId) => {
    try {
        const row = await db.getFirstAsync(
            "SELECT unit FROM habit_items WHERE habit_id = ? AND item_id = ?",
            habitId, itemId,
        );
        return row?.unit || null;
    } catch (e) {
        console.error("getHabitItemUnit failed:", e);
        return null;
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

// --- Thought → Diary Migration ---

export const migrateThoughtToDiary = async (
    id, title, content, date,
    images = [], mentionedItemIds = [], mentionsDetails = null,
) => {
    const imagesJson = JSON.stringify(images);
    try {
        await db.withTransactionAsync(async () => {
            const thought = await db.getFirstAsync(
                "SELECT created_at FROM thoughts WHERE id = ?", id,
            );
            const createdAt = thought ? thought.created_at : Date.now();

            await db.runAsync(
                "INSERT INTO diaries (id, title, content, date, images, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                id, title, content, date, imagesJson, createdAt,
            );

            for (const itemId of mentionedItemIds) {
                await db.runAsync(
                    "INSERT INTO diary_mentions (diary_id, item_id) VALUES (?, ?)",
                    id, itemId,
                );
            }

            await db.runAsync("DELETE FROM thoughts WHERE id = ?", id);
            await db.runAsync("DELETE FROM thought_logs WHERE thought_id = ?", id);

            await db.runAsync(
                "UPDATE links SET target_type = ? WHERE target_id = ?",
                "diary", id,
            );

            if (mentionsDetails !== null) {
                await db.runAsync("DELETE FROM links WHERE source_id = ?", id);
                for (const m of mentionsDetails) {
                    const linkId =
                        Date.now().toString() + Math.random().toString(36).substring(2, 6);
                    await db.runAsync(
                        "INSERT OR IGNORE INTO links (id, source_id, source_type, target_id, target_type, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                        linkId, id, "diary", m.id, m.type || "node", Date.now(),
                    );
                }
            } else {
                await db.runAsync(
                    "UPDATE links SET source_type = ? WHERE source_id = ?",
                    "diary", id,
                );
            }
        });
        return true;
    } catch (e) {
        console.error("Error migrating thought to diary:", e);
        return false;
    }
};

// --- Goal Activity Dates ---

export const getGoalActivityDates = async (goalId) => {
    try {
        const habitsResult = await db.getAllAsync(
            `SELECT date 
            FROM habit_logs 
            WHERE plan_id IN (SELECT id FROM plans WHERE parent_id = ? AND type='habit')`,
            goalId,
        );
        const allDates = [...habitsResult].map((item) => ({ date: item.date }));
        return allDates;
    } catch (e) {
        console.error("Error getting goal activity dates:", e);
        return [];
    }
};
