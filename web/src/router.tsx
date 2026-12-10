import { createBrowserRouter, Link, useRouteError } from 'react-router';
import { Layout, RequireAuth } from './components/Layout';
import { CollectionPage } from './pages/CollectionPage';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { ProfilePage } from './pages/ProfilePage';
import { collectionConfigs } from './resources';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    errorElement: <CrashPage />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'profile', element: <ProfilePage /> },
          ...collectionConfigs.map((config) => ({
            path: config.route,
            // The key resets page state when switching between collections.
            element: <CollectionPage key={config.key} config={config} />,
          })),
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

function NotFoundPage() {
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <Link to="/">Back to the overview</Link>
    </div>
  );
}

function CrashPage() {
  const error = useRouteError();
  return (
    <div className="login">
      <div className="login__card">
        <h1>Something broke</h1>
        <p className="muted">{error instanceof Error ? error.message : 'Unexpected error'}</p>
        <a className="button" href="/">
          Reload
        </a>
      </div>
    </div>
  );
}
