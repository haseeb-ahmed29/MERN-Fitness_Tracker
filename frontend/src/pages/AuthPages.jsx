import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { NAME_PATTERN, NAME_REGEX, NAME_TITLE, sanitizeName } from '../lib/format';
import { Button, Field, Check, ErrorMessage } from '../components/UI';

function Intro({ title, children }) {
  return (
    <div className="auth-intro">
      <span className="eyebrow">WELCOME TO YOUR FIT ZONE</span>
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

function BackHomeAction({ onBackHome }) {
  if (onBackHome) {
    return (
      <button type="button" className="auth-back-home" onClick={onBackHome}>
        <ArrowLeft size={15} aria-hidden="true" />
        <span>Back to Home</span>
      </button>
    );
  }
  return (
    <Link className="auth-back-home" to="/">
      <ArrowLeft size={15} aria-hidden="true" />
      <span>Back to Home</span>
    </Link>
  );
}

export function Login({ onSwitchView, onBackHome }) {
  const { authenticate, user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await authenticate('login', body);
      navigate('/');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Intro title="Good to see you.">Sign in and pick up where you left off.</Intro>
      <form onSubmit={submit} className="form-stack">
        <Field
          label="Email or username"
          name="identifier"
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Enter your email or username"
          required
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          maxLength={128}
        />
        {onSwitchView ? (
          <button
            type="button"
            className="forgot-link auth-inline-btn"
            onClick={() => onSwitchView('forgot')}
          >
            Forgot your password?
          </button>
        ) : (
          <Link className="forgot-link" to="/forgot-password">
            Forgot your password?
          </Link>
        )}
        <ErrorMessage message={error} />
        <Button type="submit" busy={busy} className="full auth-submit-btn">
          LOGIN
        </Button>
      </form>
      <p className="auth-switch">
        Don&apos;t have an account?{' '}
        {onSwitchView ? (
          <button
            type="button"
            className="auth-inline-link"
            onClick={() => onSwitchView('register')}
          >
            Request access
          </button>
        ) : (
          <Link to="/register">Request access</Link>
        )}
      </p>
      <div className="auth-back-row">
        <BackHomeAction onBackHome={onBackHome} />
      </div>
    </>
  );
}

export function Register({ onSwitchView, onBackHome }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [registered, setRegistered] = useState(null);
  if (user) return <Navigate to="/" replace />;
  function handleNameChange(event) {
    const raw = event.target.value;
    const cleaned = sanitizeName(raw);
    if (raw !== cleaned) setNameError('Only letters and spaces are allowed (no numbers).');
    else setNameError('');
    setName(cleaned);
  }
  async function submit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData);
    const cleanedName = name.trim().replace(/\s+/g, ' ');
    if (!NAME_REGEX.test(cleanedName)) {
      setNameError(NAME_TITLE);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: { ...body, name: cleanedName, consent: body.consent === 'on' }
      });
      setRegistered({ email: data.email || body.email, message: data.message, detail: data.detail });
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return (
    <>
      <Intro title={registered ? 'Registration successful' : 'Create your account'}>
        {registered
          ? 'Check your email to activate your login access.'
          : 'Enter your details and we will email your login access link.'}
      </Intro>
      {registered ? (
        <div className="alert success auth-success-box" role="status">
          <strong>Registration successful</strong>
          <p className="auth-success-sub">
            Check your email ({registered.email}). Click the link we sent to set your password and sign in.
          </p>
        </div>
      ) : <form onSubmit={submit} className="form-stack">
        <div className="form-grid">
          <Field
            label="Full name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={handleNameChange}
            pattern={NAME_PATTERN}
            title={NAME_TITLE}
            error={nameError}
            required
            maxLength={80}
          />
          <Field
            label="Username"
            name="username"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            pattern="[a-zA-Z0-9_.]{3,30}"
            title="3–30 letters, numbers, dots or underscores"
          />
        </div>
        <Field
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <Check name="consent" required>
          I agree to store my profile and fitness entries in this workspace. Its administrator can manage these records.
        </Check>
        <ErrorMessage message={error} />
        <Button type="submit" busy={busy} className="full auth-submit-btn">
          Register
        </Button>
      </form>}
      <p className="auth-switch">
        Already have an account?{' '}
        {onSwitchView ? (
          <button
            type="button"
            className="auth-inline-link"
            onClick={() => onSwitchView('login')}
          >
            Sign in
          </button>
        ) : (
          <Link to="/login">Sign in</Link>
        )}
      </p>
      <div className="auth-back-row">
        <BackHomeAction onBackHome={onBackHome} />
      </div>
    </>
  );
}

