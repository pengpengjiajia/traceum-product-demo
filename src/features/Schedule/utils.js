
import { getAllHabitLogs } from '@shared/database/database';

export const calculateStreak = (planId, habitLogs) => {
    if (!habitLogs[planId]) return 0;
    const dates = Array.from(habitLogs[planId]).sort((a, b) => new Date(b) - new Date(a)); // Descending
    if (dates.length === 0) return 0;

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Check if streak is active (today or yesterday checked)
    if (dates[0] !== todayStr && dates[0] !== yesterdayStr) {
        return 0;
    }

    let streak = 0;
    let currentDate = new Date(dates[0]);

    for (let i = 0; i < dates.length; i++) {
        const d = new Date(dates[i]);
        // Simple check: is this date exactly 1 day before current (or same for first)
        // Ideally we check consecutive days.
        // Simplified logic: iterate dates and check continuity.
        // However, we already have sorted dates.
        // If current date is consecutive to previous processed date..

        // Re-implement logic from MemoryScreen if possible or write robust one.
        // Assuming dates are continuous for streak.
        if (i === 0) {
            streak = 1;
            currentDate = d;
            continue;
        }

        const diff = (currentDate - d) / (1000 * 60 * 60 * 24);
        if (diff === 1) {
            streak++;
            currentDate = d;
        } else {
            break;
        }
    }
    return streak;
};
