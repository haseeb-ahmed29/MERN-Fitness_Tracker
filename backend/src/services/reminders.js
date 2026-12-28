import Reminder from '../models/Reminder.js';
import Workout from '../models/Workout.js';
import User from '../models/User.js';
import {
  APP_TIMEZONE,
  formatTime12Hour,
  localDate,
  localTime,
  zonedDateTimeToUtc
} from '../utils/dates.js';
import { notify } from './notifications.js';
import { reminderEmail, workoutReminderEmail } from './emailTemplates.js';
import { PRODUCTION_APP_URL, resolveEmailAppUrl } from '../config/env.js';

const MAX_WORKOUT_CATCHUP_MS = 24 * 60 * 60 * 1000;

async function sendNotificationEmail({ email, user, subject, content, context }) {
  if (!email?.enabled) {
    console.warn(JSON.stringify({ level: 'warn', service: 'reminders', context, sent: false, reason: 'smtp_disabled' }));
    return { sent: false, retryable: true, error: 'SMTP is not configured.' };
  }
  if (!user.email) {
    console.warn(JSON.stringify({ level: 'warn', service: 'reminders', context, sent: false, reason: 'missing_email' }));
    return { sent: false, retryable: false, error: 'User has no email address.' };
  }
  if (user.settings?.notifications?.email === false) {
    console.warn(JSON.stringify({ level: 'warn', service: 'reminders', context, sent: false, reason: 'user_email_disabled' }));
    return { sent: false, retryable: false, error: 'User disabled email notifications.' };
  }
  try {
    await email.send(user.email, subject, content);
    console.log(
      JSON.stringify({
        level: 'info',
        service: 'reminders',
        context,
        sent: true
      })
    );
    return { sent: true, retryable: false, error: '' };
  } catch (error) {
    const message = error?.message || 'Email delivery failed';
    console.error(
      JSON.stringify({
        level: 'error',
        service: 'reminders',
        context,
        userId: user._id?.toString(),
        code: error?.code || '',
        responseCode: error?.responseCode || null,
        message
      })
    );
    return { sent: false, retryable: true, error: message };
  }
}

const isUserActive = (user) =>
  Boolean(user) && !['pending', 'suspended'].includes(user.accessStatus);

async function loadActiveUsersMap(records) {
  const ids = [...new Set(records.map((r) => r?.userId?.toString()).filter(Boolean))];
  if (!ids.length) return new Map();
  const users = await User.find({
    _id: { $in: ids },
    accessStatus: { $nin: ['pending', 'suspended'] }
  });
  return new Map(users.map((u) => [u._id.toString(), u]));
}

async function processRecurringReminders(email, now, appUrl) {
  let processed = 0;
  const reminders = await Reminder.find({ enabled: true });
  const usersById = await loadActiveUsersMap(reminders);
  const timezone = APP_TIMEZONE;
  const date = localDate(timezone, now);
  const day = new Date(date + 'T12:00:00Z').getUTCDay();
  const time = localTime(timezone, now);
  for (const reminder of reminders) {
    try {
      const user = usersById.get(reminder.userId?.toString());
      if (!user) continue;
      if (!reminder.days.includes(day) || time < reminder.time) continue;
      const claimed = await Reminder.findOneAndUpdate(
        {
          _id: reminder._id,
          enabled: true,
          lastSentDate: { $ne: date }
        },
        {
          $set: {
            lastSentDate: date,
            emailAttempts: 0,
            emailRetryAt: reminder.email ? new Date(now.getTime() + 120000) : null
          }
        }
      );
      if (!claimed) continue;
      processed++;
      const displayTime = formatTime12Hour(reminder.time);
      await notify(
        user,
        'reminder',
        reminder.title,
        'Scheduled for ' + displayTime + ' · Asia/Karachi (PKT)',
        '/settings?tab=reminders',
        'reminder:' + reminder._id + ':' + date + ':' + reminder.time
      );
      if (reminder.email) {
        const mail = reminderEmail({
          name: user.name,
          title: reminder.title,
          type: reminder.type,
          time: reminder.time,
          timezone,
          appUrl
        });
        const result = await sendNotificationEmail({
          email,
          user,
          subject: mail.subject,
          content: mail,
          context: 'recurring-reminder:' + reminder._id
        });
        if (result.sent) {
          await Reminder.updateOne(
            { _id: reminder._id },
            { $set: { emailRetryAt: null, lastEmailAt: now, lastEmailError: '' } }
          );
        } else {
          await Reminder.updateOne(
            { _id: reminder._id },
            {
              $set: {
                lastEmailError: result.error,
                ...(result.retryable ? {} : { emailRetryAt: null })
              }
            }
          );
        }
      }
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          service: 'reminders',
          context: 'recurring-reminder-loop',
          reminderId: reminder?._id?.toString(),
          message: error?.message || 'Unexpected reminder processing error'
        })
      );
    }
  }
  return processed;
}

