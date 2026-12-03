import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button, Field, Check, ErrorMessage } from '../components/UI';

export default function FirstPassword() {
  const { user, refresh, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (values.newPassword !== values.confirm) return setError('The new passwords must match.');
    setBusy(true);
    setError('');
    try {
      await api('/users/me/password', {
        method: 'PATCH',
        body: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
          consent: values.consent === 'on'
        }
      });
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="auth-intro">
        <span className="eyebrow">ACCOUNT SETTINGS</span>
        <h1>Set your password</h1>
        <p>Welcome, {user.name}. Choose the password you will use for future sign-ins.</p>
      </div>
      <form className="form-stack" onSubmit={submit}>
        <Field
          label="One-time password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
        <Field
          label="New password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={10}
          maxLength={128}
          required
          hint="At least 10 characters"
        />
        <Field
          label="Confirm new password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
        />
        {!user.consentAt && (
          <Check name="consent" required>
            I agree to store my profile and fitness records in this workspace.
          </Check>
        )}
        <ErrorMessage message={error} />
        <Button type="submit" busy={busy}>
          Save password
        </Button>
        <button
          className="auth-inline-link"
          type="button"
          onClick={() => logout().catch((e) => setError(e.message))}
        >
          Sign out
        </button>
      </form>
    </>
  );
}
