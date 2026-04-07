/**
 * appleSync.js
 *
 * Apple 日历 & 提醒事项 同步服务
 *
 * 功能：
 * - 请求日历 & 提醒事项权限
 * - 获取/创建 App 专属日历（「减熵」日历）— 私有 helper
 * - 将行动同步到 Apple 日历事件 / 提醒事项
 * - 批量导入 Apple 日历事件到 App
 * - 批量导出 App 行动到 Apple 日历
 */

import * as Calendar from 'expo-calendar';
import { Platform } from 'react-native';
import { db } from '@shared/database';

// App 专属日历名称
const APP_CALENDAR_NAME = '减熵 · 行动';
const APP_REMINDER_CALENDAR_NAME = '减熵 · 提醒';

// 缓存已获取的日历 ID，避免每次都查询
let _cachedCalendarId = null;
let _cachedReminderCalendarId = null;

// ==================== 权限管理 ====================

export const requestCalendarPermission = async () => {
    if (Platform.OS !== 'ios') return false;
    try {
        const { status } = await Calendar.requestCalendarPermissionsAsync();
        return status === 'granted';
    } catch (e) {
        console.warn('日历权限请求失败:', e);
        return false;
    }
};

export const requestRemindersPermission = async () => {
    if (Platform.OS !== 'ios') return false;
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
        const existing = calendars.find(c => c.title === APP_CALENDAR_NAME);
        if (existing) {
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
        const existing = lists.find(c => c.title === APP_REMINDER_CALENDAR_NAME);
        if (existing) {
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
    const d = new Date(date);
    d.setHours(h, m, 0, 0);
    return d;
};

export const syncActionToCalendar = async (action, dateStr) => {
    if (Platform.OS !== 'ios') return null;
    if (!action.start_time || !action.end_time || !dateStr) return null;

    try {
        const calendarId = await getOrCreateAppCalendar();
        if (!calendarId) return null;

        const startDate = buildDate(dateStr, action.start_time);
        const endDate = buildDate(dateStr, action.end_time);
        if (!startDate || !endDate) return null;

        const notes = [
            action._contextText ? `来源: ${action._contextText}` : '',
            `由「减熵」App 同步`,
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
                await db.runAsync('UPDATE plans SET apple_event_id = ? WHERE id = ?', eventId, action.id);
            } catch (dbErr) {
                console.warn('回写 apple_event_id 失败:', dbErr);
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
    if (Platform.OS !== 'ios') return null;
    if (!dateStr) return null;

    try {
        const calendarId = await getOrCreateReminderCalendar();
        if (!calendarId) return null;

        const dueTime = action.start_time || '09:00';
        const dueDate = buildDate(dateStr, dueTime);
        if (!dueDate) return null;

        const notes = [
            action._contextText ? `来源: ${action._contextText}` : '',
            `由「减熵」App 同步`,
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
                await db.runAsync('UPDATE plans SET apple_reminder_id = ? WHERE id = ?', reminderId, action.id);
            } catch (dbErr) {
                console.warn('回写 apple_reminder_id 失败:', dbErr);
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
    if (Platform.OS !== 'ios') return { imported: 0, skipped: 0, errors: 0 };

    try {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const externalCalendarIds = calendars
            .filter(c => c.title !== APP_CALENDAR_NAME)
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

        const existing = await db.getAllAsync('SELECT apple_event_id FROM plans WHERE apple_event_id IS NOT NULL');
        const existingIds = new Set(existing.map(r => r.apple_event_id));

        for (const event of events) {
            try {
                if (event.allDay) { results.skipped++; continue; }
                if (existingIds.has(event.id)) { results.skipped++; continue; }

                const eventStart = new Date(event.startDate);
                const eventEnd = new Date(event.endDate);
                const startTime = `${eventStart.getHours().toString().padStart(2, '0')}:${eventStart.getMinutes().toString().padStart(2, '0')}`;
                const endTime = `${eventEnd.getHours().toString().padStart(2, '0')}:${eventEnd.getMinutes().toString().padStart(2, '0')}`;
                const dateStr = eventStart.toISOString().split('T')[0];
                const id = `apple_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
                const now = Date.now();
                const calName = event.calendar?.title || '';
                const notes = [event.notes || '', calName ? `来源日历: ${calName}` : '', '从 Apple 日历导入'].filter(Boolean).join('\n');

                await db.runAsync(
                    `INSERT INTO plans (id, type, title, content, status, start_date, end_date, start_time, end_time, apple_event_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    id, 'habit', event.title || '(无标题)', notes, 'todo',
                    dateStr, dateStr, startTime, endTime, event.id, now, now,
                );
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
    if (Platform.OS !== 'ios') return { exported: 0, skipped: 0, errors: 0 };

    try {
        const calendarId = await getOrCreateAppCalendar();
        if (!calendarId) throw new Error('无法获取日历');

        const actions = await db.getAllAsync(
            `SELECT * FROM plans WHERE type = 'habit' AND status != 'farewell' AND start_time IS NOT NULL AND end_time IS NOT NULL`
        );

        const results = { exported: 0, skipped: 0, errors: 0 };

        for (const action of actions) {
            try {
                if (action.apple_event_id) { results.skipped++; continue; }

                const dateStr = action.start_date || new Date().toISOString().split('T')[0];
                const startDate = buildDate(dateStr, action.start_time);
                const endDate = buildDate(dateStr, action.end_time);
                if (!startDate || !endDate) { results.skipped++; continue; }

                const eventId = await Calendar.createEventAsync(calendarId, {
                    title: action.title, startDate, endDate,
                    notes: `由「减熵」App 导出`,
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                });

                if (eventId) {
                    await db.runAsync('UPDATE plans SET apple_event_id = ? WHERE id = ?', eventId, action.id);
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
