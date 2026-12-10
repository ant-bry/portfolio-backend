import { randomBytes } from 'node:crypto';
import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../src/app';
import { loadConfig, type Config } from '../src/config';
import { connectDatabase, type DatabaseConnection } from '../src/db/client';
import { seedIfEmpty } from '../src/db/seed';
import { createLogger } from '../src/logger';

export const ADMIN_PASSWORD = randomBytes(12).toString('hex');

export interface TestContext {
  app: Express;
  config: Config;
  database: DatabaseConnection;
  close(): Promise<void>;
}

/** A fresh app on a throwaway in-memory Postgres (PGlite), migrated and optionally seeded. */
export async function createTestApp({
  seed = true,
  env = {},
}: { seed?: boolean; env?: Record<string, string> } = {}): Promise<TestContext> {
  const config = loadConfig({
    NODE_ENV: 'test',
    PGLITE_DATA_DIR: 'memory://',
    ADMIN_PASSWORD,
    JWT_SECRET: randomBytes(32).toString('hex'),
    ...env,
  });
  const database = await connectDatabase(config.database);
  await database.migrate(config.database.migrationsDir);
  if (seed) await seedIfEmpty(database.db);

  const app = createApp({ config, database, logger: createLogger(config) });
  return { app, config, database, close: () => database.close() };
}

/** Signs in and returns the session cookie to send with write requests. */
export async function login(app: Express): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ password: ADMIN_PASSWORD });
  if (res.status !== 200)
    throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  const cookie = res.get('Set-Cookie')?.[0];
  if (!cookie) throw new Error('login did not set a cookie');
  return cookie.split(';')[0]!;
}