export function ForgotPassword({ onSwitchView, onBackHome }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/forgot-password', {
        method: 'POST',
        body: Object.fromEntries(new FormData(e.currentTarget))
      });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Intro title="A fresh start.">We will email you a link to reset your password.</Intro>
      {message ? (
        <div className="alert success" role="status">
          {message}
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <Field
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
          <ErrorMessage message={error} />
          <Button busy={busy} type="submit" className="full auth-submit-btn">
            Send reset link
          </Button>
        </form>
      )}
      <p className="auth-switch">
        {onSwitchView ? (
          <button
            type="button"
            className="auth-inline-link"
            onClick={() => onSwitchView('login')}
          >
            Back to sign in
          </button>
        ) : (
          <Link to="/login">Back to sign in</Link>
        )}
      </p>
      <div className="auth-back-row">
        <BackHomeAction onBackHome={onBackHome} />
      </div>
    </>
  );
}

export function ResetPassword({ onBackHome }) {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (values.password !== values.confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    try {
      const data = await api('/auth/reset-password', {
        method: 'POST',
        body: { password: values.password, token }
      });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Intro title="Choose a new password.">Make it memorable to you and hard to guess.</Intro>
      {!token ? (
        <div className="alert danger" role="alert">
          This password reset link is incomplete or invalid.{' '}
          <Link to="/forgot-password">Request a new reset link</Link>.
        </div>
      ) : message ? (
        <div className="alert success" role="status">
          {message}
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <Field
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
          <Field
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
          <ErrorMessage message={error} />
          <Button busy={busy} type="submit" className="full auth-submit-btn">
            Update password
          </Button>
        </form>
      )}
      <p className="auth-switch">
        <Link to="/login">Back to sign in</Link>
      </p>
      <div className="auth-back-row">
        <BackHomeAction onBackHome={onBackHome} />
      </div>
    </>
  );
}

export function SetPassword({ onBackHome }) {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(Boolean(token));
  const [account, setAccount] = useState(null);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let active = true;
    setChecking(true);
    setError('');
    api('/auth/setup-account?token=' + encodeURIComponent(token))
      .then((data) => {
        if (!active) return;
        setAccount(data);
        setUsername(data.username || '');
        setEmail(data.email || '');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (values.password !== values.confirmPassword) return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    try {
      const payload = { token, password: values.password };
      const trimmedUsername = username.trim().toLowerCase();
      const trimmedEmail = email.trim().toLowerCase();
      if (trimmedUsername) payload.username = trimmedUsername;
      if (trimmedEmail) payload.email = trimmedEmail;
      const data = await api('/auth/setup-account', {
        method: 'POST',
        body: payload
      });
      setUser(data.user);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Intro title="Set your password">
        {account
          ? 'Welcome, ' + account.name + '. Set your password to access your workspace.'
          : 'Complete your account setup to sign in.'}
      </Intro>
      {!token ? (
        <div className="alert danger" role="alert">
          This account setup link is incomplete or invalid.{' '}
          <Link to="/register">Register again</Link>.
        </div>
      ) : checking ? (
        <p className="muted" role="status">Verifying your link…</p>
      ) : !account ? (
        <div className="alert danger" role="alert">
          {error || 'This setup link is invalid or expired.'}{' '}
          <Link to="/login">Go to sign in</Link>.
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <Field
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            hint="At least 10 characters"
            required
          />
          <Field
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
          <Field
            label="Username (optional)"
            name="username"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            pattern="[a-zA-Z0-9_.]{3,30}"
            title="3–30 letters, numbers, dots or underscores"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Field
            label="Email address (optional)"
            type="email"
            name="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <ErrorMessage message={error} />
          <Button busy={busy} type="submit" className="full auth-submit-btn">
            Save password &amp; sign in
          </Button>
        </form>
      )}
      <p className="auth-switch">
        <Link to="/login">Back to sign in</Link>
      </p>
      <div className="auth-back-row">
        <BackHomeAction onBackHome={onBackHome} />
      </div>
    </>
  );
}
