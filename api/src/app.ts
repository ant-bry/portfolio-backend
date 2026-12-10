import { existsSync } from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { authRoutes } from './auth/auth.routes';
import { SessionService } from './auth/session';
import type { Config } from './config';
import type { DatabaseConnection } from './db/client';
import { apiNotFound, errorHandler } from './http/error-handler';
import { HttpError } from './http/errors';
import type { Logger } from './logger';
import { portfolioRoutes } from './portfolio/portfolio.routes';

export interface AppDependencies {
  config: Config;
  database: Pick<DatabaseConnection, 'db' | 'ping'>;
  logger: Logger;
}

export function createApp({ config, database, logger }: AppDependencies): Express {
  const app = express();
  const sessions = new SessionService(config.auth);

  app.set('trust proxy', config.trustProxy);
  app.use(
    helmet({
      contentSecurityPolicy: {
        // Allow previews of avatar / project images hosted elsewhere.
        directives: { 'img-src': ["'self'", 'data:', 'https:'] },
      },
    }),
  );
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/api/health' },
    }),
  );

  // ── API ────────────────────────────────────────────────────────────────────
  const api = express.Router();

  // Any origin may *read* (the Flutter site, mobile apps, other sites). Writes
  // need a same-origin session cookie or a bearer token, so they aren't opened
  // up cross-origin.
  api.use(cors({ origin: config.corsOrigins, methods: ['GET', 'HEAD'] }));
  api.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, _res, next) => {
        next(new HttpError(429, 'RATE_LIMITED', 'Too many requests. Slow down and try again.'));
      },
    }),
  );
  api.use(express.json({ limit: '100kb' }));
  api.use(cookieParser());

  api.get('/health', async (_req, res) => {
    try {
      await database.ping();
      res.set('Cache-Control', 'no-store').json({ status: 'ok' });
    } catch (err) {
      logger.error({ err }, 'Health check: database unreachable');
      res.status(503).json({ status: 'error', reason: 'database unreachable' });
    }
  });
  api.use('/auth', authRoutes(sessions));
  api.use(portfolioRoutes(database.db, sessions.requireAuth));
  api.use(apiNotFound);

  app.use('/api', api);

  // ── Admin dashboard (production build) ────────────────────────────────────
  if (config.webDistDir) {
    const indexHtml = path.join(config.webDistDir, 'index.html');
    if (!existsSync(indexHtml)) {
      logger.warn(
        { webDistDir: config.webDistDir },
        'WEB_DIST_DIR has no index.html; not serving the dashboard',
      );
    } else {
      // Vite fingerprints everything under /assets, so it can be cached forever.
      app.use(
        '/assets',
        express.static(path.join(config.webDistDir, 'assets'), { immutable: true, maxAge: '1y' }),
      );
      app.use(express.static(config.webDistDir, { index: false }));
      // Client-side routes (/projects, /profile, …) all load the SPA shell.
      app.get('/{*path}', (_req, res) => {
        res.set('Cache-Control', 'no-cache').sendFile(indexHtml);
      });
    }
  }

  app.use(errorHandler(logger));
  return app;
}
