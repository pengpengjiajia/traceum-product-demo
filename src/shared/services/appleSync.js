/**
 * appleSync.js
 *
 * Apple 日历 & 提醒事项 同步服务
 * 
 * 功能概述：
 * - 请求日历 & 提醒事项权限
 * - 创建/获取 App 专属日历（「减熵」日历）
 * - 将行动同步到 Apple 日历事件
 * - 将行动同步到 Apple 提醒事项
 * - 读取 Apple 日历中的事件（只读展示）
 */

import * as Calendar from 'expo-calendar';
import { Platform, Alert } from 'react-native';
import { db } from '@shared/database';

// App 专属日历名称
const APP_CALENDAR_NAME = '减熵 · 行动';
const APP_REMINDER_CALENDAR_NAME = '减熵 · 提醒';

// 缓存已获取的日历 ID，避免每次都查询
let _cachedCalendarId = null;
let _cachedReminderCalendarId = null;

// ==================== 权限管理 ====================

/**
 * 请求日历权限
 * @returns {boolean} 是否获得权限
 */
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

/**
 * 请求提醒事项权限（iOS 专属）
 * @returns {boolean} 是否获得权限
 */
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

/**
 * 请求所有需要的权限（日历 + 提醒事项）
 * @returns {{ calendar: boolean, reminders: boolean }}
 */
export const requestAllPermissions = async () => {
    const calendar = await requestCalendarPermission();
    const reminders = await requestRemindersPermission();
    return { calendar, reminders };
};

/**
 * 检查权限状态（不弹窗）
 */
export const checkPermissions = async () => {
    if (Platform.OS !== 'ios') return { calendar: false, reminders: false };
    try {
        const calPerm = await Calendar.getCalendarPermissionsAsync();
        const remPerm = await Calendar.getRemindersPermissionsAsync();
        return {
            calendar: calPerm.status === 'granted',
            reminders: remPerm.status === 'granted',
        };
    } catch (e) {
        return { calendar: false, reminders: false };
    }
};

// ==================== 日历管理 ====================

/**
 * 获取或创建 App 专属的日历
 * 避免污染用户的其他日历，所有行动事件都写在这个日历里
 */
export const getOrCreateAppCalendar = async () => {
    if (_cachedCalendarId) return _cachedCalendarId;

    try {
        // 查找已存在的 App 日历
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        const existing = calendars.find(c => c.title === APP_CALENDAR_NAME);
        if (existing) {
            _cachedCalendarId = existing.id;
            return existing.id;
        }

        // 获取默认日历源（iCloud 或本地）
        const defaultCalendar = await Calendar.getDefaultCalendarAsync();
        const sourceId = defaultCalendar?.source?.id;

        if (!sourceId) {
            console.warn('无法获取日历源');
            return null;
        }

        // 创建新日历
        const newCalendarId = await Calendar.createCalendarAsync({
            title: APP_CALENDAR_NAME,
            color: '#FF6B35',  // App 主题色（橙色）
            entityType: Calendar.EntityTypes.EVENT,
            sourceId,
            name: APP_CALENDAR_NAME,
            accessLevel: Calendar.CalendarAccessLevel.OWNER,
            ownerAccount: 'local',
        });

        _cachedCalendarId = newCalendarId;
        return newCalendarId;
    } catch (e) {
        console.warn('创建/获取 App 日历失败:', e);
        return null;
    }
};

/**
 * 获取或创建 App 专属的提醒事项日历
 */
