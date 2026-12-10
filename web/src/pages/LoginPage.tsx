import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useLogin, useSession } from '../api/queries';
import { Loading } from '../components/PageHeader';

export function LoginPage() {
  const session = useSession();
  const login = useLogin();
  const navigate = useNavigate();
  const location = useLocation();
  const [password, setPassword] = useState('');

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (session.isPending) return <Loading />;
  if (session.data?.authenticated) return <Navigate to={from} replace />;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    login.mutate(password, { onSuccess: () => navigate(from, { replace: true }) });
  };

  return (
    <div className="login">
      <form className="login__card" onSubmit={handleSubmit}>
        <div className="brand brand--center">
          <span className="brand__mark" aria-hidden="true">
            P
          </span>
        </div>
        <h1>Portfolio admin</h1>
        <p className="muted">Sign in to edit what your portfolio shows.</p>

        <div className="field">
          <label className="field__label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            autoFocus
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={login.isError || undefined}
            aria-describedby={login.isError ? 'login-error' : undefined}
          />
          {login.isError && (
            <p className="field__error" id="login-error" role="alert">
              {login.error.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="button button--primary button--block"
          disabled={login.isPending || password.length === 0}
        >
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
