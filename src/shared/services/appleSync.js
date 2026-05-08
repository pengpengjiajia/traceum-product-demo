/**
 * appleSync.js
 *
 * Apple 日历 & 提醒事项 同步服务
 *
 * 功能：
 * - 请求日历 & 提醒事项权限
 * - 获取/创建 App 专属日历（Traceum 日历）— 私有 helper
 * - 将行动同步到 Apple 日历事件 / 提醒事项
 * - 批量导入 Apple 日历事件到 App
 * - 批量导出 App 行动到 Apple 日历
 */

import * as Calendar from 'expo-calendar';
import {
    getExistingAppleEventIds,
    getExportableAppleCalendarActions,
    insertImportedAppleCalendarAction,
    linkAppleEventToPlan,
    linkAppleReminderToPlan,
} from '@shared/database';
import {
    supportsAppleCalendarSync,
    supportsAppleReminderSync,
    supportsSystemCalendarRoundtrip,
} from '@shared/platform/platformCapabilities';
import { formatLocalDate, getTodayDate } from "@shared/utils/date";

// App 专属日历名称
const APP_CALENDAR_NAME = 'Traceum · 行动';
const APP_REMINDER_CALENDAR_NAME = 'Traceum · 提醒';
const LEGACY_APP_CALENDAR_NAMES = ['有径 · 行动', '有迹 · 行动', '减熵 · 行动'];
const LEGACY_APP_REMINDER_CALENDAR_NAMES = ['有径 · 提醒', '有迹 · 提醒', '减熵 · 提醒'];

// 缓存已获取的日历 ID，避免每次都查询
let _cachedCalendarId = null;
let _cachedReminderCalendarId = null;

const isAppManagedCalendarTitle = (title) =>
    title === APP_CALENDAR_NAME || LEGACY_APP_CALENDAR_NAMES.includes(title);

const isAppManagedReminderTitle = (title) =>
    title === APP_REMINDER_CALENDAR_NAME || LEGACY_APP_REMINDER_CALENDAR_NAMES.includes(title);

const findAppManagedCalendar = (calendars, title, legacyTitles) =>
    calendars.find(c => c.title === title) ||
    calendars.find(c => legacyTitles.includes(c.title));

const renameCalendarIfNeeded = async (calendar, title) => {
    if (!calendar || calendar.title === title) return;
    try {
        await Calendar.updateCalendarAsync(calendar.id, { title, name: title });
    } catch (e) {
        console.warn('更新系统日历名称失败:', e);
    }
};

// ==================== 权限管理 ====================

export const requestCalendarPermission = async () => {
    if (!supportsAppleCalendarSync) return false;
    try {
        const { status } = await Calendar.requestCalendarPermissionsAsync();
        return status === 'granted';
    } catch (e) {
        console.warn('日历权限请求失败:', e);
        return false;
    }
};

export const requestRemindersPermission = async () => {
    if (!supportsAppleReminderSync) return false;
    try {
        const { status } = await Calendar.requestRemindersPermissionsAsync();
        return status === 'granted';
    } catch (e) {
        console.warn('提醒事项权限请求失败:', e);
        return false;
    }
};

// ==================== 私有 Helper: 获取/创建 App 日历 ====================

/**
 * 获取或创建 App 专属日历（私有，不对外导出）
 * @returns {string|null} 日历 ID
 */
const getOrCreateAppCalendar = async () => {
    if (_cachedCalendarId) return _cachedCalendarId;
    try {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const existing = findAppManagedCalendar(
            calendars,
            APP_CALENDAR_NAME,
            LEGACY_APP_CALENDAR_NAMES,
        );
        if (existing) {
            await renameCalendarIfNeeded(existing, APP_CALENDAR_NAME);
            _cachedCalendarId = existing.id;
            return existing.id;
        }
        // 创建新日历
        const sources = await Calendar.getSourcesAsync();
        const source = sources.find(s => s.type === Calendar.SourceType.LOCAL)
            || sources.find(s => s.type === Calendar.SourceType.CALDAV)
            || sources[0];
        if (!source) return null;

        const id = await Calendar.createCalendarAsync({
            title: APP_CALENDAR_NAME,
            color: '#5C9EFF',
            entityType: Calendar.EntityTypes.EVENT,
            sourceId: source.id,
            source,
            name: APP_CALENDAR_NAME,
            ownerAccount: 'personal',
            accessLevel: Calendar.CalendarAccessLevel.OWNER,
        });
        _cachedCalendarId = id;
        return id;
    } catch (e) {
        console.warn('获取/创建日历失败:', e);
        return null;
    }
};

