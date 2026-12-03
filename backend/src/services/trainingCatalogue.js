import mongoose from 'mongoose';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { requireResult } from '../utils/errors.js';

const originals = JSON.parse(
  readFileSync(new URL('../../data/training.json', import.meta.url), 'utf8')
);
const builtin = new Map(originals.map((exercise) => [String(exercise.id), exercise]));
const ExerciseChange = mongoose.model(
  'ExerciseChange',
  new mongoose.Schema(
    {
      key: { type: String, required: true, unique: true },
      removed: { type: Boolean, default: false },
      details: {
        name: String,
        group: String,
        muscles: [String],
        secondary: [String],
        tools: [String],
        steps: [String]
      }
    },
    { timestamps: true }
  )
);

export function mergeTrainingChanges(edits) {
  if (!edits.length) return originals;
  const rows = new Map(builtin);
  for (const edit of edits) {
    if (edit.removed) rows.delete(edit.key);
    else
      rows.set(edit.key, {
        ...(builtin.get(edit.key) || { id: edit.key, videos: [], custom: true }),
        ...edit.details
      });
  }
  return [...rows.values()];
}
export async function trainingCatalogue() {
  const changes = await ExerciseChange.find({}).select('key removed details').lean();
  return mergeTrainingChanges(changes);
}

export async function addExercise(req, res) {
  const key = randomUUID();
  await ExerciseChange.create({ key, details: req.body });
  res.status(201).json({ id: key, message: 'Exercise added.' });
}
export async function editExercise(req, res) {
  const key = req.params.key;
  requireResult(
    await ExerciseChange.findOneAndUpdate(
      { key, removed: { $ne: true } },
      { $set: { details: req.body, removed: false } },
      { upsert: builtin.has(key), new: true }
    ),
    'Exercise not found.'
  );
  res.json({ message: 'Exercise updated.' });
}
export async function removeExercise(req, res) {
  const key = req.params.key;
  if (builtin.has(key)) {
    await ExerciseChange.updateOne({ key }, { $set: { removed: true } }, { upsert: true });
  } else requireResult(await ExerciseChange.findOneAndDelete({ key }), 'Exercise not found.');
  res.json({ message: 'Exercise removed from training.' });
}