export async function processWorkoutReminder(
  workout,
  email,
  now = new Date(),
  appUrl = PRODUCTION_APP_URL,
  preloadedUser = null
) {
  if (!workout || workout.kind !== 'session' || !workout.reminderEnabled || workout.reminderSentAt) {
    return false;
  }
  if (!workout.date || !workout.scheduledTime) return false;
  const user = preloadedUser || (await User.findById(workout.userId));
  if (!isUserActive(user)) return false;
  const timezone = APP_TIMEZONE;
  const scheduledAt = zonedDateTimeToUtc(workout.date, workout.scheduledTime, timezone);
  const elapsedMs = now.getTime() - scheduledAt.getTime();
  if (elapsedMs < 0 || elapsedMs > MAX_WORKOUT_CATCHUP_MS) return false;
  const shouldEmail = workout.reminderEmail !== false;
  const claimed = await Workout.findOneAndUpdate(
    {
      _id: workout._id,
      reminderEnabled: true,
      reminderSentAt: null
    },
    {
      $set: {
        reminderSentAt: now,
        emailAttempts: 0,
        emailRetryAt: shouldEmail ? new Date(now.getTime() + 120000) : null
      }
    }
  );
  if (!claimed) return false;
  const displayTime = formatTime12Hour(workout.scheduledTime);
  await notify(
    user,
    'reminder',
    'Scheduled workout · ' + workout.title,
    'Scheduled for ' + workout.date + ' at ' + displayTime + ' · Asia/Karachi (PKT)',
    '/workouts',
    'workout-reminder:' + workout._id + ':' + workout.date + ':' + workout.scheduledTime
  );
  if (shouldEmail) {
    const mail = workoutReminderEmail({
      name: user.name,
      title: workout.title,
      date: workout.date,
      time: workout.scheduledTime,
      timezone,
      duration: workout.duration,
      category: workout.category,
      appUrl
    });
    const result = await sendNotificationEmail({
      email,
      user,
      subject: mail.subject,
      content: mail,
      context: 'workout-reminder:' + workout._id
    });
    if (result.sent) {
      await Workout.updateOne(
        { _id: workout._id },
        { $set: { reminderEmailError: '', emailRetryAt: null } }
      );
    } else {
      await Workout.updateOne(
        { _id: workout._id },
        {
          $set: {
            reminderEmailError: result.error,
            ...(result.retryable ? {} : { emailRetryAt: null })
          }
        }
      );
    }
  }
  return true;
}

async function processScheduledWorkouts(email, now, appUrl) {
  let processed = 0;
  const workouts = await Workout.find({
    kind: 'session',
    reminderEnabled: true,
    reminderSentAt: null
  });
  const usersById = await loadActiveUsersMap(workouts);
  for (const workout of workouts) {
    try {
      const user = usersById.get(workout.userId?.toString());
      if (!user) continue;
      if (await processWorkoutReminder(workout, email, now, appUrl, user)) processed++;
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          service: 'reminders',
          context: 'scheduled-workout-loop',
          workoutId: workout?._id?.toString(),
          message: error?.message || 'Unexpected workout reminder error'
        })
      );
    }
  }
  return processed;
}

