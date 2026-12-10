import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { useLogout, useSession } from '../api/queries';
import { collectionConfigs } from '../resources';
import { icons } from './icons';
import { Loading } from './PageHeader';

/** Gate for every dashboard page: sends visitors without a session to /login. */
export function RequireAuth() {
  const session = useSession();
  const location = useLocation();

  if (session.isPending) return <Loading label="Checking your session…" />;
  if (!session.data?.authenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

export function Layout() {
  const logout = useLogout();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            P
          </span>
          <span>
            Portfolio
            <small>Admin</small>
          </span>
        </div>

        <nav className="nav" aria-label="Sections">
          <NavLink to="/" end className="nav__link">
            {icons.overview}
            Overview
          </NavLink>
          <NavLink to="/profile" className="nav__link">
            {icons.profile}
            Profile
          </NavLink>
          {collectionConfigs.map((config) => (
            <NavLink key={config.key} to={`/${config.route}`} className="nav__link">
              {icons[config.key]}
              {config.title}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar__footer">
          <a className="nav__link" href="/api/portfolio" target="_blank" rel="noreferrer">
            {icons.external}
            View API
          </a>
          <button
            type="button"
            className="nav__link"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
          >
            {icons.logout}
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
