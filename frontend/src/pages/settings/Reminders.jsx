import { useRecordWorkspace, useRecordData } from '../../context/RecordWorkspace';
import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { APP_TIMEZONE, formatTime12Hour } from '../../lib/format';
import {
  Button,
  Field,
  Select,
  TimeField,
  Check,
  Badge,
  Actions,
  Empty,
  Loading,
  ErrorMessage
} from '../../components/UI';
import Modal, { Confirm } from '../../components/Modal';
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function ReminderForm({ item, onSaved, onClose }) {
  const { user, setUser, services, recordApi } = useRecordWorkspace(),
    toast = useToast();
  const [form, setForm] = useState(
      item || {
        title: '',
        type: 'workout',
        time: '18:00',
        days: [1, 3, 5],
        enabled: true,
        email: true
      }
    ),
    [busy, setBusy] = useState(false),
    [enablingEmail, setEnablingEmail] = useState(false),
    [error, setError] = useState('');
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  async function enableAccountEmail() {
    setEnablingEmail(true);
    try {
      const data = await recordApi('/users/me/preferences', {
        method: 'PATCH',
        body: {
          ...user.settings,
          timezone: APP_TIMEZONE,
          notifications: { ...user.settings.notifications, email: true },
          goals: user.goals
        }
      });
      setUser(data.user);
      toast('Email notifications enabled for ' + data.user.email);
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setEnablingEmail(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await recordApi('/reminders' + (item ? '/' + item._id : ''), {
        method: item ? 'PUT' : 'POST',
        body: form
      });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-stack" onSubmit={submit}>
      <Field
        label="Reminder name"
        required
        maxLength={100}
        value={form.title}
        onChange={(e) => set('title', e.target.value)}
        placeholder="Time for your workout"
      />
      <div className="form-grid">
        <Select label="Type" value={form.type} onChange={(e) => set('type', e.target.value)}>
          <option value="workout">Workout</option>
          <option value="meal">Meal</option>
          <option value="goal">Goal check-in</option>
        </Select>
        <TimeField
          label="Time"
          required
          value={form.time}
          onChange={(value) => set('time', value)}
          hint={formatTime12Hour(form.time) + ' · Asia/Karachi (PKT · UTC+5)'}
        />
      </div>
      <fieldset className="days">
        <legend>Repeat on</legend>
        {days.map((day, index) => (
          <label key={day} className={form.days.includes(index) ? 'selected' : ''}>
            <input
              type="checkbox"
              checked={form.days.includes(index)}
              onChange={(e) =>
                set(
                  'days',
                  e.target.checked ? [...form.days, index] : form.days.filter((d) => d !== index)
                )
              }
            />
            {day}
          </label>
        ))}
      </fieldset>
      <Check checked={form.enabled} onChange={(e) => set('enabled', e.target.checked)}>
        Reminder enabled
      </Check>
      <Check checked={form.email} onChange={(e) => set('email', e.target.checked)}>
        Also send email to {user.email}
      </Check>
      {form.email && user.settings?.notifications?.email === false && (
        <div className="alert">
          Global email notifications are turned off in Preferences.
          <button
            type="button"
            className="text-button"
            disabled={enablingEmail}
            onClick={enableAccountEmail}
          >
            {enablingEmail ? 'Enabling…' : 'Enable now'}
          </button>
        </div>
      )}
      {form.email && !services.email && (
        <p className="small muted">
          Note: Server SMTP email delivery is not configured in backend/.env yet; in-app
          notifications will still be delivered.
        </p>
      )}
      <ErrorMessage message={error} />
      <div className="form-footer">
        <Button type="button" tone="quiet" onClick={onClose}>
          Cancel
        </Button>
        <Button busy={busy} type="submit">
          Save reminder
        </Button>
      </div>
    </form>
  );
}
export default function Reminders() {
  const { user, recordApi } = useRecordWorkspace(),
    toast = useToast(),
    { data, loading, error, reload } = useRecordData('/reminders');
  const [editing, setEditing] = useState(null),
    [deleting, setDeleting] = useState(null),
    [busy, setBusy] = useState(false);
  async function remove() {
    setBusy(true);
    try {
      await recordApi('/reminders/' + deleting._id, { method: 'DELETE' });
      setDeleting(null);
      reload();
      toast('Reminder deleted.');
    } catch (e) {
      toast(e.message, 'danger');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>Your reminders</h2>
          <Button onClick={() => setEditing({})}>+ Add reminder</Button>
        </div>
        <p className="muted small">
          Timezone: Asia/Karachi (Pakistan Standard Time · UTC+5). All reminders are displayed in
          12-hour AM/PM format and delivered automatically according to PKT.
        </p>
        <ErrorMessage message={error} retry={reload} />
        {loading ? (
          <Loading />
        ) : data?.items.length ? (
          <div className="reminder-list">
            {data.items.map((item) => (
              <article key={item._id}>
                <div>
                  <strong>{item.title}</strong>
                  <p>
                    {formatTime12Hour(item.time)} · {item.days.map((d) => days[d]).join(', ')}
                  </p>
                  <Badge tone={item.enabled ? 'success' : 'neutral'}>
                    {item.enabled ? 'Active' : 'Paused'}
                  </Badge>
                  {item.email && <span className="small muted"> · Email to {user.email}</span>}
                  {item.lastEmailError && (
                    <p className="small danger">Last email failed: {item.lastEmailError}</p>
                  )}
                </div>
                <Actions onEdit={() => setEditing(item)} onDelete={() => setDeleting(item)} />
              </article>
            ))}
          </div>
        ) : (
          <Empty title="A gentle nudge helps">Schedule workouts, meals and goal check-ins.</Empty>
        )}
      </section>
      {editing && (
        <Modal
          title={editing._id ? 'Edit reminder' : 'Create a reminder'}
          onClose={() => setEditing(null)}
        >
          <ReminderForm
            item={editing._id ? editing : null}
            onClose={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              reload();
              toast('Reminder saved.');
            }}
          />
        </Modal>
      )}
      {deleting && (
        <Confirm
          title="Delete this reminder?"
          busy={busy}
          onConfirm={remove}
          onCancel={() => setDeleting(null)}
        >
          {deleting.title} will be removed.
        </Confirm>
      )}
    </>
  );
}
