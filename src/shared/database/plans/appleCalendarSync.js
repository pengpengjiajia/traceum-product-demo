import { db } from "../core";

export const linkAppleEventToPlan = async (planId, appleEventId) => {
  try {
    await db.runAsync(
      "UPDATE plans SET apple_event_id = ? WHERE id = ?",
      appleEventId,
      planId,
    );
    return true;
  } catch (e) {
    console.error("linkAppleEventToPlan failed:", e);
    return false;
  }
};

export const linkAppleReminderToPlan = async (planId, appleReminderId) => {
  try {
    await db.runAsync(
      "UPDATE plans SET apple_reminder_id = ? WHERE id = ?",
      appleReminderId,
      planId,
    );
    return true;
  } catch (e) {
    console.error("linkAppleReminderToPlan failed:", e);
    return false;
  }
};

export const getExistingAppleEventIds = async () => {
  try {
    const rows = await db.getAllAsync(
      "SELECT apple_event_id FROM plans WHERE apple_event_id IS NOT NULL",
    );
    return rows.map((row) => row.apple_event_id).filter(Boolean);
  } catch (e) {
    console.error("getExistingAppleEventIds failed:", e);
    return [];
  }
};

export const insertImportedAppleCalendarAction = async ({
  id,
  title,
  content,
  status = "todo",
  startDate,
  endDate,
  startTime,
  endTime,
  appleEventId,
  createdAt,
  updatedAt,
}) => {
  try {
    await db.runAsync(
      `INSERT INTO plans (
         id, type, title, content, status, start_date, end_date,
         start_time, end_time, apple_event_id, created_at, updated_at
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      "habit",
      title,
      content,
      status,
      startDate,
      endDate,
      startTime,
      endTime,
      appleEventId,
      createdAt,
      updatedAt,
    );
    return true;
  } catch (e) {
    console.error("insertImportedAppleCalendarAction failed:", e);
    return false;
  }
};

export const getExportableAppleCalendarActions = async () => {
  try {
    return await db.getAllAsync(
      `SELECT *
       FROM plans
       WHERE type = 'habit'
         AND status != 'farewell'
         AND start_time IS NOT NULL
         AND end_time IS NOT NULL`,
    );
  } catch (e) {
    console.error("getExportableAppleCalendarActions failed:", e);
    return [];
  }
};
