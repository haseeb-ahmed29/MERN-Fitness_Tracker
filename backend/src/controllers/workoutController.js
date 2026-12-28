import Workout from '../models/Workout.js';
import { dateFilter, literalRegex, pagination } from '../utils/dates.js';
import { requireResult } from '../utils/errors.js';
import { workoutNotifications } from '../services/notifications.js';
import { processWorkoutReminder } from '../services/reminders.js';
import { resolveEmailAppUrl } from '../config/env.js';

export async function listWorkouts(req, res) {
  const query = req.filters;
  const filter = { userId: req.user._id, ...dateFilter(query) };
  for (const key of ['kind', 'category', 'status']) if (query[key]) filter[key] = query[key];
  if (query.q)
    filter.$or = ['title', 'tags', 'exercises.name'].map((key) => ({
      [key]: { $regex: literalRegex(query.q), $options: 'i' }
    }));
  const { page, limit, skip } = pagination(query);
  const [items, total] = await Promise.all([
    Workout.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    Workout.countDocuments(filter)
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}
export function workoutHandlers(deps = {}) {
  async function triggerIfDue(workout) {
    if (!deps.email || !workout.reminderEnabled || workout.kind !== 'session') return;
    try {
      await processWorkoutReminder(
        workout,
        deps.email,
        new Date(),
        resolveEmailAppUrl(deps.config?.clientUrl)
      );
    } catch (error) {
      console.error('Immediate workout reminder check failed:', error?.message || error);
    }
  }
  return {
    listWorkouts,
    createWorkout: async (req, res) => {
      const workout = await Workout.create({ ...req.body, userId: req.user._id });
      await workoutNotifications(req.user, workout, false);
      await triggerIfDue(workout);
      const latest = (await Workout.findById(workout._id)) || workout;
      res.status(201).json({ item: latest, message: 'Workout saved.' });
    },
    updateWorkout: async (req, res) => {
      const existing = requireResult(
        await Workout.findOne({ _id: req.params.id, userId: req.user._id })
      );
      const scheduleChanged =
        existing.date !== req.body.date ||
        (existing.scheduledTime || '') !== (req.body.scheduledTime || '') ||
        Boolean(existing.reminderEnabled) !== Boolean(req.body.reminderEnabled) ||
        (existing.reminderEmail === false && req.body.reminderEmail !== false) ||
        existing.kind !== req.body.kind;
      const update = {
        ...req.body,
        ...(scheduleChanged
          ? { reminderSentAt: null, reminderEmailError: '', emailRetryAt: null, emailAttempts: 0 }
          : {})
      };
      const item = requireResult(
        await Workout.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, update, {
          new: true
        })
      );
      await workoutNotifications(
        req.user,
        item,
        existing.kind === 'session' && existing.status === 'completed'
      );
      await triggerIfDue(item);
      const latest = (await Workout.findById(item._id)) || item;
      res.json({ item: latest, message: 'Workout updated.' });
    },
    deleteWorkout
  };
}
export async function createWorkout(req, res) {
  return workoutHandlers().createWorkout(req, res);
}
export async function updateWorkout(req, res) {
  return workoutHandlers().updateWorkout(req, res);
}
export async function deleteWorkout(req, res) {
  requireResult(await Workout.findOneAndDelete({ _id: req.params.id, userId: req.user._id }));
  res.json({ message: 'Workout deleted.' });
}