export const getOrCreateReminderCalendar = async () => {
    if (_cachedReminderCalendarId) return _cachedReminderCalendarId;

    try {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.REMINDER);
        const existing = calendars.find(c => c.title === APP_REMINDER_CALENDAR_NAME);
        if (existing) {
            _cachedReminderCalendarId = existing.id;
            return existing.id;
        }

        // 获取提醒事项的源
        const sources = await Calendar.getSourcesAsync();
        // 优先用 iCloud 源，其次本地源
        const iCloudSource = sources.find(s =>
            s.type === Calendar.SourceType.CALDAV || s.name === 'iCloud'
        );
        const localSource = sources.find(s => s.type === Calendar.SourceType.LOCAL);
        const source = iCloudSource || localSource;

        if (!source) {
            console.warn('无法获取提醒事项源');
            return null;
        }

        const newId = await Calendar.createCalendarAsync({
            title: APP_REMINDER_CALENDAR_NAME,
            color: '#FF6B35',
            entityType: Calendar.EntityTypes.REMINDER,
            sourceId: source.id,
            name: APP_REMINDER_CALENDAR_NAME,
            accessLevel: Calendar.CalendarAccessLevel.OWNER,
            ownerAccount: 'local',
        });

        _cachedReminderCalendarId = newId;
        return newId;
    } catch (e) {
        console.warn('创建/获取提醒事项日历失败:', e);
        return null;
    }
};

// ==================== 同步行动 → Apple 日历 ====================

/**
 * 将行动与日期组合成 Date 对象
 * @param {string} date - 格式 'YYYY-MM-DD'
 * @param {string} time - 格式 'HH:mm'
 */
const buildDate = (date, time) => {
    if (!date || !time) return null;
    const [h, m] = time.split(':').map(Number);
    const d = new Date(date);
    d.setHours(h, m, 0, 0);
    return d;
};

/**
 * 将一个行动同步到 Apple 日历
 * 
 * @param {Object} action - 行动对象 { id, title, start_time, end_time, _contextText, ... }
 * @param {string} dateStr - 日期字符串 'YYYY-MM-DD'
 * @returns {string|null} Apple 日历事件 ID
 */
