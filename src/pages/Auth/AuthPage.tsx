import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff, FiFeather } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import './AuthPage.css';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (user) return <Navigate to="/" replace />;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      if (mode === 'register')
        await register(
          String(values.get('name')),
          String(values.get('email')),
          String(values.get('password')),
        );
      else await login(String(values.get('email')), String(values.get('password')));
      navigate((location.state as { from?: string } | null)?.from || '/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-page">
      <div className="auth-visual" role="img" aria-label="Purple notebook and pen" />
      <section className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-brand">
            <FiFeather />
            <strong>NoteFlow</strong>
          </div>
          <h1>{mode === 'login' ? 'Welcome back!' : 'Create your account'}</h1>
          {mode === 'register' && (
            <label>
              Name
              <input name="name" minLength={2} required placeholder="Your name" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required placeholder="you@example.com" />
          </label>
          <label>
            Password
            <span className="password-input">
              <input
                name="password"
                type={show ? 'text' : 'password'}
                minLength={8}
                required
                placeholder="At least 8 characters"
              />
              <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password">
                {show ? <FiEyeOff /> : <FiEye />}
              </button>
            </span>
          </label>
          {mode === 'login' && (
            <button
              className="forgot"
              type="button"
              disabled
              title="Password reset is not available in this version"
            >
              Forgot password?
            </button>
          )}
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button auth-submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Register'}
          </button>
          <p>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <Link to={mode === 'login' ? '/register' : '/login'}>
              {mode === 'login' ? 'Register' : 'Login'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
