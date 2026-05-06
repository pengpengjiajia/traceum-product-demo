import { toMins } from '../components/breathing-timeline/BreathingTimeline.constants';

const MINUTES_IN_DAY = 24 * 60;
const CLOCK_TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?$/;
const DATE_TIME_RE = /^\d{4}-\d{2}-\d{2}[T\s]/;
const DATE_TIME_CLOCK_RE = /^\d{4}-\d{2}-\d{2}[T\s](\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?/;

const formatMinutesOfDay = (value) => {
    const total = Math.trunc(value);
    if (!Number.isFinite(total) || total < 0 || total >= MINUTES_IN_DAY) {
        return '';
    }

    const hour = Math.floor(total / 60);
    const minute = total % 60;
    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const formatDateClockTime = (value) => {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
        return '';
    }

    return `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
};

export const normalizeClockTime = (value) => {
    if (value instanceof Date) return formatDateClockTime(value);
    if (typeof value === 'number') return formatMinutesOfDay(value);
    if (typeof value !== 'string') return '';

    const trimmed = value.trim();
    const match = trimmed.match(CLOCK_TIME_RE);
    if (!match) {
        if (!DATE_TIME_RE.test(trimmed)) return '';

        const dateTimeMatch = trimmed.match(DATE_TIME_CLOCK_RE);
        if (dateTimeMatch) {
            return normalizeClockTime(dateTimeMatch.slice(1, 4).filter(Boolean).join(':'));
        }

        return formatDateClockTime(new Date(trimmed));
    }

    const hour = Number(match[1]);
    const minute = Number(match[2]);
    const second = match[3] === undefined ? 0 : Number(match[3]);
    if (
        !Number.isInteger(hour) ||
        !Number.isInteger(minute) ||
        !Number.isInteger(second) ||
        hour < 0 ||
        hour > 23 ||
        minute < 0 ||
        minute > 59 ||
        second < 0 ||
        second > 59
    ) {
        return '';
    }

    return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
};

const pickClockTime = (values) => {
    for (const value of values) {
        const normalized = normalizeClockTime(value);
        if (normalized) return normalized;
    }
    return '';
};

export const getActionStartTime = (action) => pickClockTime([
    action?.start_time,
    action?.startTime,
    action?._startTime,
    action?._displayStartTime,
    action?._scheduledStartTime,
    action?.schedule?.start_time,
    action?.schedule?.startTime,
]);

export const getActionEndTime = (action) => pickClockTime([
    action?.end_time,
    action?.endTime,
    action?._endTime,
    action?._displayEndTime,
    action?._scheduledEndTime,
    action?.schedule?.end_time,
    action?.schedule?.endTime,
]);

export const hasActionTimeAnchor = (action) => Boolean(getActionStartTime(action));

export const getActionDurationMinutes = (action) => {
    const startTime = getActionStartTime(action);
    const endTime = getActionEndTime(action);
    if (!startTime || !endTime) return 0;

    let mins = toMins(endTime) - toMins(startTime);
    if (mins <= 0) {
        mins += MINUTES_IN_DAY;
    }

    return Number.isFinite(mins) && mins > 0 ? mins : 0;
};

export const formatActionDuration = (action) => {
    const mins = getActionDurationMinutes(action);
    if (mins <= 0) return '';

    if (mins >= 60) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return m > 0 ? `${h}h${m}m` : `${h}h`;
    }

    return `${mins}m`;
};