export const syncActionToCalendar = async (action, dateStr) => {
    if (Platform.OS !== 'ios') return null;
    if (!action.start_time || !action.end_time || !dateStr) return null;

    try {
        const calendarId = await getOrCreateAppCalendar();
        if (!calendarId) return null;

        const startDate = buildDate(dateStr, action.start_time);
        const endDate = buildDate(dateStr, action.end_time);
        if (!startDate || !endDate) return null;

        // 备注里放上下文信息
        const notes = [
            action._contextText ? `来源: ${action._contextText}` : '',
            `由「减熵」App 同步`,
        ].filter(Boolean).join('\n');

        // 如果已有关联的事件 ID → 更新
        if (action.apple_event_id) {
            try {
                await Calendar.updateEventAsync(action.apple_event_id, {
                    title: action.title,
                    startDate,
                    endDate,
                    notes,
                });
                return action.apple_event_id;
            } catch (updateErr) {
                // 事件可能被用户删除了，重新创建
                console.warn('更新日历事件失败，将重新创建:', updateErr);
            }
        }

        // 创建新事件
        const eventId = await Calendar.createEventAsync(calendarId, {
            title: action.title,
            startDate,
            endDate,
            notes,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });

        // 把 Apple 事件 ID 回写到数据库
        if (eventId) {
            try {
                await db.runAsync(
                    'UPDATE plans SET apple_event_id = ? WHERE id = ?',
                    eventId, action.id
                );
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

/**
 * 从 Apple 日历删除事件
 */
export const removeCalendarEvent = async (eventId) => {
    if (!eventId) return;
    try {
        await Calendar.deleteEventAsync(eventId);
    } catch (e) {
        console.warn('删除日历事件失败:', e);
    }
};

// ==================== 同步行动 → Apple 提醒事项 ====================

/**
 * 将一个行动同步到 Apple 提醒事项
 * 
 * @param {Object} action - 行动对象
 * @param {string} dateStr - 日期字符串 'YYYY-MM-DD'
 * @returns {string|null} Apple 提醒事项 ID
 */
export const syncActionToReminder = async (action, dateStr) => {
    if (Platform.OS !== 'ios') return null;
    if (!dateStr) return null;

    try {
        const calendarId = await getOrCreateReminderCalendar();
        if (!calendarId) return null;

        // 设定 dueDate（如果有 start_time，用它；否则用当天 09:00）
        const dueTime = action.start_time || '09:00';
        const dueDate = buildDate(dateStr, dueTime);
        if (!dueDate) return null;

        const notes = [
            action._contextText ? `来源: ${action._contextText}` : '',
            `由「减熵」App 同步`,
        ].filter(Boolean).join('\n');

        // 如果已有关联的提醒 ID → 更新
        if (action.apple_reminder_id) {
            try {
                await Calendar.updateReminderAsync(action.apple_reminder_id, {
                    title: action.title,
                    dueDate,
                    notes,
                });
                return action.apple_reminder_id;
            } catch (updateErr) {
                console.warn('更新提醒事项失败，将重新创建:', updateErr);
            }
        }

        // 创建新提醒
        const reminderId = await Calendar.createReminderAsync(calendarId, {
            title: action.title,
            dueDate,
            notes,
            startDate: dueDate,
        });

        // 回写到数据库
        if (reminderId) {
            try {
                await db.runAsync(
                    'UPDATE plans SET apple_reminder_id = ? WHERE id = ?',
                    reminderId, action.id
                );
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

/**
 * 从 Apple 提醒事项中删除
 */
export const removeReminder = async (reminderId) => {
    if (!reminderId) return;
    try {
        await Calendar.deleteReminderAsync(reminderId);
    } catch (e) {
        console.warn('删除提醒事项失败:', e);
    }
};

// ==================== 读取 Apple 日历事件（只读展示） ====================

/**
 * 读取指定日期的所有 Apple 日历事件（排除 App 自身的日历）
 * 用于在日历视图中叠加展示用户已有的日程
 * 
 * @param {string} dateStr - 日期字符串 'YYYY-MM-DD'
 * @returns {Array} Apple 日历事件列表
 */
export const fetchAppleCalendarEvents = async (dateStr) => {
    if (Platform.OS !== 'ios') return [];
    if (!dateStr) return [];

    try {
        // 获取所有事件类型的日历
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);

        // 排除 App 自身的日历，只读用户原生日历
        const externalCalendarIds = calendars
            .filter(c => c.title !== APP_CALENDAR_NAME)
            .map(c => c.id);

        if (externalCalendarIds.length === 0) return [];

        // 取当天 00:00 ~ 23:59
        const startDate = new Date(dateStr);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(dateStr);
        endDate.setHours(23, 59, 59, 999);

        const events = await Calendar.getEventsAsync(
            externalCalendarIds,
            startDate,
            endDate
        );

        // 转换为统一格式
        return events.map(event => ({
            id: `apple_${event.id}`,
            title: event.title || '(无标题)',
            start_time: formatTime(event.startDate),
            end_time: formatTime(event.endDate),
            isAllDay: event.allDay,
            calendarName: event.calendar?.title || '',
            calendarColor: event.calendar?.color || '#8E8E93',
            isAppleEvent: true, // 标记来源
        }));
    } catch (e) {
        console.warn('读取 Apple 日历事件失败:', e);
        return [];
    }
};

/**
 * 将 Date 对象格式化为 HH:mm
 */
const formatTime = (dateStr) => {
    if (!dateStr) return '00:00';
    const d = new Date(dateStr);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

// ==================== 批量同步 ====================

/**
 * 批量同步一组行动到 Apple 系统
 * 适合在 ScheduleView 加载时调用
 * 
 * @param {Array} actions - 行动列表
 * @param {string} dateStr - 日期字符串
 * @param {Object} options - { syncCalendar: true, syncReminders: true }
 */
export const batchSyncActions = async (actions, dateStr, options = {}) => {
    const { syncCalendar = true, syncReminders = true } = options;

    // 先检查权限
    const perms = await checkPermissions();

    const results = { synced: 0, errors: 0 };

    for (const action of actions) {
        try {
            // 有排时间的行动 → 同步到日历
            if (syncCalendar && perms.calendar && action.start_time && action.end_time) {
                await syncActionToCalendar(action, dateStr);
            }

            // 所有行动 → 同步到提醒事项（作为待办）
            if (syncReminders && perms.reminders) {
                await syncActionToReminder(action, dateStr);
            }

            results.synced++;
        } catch (e) {
            results.errors++;
            console.warn(`同步行动 "${action.title}" 失败:`, e);
        }
    }

    return results;
};

// ==================== 批量导入 Apple 日历 → App ====================

/**
 * 一次性导入 Apple 日历中的所有事件到 App
 * 读取过去 30 天 + 未来 60 天的事件，创建为行动
 * 
 * @returns {{ imported: number, skipped: number, errors: number }}
 */
export const importAllAppleEvents = async () => {
    if (Platform.OS !== 'ios') return { imported: 0, skipped: 0, errors: 0 };

    try {
        const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
        // 排除 App 自身的日历
        const externalCalendarIds = calendars
            .filter(c => c.title !== APP_CALENDAR_NAME)
            .map(c => c.id);

        if (externalCalendarIds.length === 0) return { imported: 0, skipped: 0, errors: 0 };

        // 读取过去 30 天 + 未来 60 天
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 30);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + 60);
        endDate.setHours(23, 59, 59, 999);

        const events = await Calendar.getEventsAsync(externalCalendarIds, startDate, endDate);

        const results = { imported: 0, skipped: 0, errors: 0 };

        // 获取已有的 apple_event_id 避免重复导入
        const existing = await db.getAllAsync(
            'SELECT apple_event_id FROM plans WHERE apple_event_id IS NOT NULL'
        );
        const existingIds = new Set(existing.map(r => r.apple_event_id));

        for (const event of events) {
            try {
                // 跳过全天事件和已导入的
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
                const notes = [
                    event.notes || '',
                    calName ? `来源日历: ${calName}` : '',
                    '从 Apple 日历导入',
                ].filter(Boolean).join('\n');

                await db.runAsync(
                    `INSERT INTO plans (id, type, title, content, status, start_date, end_date, start_time, end_time, apple_event_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    id, 'habit', event.title || '(无标题)', notes, 'todo',
                    dateStr, dateStr, startTime, endTime,
                    event.id, now, now,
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

/**
 * 一次性将 App 中所有行动导出到 Apple 日历
 * 只导出有时间设置的行动
 * 
 * @returns {{ exported: number, skipped: number, errors: number }}
 */
export const exportAllActionsToCalendar = async () => {
    if (Platform.OS !== 'ios') return { exported: 0, skipped: 0, errors: 0 };

    try {
        const calendarId = await getOrCreateAppCalendar();
        if (!calendarId) throw new Error('无法获取日历');

        // 获取所有 habit 类型且有时间的行动
        const actions = await db.getAllAsync(
            `SELECT * FROM plans WHERE type = 'habit' AND status != 'farewell' AND start_time IS NOT NULL AND end_time IS NOT NULL`
        );

        const results = { exported: 0, skipped: 0, errors: 0 };

        for (const action of actions) {
            try {
                // 已有 event_id → 跳过（避免重复）
                if (action.apple_event_id) {
                    results.skipped++;
                    continue;
                }

                const dateStr = action.start_date || new Date().toISOString().split('T')[0];
                const startDate = buildDate(dateStr, action.start_time);
                const endDate = buildDate(dateStr, action.end_time);
                if (!startDate || !endDate) { results.skipped++; continue; }

                const notes = `由「减熵」App 导出`;

                const eventId = await Calendar.createEventAsync(calendarId, {
                    title: action.title,
                    startDate,
                    endDate,
                    notes,
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                });

                // 回写 event_id
                if (eventId) {
                    await db.runAsync(
                        'UPDATE plans SET apple_event_id = ? WHERE id = ?',
                        eventId, action.id
                    );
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
