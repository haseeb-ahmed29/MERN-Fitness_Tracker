import { useState } from 'react';
import Modal from '../../components/Modal';
import { Button, Field, Textarea, ErrorMessage } from '../../components/UI';
import { api } from '../../lib/api';

export default function ExerciseEditor({ exercise, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const split = (text, separator) =>
      text
        .split(separator)
        .map((s) => s.trim())
        .filter(Boolean);
    setBusy(true);
    try {
      await api('/admin/training' + (exercise.id ? '/' + exercise.id : ''), {
        method: exercise.id ? 'PUT' : 'POST',
        body: {
          name: fields.name,
          group: fields.group,
          muscles: split(fields.muscles, ','),
          secondary: split(fields.secondary, ','),
          tools: split(fields.tools, ','),
          steps: split(fields.steps, '\n\n')
        }
      });
      onSaved();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={exercise.id ? 'Edit exercise' : 'Add exercise'}
      onClose={() => !busy && onClose()}
    >
      <form className="form-stack" onSubmit={submit}>
        <Field
          name="name"
          label="Exercise name"
          maxLength={160}
          required
          defaultValue={exercise.name}
        />
        <Field
          name="group"
          label="Muscle group"
          maxLength={80}
          required
          defaultValue={exercise.group}
        />
        {[
          ['muscles', 'Target muscles'],
          ['secondary', 'Secondary muscles'],
          ['tools', 'Equipment']
        ].map(([key, label]) => (
          <Field
            key={key}
            name={key}
            label={label}
            hint="Separate entries with commas"
            defaultValue={exercise[key]?.join(', ')}
          />
        ))}
        <Textarea
          name="steps"
          label="Instructions (one step per paragraph)"
          defaultValue={exercise.steps?.join('\n\n')}
        />
        <ErrorMessage message={error} />
        <div className="form-footer">
          <Button tone="quiet" type="button" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={busy}>
            Save exercise
          </Button>
        </div>
      </form>
    </Modal>
  );
}
