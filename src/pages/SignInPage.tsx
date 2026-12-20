import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { login, register } from '../lib/api';
import { useAuth } from '../lib/auth';

type Mode = 'login' | 'register';

/* One card, two addresses: /signin and /signup are the same form with the mode
   fixed by the route, so the shop never asks for the same thing twice. */
function AuthPage({ mode }: { mode: Mode }) {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/cart';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function validate(): boolean {
    const errors: typeof fieldErrors = {};
    if (mode === 'register' && name.trim().length < 2) errors.name = 'Enter the name you want on the account.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address.';
    if (password.length < 8) errors.password = 'The API wants at least 8 characters.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!validate()) return;
    setBusy(true);
    try {
      const response =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(name.trim(), email.trim(), password);
      signIn(response);
      navigate(next, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'That did not go through.');
    } finally {
      setBusy(false);
    }
  }

  const other = mode === 'login' ? '/signup' : '/signin';
  const nextQuery = next === '/cart' ? '' : `?next=${encodeURIComponent(next)}`;

  return (
    <section className="container auth">
      <div className="auth__card">
        <h1>{mode === 'login' ? 'Sign in' : 'Create an account'}</h1>
        <div className="tabs" aria-label="Sign in or create an account">
          <Link to={`/signin${nextQuery}`} aria-current={mode === 'login' ? 'page' : undefined}>
            Sign in
          </Link>
          <Link to={`/signup${nextQuery}`} aria-current={mode === 'register' ? 'page' : undefined}>
            Create account
          </Link>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: 16 }}>
          {mode === 'register' ? (
            <div className="field">
              <label htmlFor="name">Name</label>
              <input
                id="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={fieldErrors.name ? 'true' : undefined}
              />
              {fieldErrors.name ? <span className="field__error">{fieldErrors.name}</span> : null}
            </div>
          ) : null}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={fieldErrors.email ? 'true' : undefined}
            />
            {fieldErrors.email ? <span className="field__error">{fieldErrors.email}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={fieldErrors.password ? 'true' : undefined}
            />
            {fieldErrors.password ? <span className="field__error">{fieldErrors.password}</span> : null}
          </div>

          {error ? (
            <div className="notice notice--error" role="alert">
              {error}
            </div>
          ) : null}

          <button className="btn" style={{ width: '100%' }} type="submit" disabled={busy}>
            {busy ? 'Working' : mode === 'login' ? 'Sign in' : 'Create account and sign in'}
          </button>
        </form>

        <p className="summary__hint">
          The API returns a JWT on success. This site keeps it in this browser and sends it as a bearer
          token on every cart call. {mode === 'login' ? 'No account yet? ' : 'Already have one? '}
          <Link className="link" to={`${other}${nextQuery}`}>
            {mode === 'login' ? 'Create one' : 'Sign in'}
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

export function SignInPage() {
  return <AuthPage mode="login" />;
}

export function SignUpPage() {
  return <AuthPage mode="register" />;
}
