import { useState } from 'react';
import Modal from '../../components/Modal';
import { Button, Field, Check, ErrorMessage } from '../../components/UI';
import { api } from '../../lib/api';
import { NAME_PATTERN, NAME_REGEX, NAME_TITLE, sanitizeName } from '../../lib/format';

const titles = {
  add: 'Add member',
  edit: 'Edit member',
  approve: 'Approve request',
  reject: 'Reject request',
  suspend: 'Suspend access',
  restore: 'Restore access',
  reissue: 'Issue a new password',
  delete: 'Delete member'
};
const explanations = {
  reject: 'The request will be removed. This person can submit a new request later.',
  suspend: 'This member will be signed out and access will pause. Their records will be kept.',
  restore: 'This member can sign in again. Their records and permissions will be available.',
  reissue:
    'All current sessions and the old password will expire. Give the new one-time password to this member.',
  delete:
    'This permanently deletes the member, fitness records, support tickets and community contributions.'
};

export default function MemberDialog({ action, member, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState(member?.name || '');
  const [nameError, setNameError] = useState('');
  const [issued, setIssued] = useState(null);
  const [copied, setCopied] = useState(false);
  const editing = action === 'add' || action === 'edit';
  const deleting = action === 'delete' || action === 'reject';
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const permissions = { reports: fields.reports === 'on', community: fields.community === 'on' };
    const path = '/admin/members' + (member ? '/' + member._id : '');
    setBusy(true);
    setError('');
    try {
      let result;
      if (editing) {
        const cleanedName = name.trim().replace(/\s+/g, ' ');
        if (!NAME_REGEX.test(cleanedName)) {
          setNameError(NAME_TITLE);
          setBusy(false);
          return;
        }
        result = await api(path, {
          method: member ? 'PATCH' : 'POST',
          body: {
            name: cleanedName,
            username: fields.username,
            email: fields.email,
            permissions
          }
        });
      }
      else if (action === 'reject') result = await api(path + '/reject', { method: 'POST' });
      else if (action === 'delete') result = await api(path, { method: 'DELETE' });
      else
        result = await api(path + '/access', {
          method: 'POST',
          body: {
            action,
            ...(action === 'approve' ? { permissions } : {})
          }
        });
      onSaved();
      if (result.temporaryPassword) setIssued(result);
      else onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        'Username: ' + issued.user.username + '\nOne-time password: ' + issued.temporaryPassword
      );
      setCopied(true);
    } catch {
      setError('Select the username and password below and copy them manually.');
    }
  }
  return (
    <Modal
      title={issued ? 'One-time login details' : titles[action]}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      {issued ? (
        <div className="form-stack">
          <p>
            Give these details privately to {issued.user.name}. The password works for one sign-in
            within 48 hours.
          </p>
          <Field label="Username" value={issued.user.username} readOnly />
          <Field
            label="One-time password"
            value={issued.temporaryPassword}
            readOnly
            onFocus={(e) => e.target.select()}
          />
          <ErrorMessage message={error} />
          <div className="form-footer">
            <Button tone="quiet" onClick={copy}>
              {copied ? 'Copied' : 'Copy details'}
            </Button>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="form-stack">
          {member && !editing && (
            <p>
              <strong>{member.name}</strong>
              <br />
              <span className="muted">
                {member.email} · @{member.username}
              </span>
            </p>
          )}
          {editing && (
            <>
              <Field
                label="Full name"
                name="name"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  const raw = e.target.value;
                  const cleaned = sanitizeName(raw);
                  setNameError(raw !== cleaned ? NAME_TITLE : '');
                  setName(cleaned);
                }}
                pattern={NAME_PATTERN}
                title={NAME_TITLE}
                error={nameError}
                required
              />
              <Field
                label="Username"
                name="username"
                pattern="[A-Za-z0-9_.]{3,30}"
                hint="3–30 letters, numbers, dots or underscores"
                defaultValue={member?.username}
                required
              />
              <Field
                label="Email address"
                name="email"
                type="email"
                maxLength={254}
                defaultValue={member?.email}
                required
              />
            </>
          )}
          {(editing || action === 'approve') && (
            <fieldset className="admin-permissions">
              <legend>Member access</legend>
              <p className="small muted">
                Each member can manage their own workouts, meals, progress, reminders and settings.
              </p>
              <Check name="reports" defaultChecked={member?.permissions?.reports}>
                Allow report downloads
              </Check>
              <Check name="community" defaultChecked={member?.permissions?.community}>
                Allow community access
              </Check>
            </fieldset>
          )}
          {explanations[action] && <p>{explanations[action]}</p>}
          <ErrorMessage message={error} />
          <div className="form-footer">
            <Button type="button" tone="quiet" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              tone={deleting || action === 'suspend' ? 'danger' : 'primary'}
              busy={busy}
            >
              {action === 'edit' ? 'Save changes' : titles[action]}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
