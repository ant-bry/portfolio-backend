import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { z } from 'zod';

const DEV_ADMIN_PASSWORD = 'admin';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    HOST: z.string().default('0.0.0.0'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),

    DATABASE_URL: z.string().optional(),
    PGLITE_DATA_DIR: z.string().default('.data/pglite'),
    MIGRATIONS_DIR: z.string().default('drizzle'),
    SEED_ON_EMPTY: z.stringbool().default(true),

    ADMIN_PASSWORD: z.string().optional(),
    JWT_SECRET: z.string().optional(),
    SESSION_TTL_HOURS: z.coerce
      .number()
      .positive()
      .max(24 * 90)
      .default(24 * 7),

    CORS_ORIGINS: z.string().default('*'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    WEB_DIST_DIR: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    const require = (key: keyof typeof env, ok: boolean, message: string) => {
      if (!ok) ctx.addIssue({ code: 'custom', path: [key], message });
    };
    require('DATABASE_URL', Boolean(env.DATABASE_URL), 'is required in production');
    require('ADMIN_PASSWORD', (env.ADMIN_PASSWORD?.length ?? 0) >=
      12, 'must be at least 12 characters in production');
    require('JWT_SECRET', (env.JWT_SECRET?.length ?? 0) >=
      32, 'must be at least 32 characters in production (try: openssl rand -hex 32)');
  });

export type Environment = z.infer<typeof envSchema>['NODE_ENV'];

export interface Config {
  env: Environment;
  isProduction: boolean;
  host: string;
  port: number;
  logLevel: string;
  database: {
    /** Postgres connection string. When absent the embedded PGlite is used. */
    url: string | undefined;
    pgliteDataDir: string;
    migrationsDir: string;
    seedOnEmpty: boolean;
  };
  auth: {
    adminPassword: string;
    jwtSecret: string;
    sessionTtlSeconds: number;
  };
  /** `'*'` or an explicit allow-list of origins for cross-origin GETs. */
  corsOrigins: '*' | string[];
  /** Number of reverse proxies in front of the app (Caddy in docker-compose = 1). */
  trustProxy: number;
  /** Built admin dashboard to serve at `/`. Unset in development (Vite serves it). */
  webDistDir: string | undefined;
  /** Non-fatal problems worth logging at startup. */
  warnings: string[];
}

/** Reads and validates the environment. Throws a readable error on bad config. */
export function loadConfig(source: NodeJS.ProcessEnv = process.env): Config {
  // Treat `FOO=` in an .env file the same as not setting FOO at all.
  const cleaned = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value.trim() !== ''),
  );

  const parsed = envSchema.safeParse(cleaned);
  if (!parsed.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(parsed.error)}`);
  }
  const env = parsed.data;
  const warnings: string[] = [];

  if (!env.ADMIN_PASSWORD && env.NODE_ENV === 'development') {
    warnings.push(`ADMIN_PASSWORD is not set — using "${DEV_ADMIN_PASSWORD}" for development.`);
  }

  const corsOrigins =
    env.CORS_ORIGINS.trim() === '*'
      ? '*'
      : env.CORS_ORIGINS.split(',')
          .map((origin) => origin.trim())
          .filter(Boolean);

  return {
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    host: env.HOST,
    port: env.PORT,
    logLevel:
      env.LOG_LEVEL ??
      (env.NODE_ENV === 'test' ? 'silent' : env.NODE_ENV === 'development' ? 'debug' : 'info'),
    database: {
      url: env.DATABASE_URL,
      pgliteDataDir: env.PGLITE_DATA_DIR,
      migrationsDir: path.resolve(env.MIGRATIONS_DIR),
      seedOnEmpty: env.SEED_ON_EMPTY,
    },
    auth: {
      adminPassword: env.ADMIN_PASSWORD ?? DEV_ADMIN_PASSWORD,
      // Without JWT_SECRET (development only — production requires it), sessions are signed
      // with a random key per process, so a restart signs you out.
      jwtSecret: env.JWT_SECRET ?? randomBytes(32).toString('hex'),
      sessionTtlSeconds: Math.round(env.SESSION_TTL_HOURS * 3600),
    },
    corsOrigins,
    trustProxy: env.TRUST_PROXY,
    webDistDir: env.WEB_DIST_DIR ? path.resolve(env.WEB_DIST_DIR) : undefined,
    warnings,
  };
}
