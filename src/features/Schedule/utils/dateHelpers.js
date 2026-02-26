
import { startOfWeek, endOfWeek, addDays, eachDayOfInterval, format, isSameDay } from 'date-fns';

/**
 * Filter plans for a specific date range
 * @param {Array} plans - All plans
 * @param {Object} habitLogs - Logs for habits
 * @param {Date} date - Specific date to check
 */
export const getActionsForDate = (plans, habitLogs, date) => {
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    const dateStr = format(checkDate, 'yyyy-MM-dd');
    const dayOfWeek = checkDate.getDay(); // 0-6

    return plans.filter(p => {
        // 1. Basic Status Check
        if (p.status === 'done') return false; // Or check completion date? Assuming active plans.

        // 2. Date Range Check (Start/End)
        const startDate = p.start_date ? new Date(p.start_date) : new Date(p.created_at);
        startDate.setHours(0, 0, 0, 0);
        if (checkDate < startDate) return false;

        if (p.end_date) {
            const endDate = new Date(p.end_date);
            endDate.setHours(0, 0, 0, 0);
            if (checkDate > endDate) return false;
        }

        // 3. Frequency Check
        const type = p.frequency_type || 'daily';

        if (type === 'daily') return true;

        if (type === 'weekly') {
            if (!p.frequency_value) return true; // Default all days if missing? Or none? Assuming daily if missing.
            const days = p.frequency_value.split(',');
            return days.includes(String(dayOfWeek));
        }

        if (type === 'interval') {
            const interval = parseInt(p.frequency_value);
            if (!interval || interval < 1) return true;

            const diffTime = checkDate.getTime() - startDate.getTime();
            const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

            return diffDays >= 0 && (diffDays % interval === 0);
        }

        return true;
    }).map(h => ({
        ...h,
        _isCompleted: habitLogs[h.id]?.has(dateStr)
    }));
};
