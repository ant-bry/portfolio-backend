import type { PortfolioContent } from '@portfolio/shared';
import { Link } from 'react-router';
import { usePortfolio } from '../api/queries';
import { icons } from '../components/icons';
import { Loading, Notice, PageHeader } from '../components/PageHeader';
import { collectionConfigs } from '../resources';

const countKey = {
  socials: 'socials',
  stats: 'stats',
  skillGroups: 'skillGroups',
  projects: 'projects',
  experience: 'experience',
} as const satisfies Record<string, keyof PortfolioContent>;

const endpoints = [
  ['GET', '/api/portfolio', 'Everything, in one response'],
  ['GET', '/api/profile', 'The profile'],
  ['GET', '/api/{collection}', 'socials, stats, skill-groups, projects, experience'],
  ['GET', '/api/{collection}/:id', 'One item'],
  ['POST', '/api/{collection}', 'Create (admin)'],
  ['PUT', '/api/{collection}/:id', 'Replace (admin)'],
  ['DELETE', '/api/{collection}/:id', 'Delete (admin)'],
  ['PUT', '/api/{collection}/order', 'Reorder (admin)'],
] as const;

export function OverviewPage() {
  const portfolio = usePortfolio();
  const apiUrl = `${window.location.origin}/api/portfolio`;

  return (
    <>
      <PageHeader title="Overview" description="What your portfolio is serving right now." />

      {portfolio.isPending && <Loading />}
      {portfolio.isError && <Notice tone="danger">{portfolio.error.message}</Notice>}

      {portfolio.isSuccess && (
        <div className="overview">
          <Link to="/profile" className="card card--link profile-card">
            <span className="avatar" aria-hidden="true">
              {portfolio.data.profile?.initials ?? '?'}
            </span>
            <span>
              <strong>{portfolio.data.profile?.name ?? 'No profile yet'}</strong>
              <span className="muted">
                {portfolio.data.profile
                  ? `${portfolio.data.profile.role} · ${portfolio.data.profile.location}`
                  : 'Create it on the Profile page.'}
              </span>
            </span>
          </Link>

          <ul className="stat-grid">
            {collectionConfigs.map((config) => (
              <li key={config.key}>
                <Link to={`/${config.route}`} className="card card--link stat-card">
                  <span className="stat-card__icon">{icons[config.key]}</span>
                  <span className="stat-card__value">
                    {portfolio.data[countKey[config.key]].length}
                  </span>
                  <span className="muted">{config.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="card card--padded api-card" aria-labelledby="api-heading">
        <h2 id="api-heading">Use the API</h2>
        <p className="muted">
          Reads are public and allowed from any origin, so the Flutter app can fetch this directly:
        </p>
        <pre className="code">
          <code>{`final res = await http.get(Uri.parse('${apiUrl}'));`}</code>
        </pre>
        <table className="endpoints">
          <tbody>
            {endpoints.map(([method, path, description]) => (
              <tr key={`${method} ${path}`}>
                <td>
                  <span className={`method method--${method.toLowerCase()}`}>{method}</span>
                </td>
                <td>
                  <code>{path}</code>
                </td>
                <td className="muted">{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