/**
 * 获取或创建 App 专属提醒事项日历（私有，不对外导出）
 * @returns {string|null} 提醒日历 ID
 */
const getOrCreateReminderCalendar = async () => {
    if (_cachedReminderCalendarId) return _cachedReminderCalendarId;
    try {
        const lists = await Calendar.getCalendarsAsync(Calendar.EntityTypes.REMINDER);
        const existing = findAppManagedCalendar(
            lists,
            APP_REMINDER_CALENDAR_NAME,
            LEGACY_APP_REMINDER_CALENDAR_NAMES,
        );
        if (existing) {
            await renameCalendarIfNeeded(existing, APP_REMINDER_CALENDAR_NAME);
            _cachedReminderCalendarId = existing.id;
            return existing.id;
        }
        const sources = await Calendar.getSourcesAsync();
        const source = sources.find(s => s.type === Calendar.SourceType.LOCAL)
            || sources[0];
        if (!source) return null;

        const id = await Calendar.createCalendarAsync({
            title: APP_REMINDER_CALENDAR_NAME,
            entityType: Calendar.EntityTypes.REMINDER,
            sourceId: source.id,
            source,
            name: APP_REMINDER_CALENDAR_NAME,
            ownerAccount: 'personal',
        });
        _cachedReminderCalendarId = id;
        return id;
    } catch (e) {
        console.warn('获取/创建提醒日历失败:', e);
        return null;
    }
};

// ==================== 同步行动 → Apple 日历 ====================

const buildDate = (date, time) => {
    if (!date || !time) return null;
    const [h, m] = time.split(':').map(Number);
    const [year, month, day] = date.split('-').map(Number);
    if (!year || !month || !day || Number.isNaN(h) || Number.isNaN(m)) return null;
    const d = new Date(year, month - 1, day, h, m, 0, 0);
    return d;
};

export const syncActionToCalendar = async (action, dateStr) => {
    if (!supportsAppleCalendarSync) return null;
    if (!action.start_time || !action.end_time || !dateStr) return null;

    try {
        const calendarId = await getOrCreateAppCalendar();
        if (!calendarId) return null;

        const startDate = buildDate(dateStr, action.start_time);
        const endDate = buildDate(dateStr, action.end_time);
        if (!startDate || !endDate) return null;

        const notes = [
            action._contextText ? `来源: ${action._contextText}` : '',
            `由「Traceum」App 同步`,
        ].filter(Boolean).join('\n');

        if (action.apple_event_id) {
            try {
                await Calendar.updateEventAsync(action.apple_event_id, {
                    title: action.title, startDate, endDate, notes,
                });
                return action.apple_event_id;
            } catch (updateErr) {
                console.warn('更新日历事件失败，将重新创建:', updateErr);
            }
        }

        const eventId = await Calendar.createEventAsync(calendarId, {
            title: action.title, startDate, endDate, notes,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });

        if (eventId) {
            try {
                const linked = await linkAppleEventToPlan(action.id, eventId);
                if (!linked) {
                    console.warn('回写 apple_event_id 失败:', { actionId: action.id, eventId });
                }
            } catch (linkErr) {
                console.warn('回写 apple_event_id 失败:', linkErr);
            }
        }

        return eventId;
    } catch (e) {
        console.warn('同步行动到日历失败:', e);
        return null;
    }
};

// ==================== 同步行动 → Apple 提醒事项 ====================

export const syncActionToReminder = async (action, dateStr) => {
    if (!supportsAppleReminderSync) return null;
    if (!dateStr) return null;

    try {
        const calendarId = await getOrCreateReminderCalendar();
        if (!calendarId) return null;

        const dueTime = action.start_time || '09:00';
        const dueDate = buildDate(dateStr, dueTime);
        if (!dueDate) return null;

        const notes = [
            action._contextText ? `来源: ${action._contextText}` : '',
            `由「Traceum」App 同步`,
        ].filter(Boolean).join('\n');

        if (action.apple_reminder_id) {
            try {
                await Calendar.updateReminderAsync(action.apple_reminder_id, {
                    title: action.title, dueDate, notes,
                });
                return action.apple_reminder_id;
            } catch (updateErr) {
                console.warn('更新提醒事项失败，将重新创建:', updateErr);
            }
        }

        const reminderId = await Calendar.createReminderAsync(calendarId, {
            title: action.title, dueDate, notes, startDate: dueDate,
        });

        if (reminderId) {
            try {
                const linked = await linkAppleReminderToPlan(action.id, reminderId);
                if (!linked) {
                    console.warn('回写 apple_reminder_id 失败:', { actionId: action.id, reminderId });
                }
            } catch (linkErr) {
                console.warn('回写 apple_reminder_id 失败:', linkErr);
            }
        }

        return reminderId;
    } catch (e) {
        console.warn('同步行动到提醒事项失败:', e);
        return null;
    }
};

