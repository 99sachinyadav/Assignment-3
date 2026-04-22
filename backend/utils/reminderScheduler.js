import Task from '../models/Task.js';
import { formatDateTime } from './dateTime.js';
import { sendReminderWebhook } from './webhookService.js';

const REMINDER_OFFSET_MS = 60 * 60 * 1000;
const MAX_TIMEOUT_MS = 2_147_483_647;
const reminderQueue = new Map();

const clearScheduledReminder = (taskId) => {
  const existingTimeout = reminderQueue.get(String(taskId));
  if (existingTimeout) {
    clearTimeout(existingTimeout);
    reminderQueue.delete(String(taskId));
  }
};

const getReminderTimestamp = (dueDate) => {
  const dueDateMs = new Date(dueDate).getTime();
  return dueDateMs - REMINDER_OFFSET_MS;
};

const triggerReminder = async (taskId, scheduledDueDateMs) => {
  reminderQueue.delete(String(taskId));

  try {
    const task = await Task.findById(taskId);

    if (!task) {
      console.log(`[REMINDER] Task ${taskId} no longer exists. Skipping notification.`);
      return;
    }

    if (task.status === 'completed') {
      console.log(`[REMINDER] Task "${task.title}" is already completed. Reminder skipped.`);
      return;
    }

    if (task.reminderSent) {
      console.log(`[REMINDER] Task "${task.title}" already received a reminder. Skipping duplicate.`);
      return;
    }

    if (task.dueDate.getTime() !== scheduledDueDateMs) {
      console.log(`[REMINDER] Task "${task.title}" due date changed before dispatch. Skipping stale reminder.`);
      return;
    }

    const payload = {
      event: 'task.reminder',
      taskId: task._id,
      userId: task.userId,
      title: task.title,
      dueDate: task.dueDate,
      reminderTime: new Date(),
      message: `Reminder: Task "${task.title}" is due at ${formatDateTime(task.dueDate)}.`,
      logMessage: `[WEBHOOK] Dispatched task.reminder for task "${task.title}"`,
    };

    console.log(`[NOTIFICATION] ${payload.message}`);
    await sendReminderWebhook(payload);

    task.reminderSent = true;
    await task.save();
  } catch (error) {
    console.error(`[REMINDER] Failed to process reminder for task ${taskId}:`, error.message);
  }
};

const scheduleReminderTimeout = (taskId, dueDate) => {
  const taskIdString = String(taskId);
  const dueDateMs = new Date(dueDate).getTime();
  const reminderAtMs = getReminderTimestamp(dueDateMs);
  const now = Date.now();

  if (Number.isNaN(dueDateMs)) {
    console.warn(`[REMINDER] Task ${taskIdString} has an invalid due date. Reminder not scheduled.`);
    return;
  }

  if (dueDateMs <= now) {
    console.log(`[REMINDER] Task ${taskIdString} is already past due. No reminder needed.`);
    return;
  }

  const delayMs = Math.max(reminderAtMs - now, 0);

  if (delayMs > MAX_TIMEOUT_MS) {
    console.warn(
      `[REMINDER] Task ${taskIdString} is due too far in the future to set a reminder now. It will be handled on the next restart or reschedule.`
    );
    return;
  }

  const timeoutId = setTimeout(() => {
    triggerReminder(taskIdString, dueDateMs);
  }, delayMs);

  reminderQueue.set(taskIdString, timeoutId);
  console.log(
    `[REMINDER] Scheduled task ${taskIdString} for ${formatDateTime(Math.max(reminderAtMs, now))} (due ${formatDateTime(
      dueDateMs
    )}).`
  );
};

export const scheduleTaskReminder = (task) => {
  const taskId = String(task._id);
  clearScheduledReminder(taskId);

  if (!task?.dueDate) {
    console.log(`[REMINDER] Task ${taskId} has no due date. Reminder not scheduled.`);
    return;
  }

  if (task.status === 'completed') {
    console.log(`REMINDER Task "${task.title}" is completed. Reminder not scheduled.`);
    return;
  }

  if (task.reminderSent) {
    console.log(`REMINDER Task "${task.title}" already has a delivered reminder. Nothing to schedule.`);
    return;
  }

  scheduleReminderTimeout(taskId, task.dueDate);
};

export const cancelTaskReminder = (taskId) => {
  clearScheduledReminder(taskId);
  console.log(` REMINDER Cancelled scheduled reminder for task ${taskId}.`);
};

export const initializeReminderScheduler = async () => {
  console.log('Reminder scheduler started...');

  try {
    const tasks = await Task.find({
      status: { $ne: 'completed' },
      reminderSent: false,
      dueDate: { $gt: new Date() },
    });

    tasks.forEach((task) => scheduleTaskReminder(task));
    console.log(`[REMINDER] Bootstrapped ${tasks.length} pending task reminder(s).`);
  } catch (error) {
    console.error('[REMINDER] Failed to bootstrap scheduled reminders:', error.message);
  }
};