async function retryEmails(Model, email, now, appUrl) {
  const workout = Model === Workout;
  const due = {
    emailRetryAt: { $ne: null, $lte: now },
    ...(workout
      ? { reminderEnabled: true, reminderEmail: { $ne: false } }
      : { enabled: true, email: true })
  };
  const records = await Model.find(due);
  if (!records.length) return;
  const usersById = await loadActiveUsersMap(records);
  for (const record of records) {
    const lease = new Date(now.getTime() + 120000);
    const claimed = await Model.findOneAndUpdate(
      { ...due, _id: record._id, emailRetryAt: record.emailRetryAt },
      { $set: { emailRetryAt: lease } }
    );
    if (!claimed) continue;
    const user = usersById.get(record.userId?.toString());
    const filter = { _id: record._id, emailRetryAt: lease };
    const zone = APP_TIMEZONE;
    const expired = workout
      ? now - new Date(record.reminderSentAt) > MAX_WORKOUT_CATCHUP_MS
      : record.lastSentDate !== localDate(zone, now);
    if (!isUserActive(user) || expired || user.settings?.notifications?.email === false) {
      await Model.updateOne(filter, { $set: { emailRetryAt: null } });
      continue;
    }
    const fields = { name: user.name, title: record.title, timezone: zone, appUrl };
    const mail = workout
      ? workoutReminderEmail({
          ...fields,
          time: record.scheduledTime,
          date: record.date,
          duration: record.duration,
          category: record.category
        })
      : reminderEmail({ ...fields, time: record.time, type: record.type });
    const result = await sendNotificationEmail({
      email,
      user,
      subject: mail.subject,
      content: mail,
      context: 'retry:' + record._id
    });
    const attempts = (record.emailAttempts || 0) + 1;
    await Model.updateOne(filter, {
      $set: {
        emailAttempts: attempts,
        emailRetryAt:
          result.sent || !result.retryable || attempts >= 5
            ? null
            : new Date(now.getTime() + 60000 * 2 ** attempts),
        [workout ? 'reminderEmailError' : 'lastEmailError']: result.error,
        ...(!workout && result.sent ? { lastEmailAt: now } : {})
      }
    });
  }
}

export async function runReminders(email, now = new Date(), appUrl = PRODUCTION_APP_URL) {
  const safeAppUrl = resolveEmailAppUrl(appUrl);
  const [recurringProcessed, workoutsProcessed] = await Promise.all([
    processRecurringReminders(email, now, safeAppUrl),
    processScheduledWorkouts(email, now, safeAppUrl)
  ]);
  await Promise.all([
    retryEmails(Reminder, email, now, safeAppUrl),
    retryEmails(Workout, email, now, safeAppUrl)
  ]);
  const [pendingWorkouts, latestWorkout] = await Promise.all([
    Workout.countDocuments({ kind: 'session', reminderEnabled: true, reminderSentAt: null }),
    Workout.findOne({ reminderEnabled: true }).sort({ createdAt: -1 }).lean()
  ]);
  let latestWorkoutStatus = null;
  if (latestWorkout) {
    const owner = await User.findById(latestWorkout.userId).select('accessStatus settings.notifications.email').lean();
    latestWorkoutStatus = {
      date: latestWorkout.date,
      time: formatTime12Hour(latestWorkout.scheduledTime),
      sent: Boolean(latestWorkout.reminderSentAt),
      reminderEmail: latestWorkout.reminderEmail !== false,
      userEmailEnabled: owner ? owner.settings?.notifications?.email !== false : null,
      userActive: isUserActive(owner),
      accessStatus: owner ? (owner.accessStatus ?? 'missing') : 'not_found',
      status: latestWorkout.status,
      error: latestWorkout.reminderEmailError || ''
    };
  }
  return { recurringProcessed, workoutsProcessed, pendingWorkouts, latestWorkout: latestWorkoutStatus };
}

export function startReminderWorker(email, appUrl = PRODUCTION_APP_URL) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await runReminders(email, new Date(), appUrl);
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          service: 'reminders',
          context: 'worker-tick',
          message: error?.message || 'Reminder worker failed'
        })
      );
    } finally {
      running = false;
    }
  };
  const timer = setInterval(tick, 5000);
  timer.unref();
  tick();
  return () => clearInterval(timer);
}