// ==================== 批量导入 Apple 日历 → App ====================

export const importAllAppleEvents = async () => {
    if (!supportsSystemCalendarRoundtrip) return { imported: 0, skipped: 0, errors: 0 };

    try {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const externalCalendarIds = calendars
            .filter(c => !isAppManagedCalendarTitle(c.title))
            .map(c => c.id);

        if (externalCalendarIds.length === 0) return { imported: 0, skipped: 0, errors: 0 };

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 60);
        endDate.setHours(23, 59, 59, 999);

        const events = await Calendar.getEventsAsync(externalCalendarIds, startDate, endDate);
        const results = { imported: 0, skipped: 0, errors: 0 };

        const existingIds = new Set(await getExistingAppleEventIds());

        for (const event of events) {
            try {
                if (event.allDay) { results.skipped++; continue; }
                if (existingIds.has(event.id)) { results.skipped++; continue; }

                const eventStart = new Date(event.startDate);
                const eventEnd = new Date(event.endDate);
                const startTime = `${eventStart.getHours().toString().padStart(2, '0')}:${eventStart.getMinutes().toString().padStart(2, '0')}`;
                const endTime = `${eventEnd.getHours().toString().padStart(2, '0')}:${eventEnd.getMinutes().toString().padStart(2, '0')}`;
                const dateStr = formatLocalDate(eventStart);
                const id = `apple_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
                const now = Date.now();
                const calName = event.calendar?.title || '';
                const notes = [event.notes || '', calName ? `来源日历: ${calName}` : '', '从 Apple 日历导入'].filter(Boolean).join('\n');

                const inserted = await insertImportedAppleCalendarAction({
                    id,
                    title: event.title || '(无标题)',
                    content: notes,
                    status: 'todo',
                    startDate: dateStr,
                    endDate: dateStr,
                    startTime,
                    endTime,
                    appleEventId: event.id,
                    createdAt: now,
                    updatedAt: now,
                });
                if (!inserted) {
                    throw new Error('insertImportedAppleCalendarAction returned false');
                }
                results.imported++;
            } catch (e) {
                results.errors++;
                console.warn(`导入事件 "${event.title}" 失败:`, e);
            }
        }

        return results;
    } catch (e) {
        console.warn('批量导入失败:', e);
        throw e;
    }
};

// ==================== 批量导出 App 行动 → Apple 日历 ====================

export const exportAllActionsToCalendar = async () => {
    if (!supportsSystemCalendarRoundtrip) return { exported: 0, skipped: 0, errors: 0 };

    try {
        const calendarId = await getOrCreateAppCalendar();
        if (!calendarId) throw new Error('无法获取日历');

        const actions = await getExportableAppleCalendarActions();

        const results = { exported: 0, skipped: 0, errors: 0 };

        for (const action of actions) {
            try {
                if (action.apple_event_id) { results.skipped++; continue; }

                const dateStr = action.start_date || getTodayDate();
                const startDate = buildDate(dateStr, action.start_time);
                const endDate = buildDate(dateStr, action.end_time);
                if (!startDate || !endDate) { results.skipped++; continue; }

                const eventId = await Calendar.createEventAsync(calendarId, {
                    title: action.title, startDate, endDate,
                    notes: `由「Traceum」App 导出`,
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                });

                if (eventId) {
                    const linked = await linkAppleEventToPlan(action.id, eventId);
                    if (!linked) {
                        throw new Error('linkAppleEventToPlan returned false');
                    }
                }
                results.exported++;
            } catch (e) {
                results.errors++;
                console.warn(`导出行动 "${action.title}" 失败:`, e);
            }
        }

        return results;
    } catch (e) {
        console.warn('批量导出失败:', e);
        throw e;
    }
};
