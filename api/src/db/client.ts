import { mkdir } from 'node:fs/promises';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';

/** Driver-agnostic Drizzle handle — the same query API for Postgres and PGlite. */
export type Database = PgDatabase<PgQueryResultHKT>;

export interface DatabaseConnection {
  db: Database;
  driver: 'postgres' | 'pglite';
  /** Applies any pending SQL migrations from `folder`. */
  migrate(folder: string): Promise<void>;
  /** Cheap round-trip used by the health check. */
  ping(): Promise<void>;
  close(): Promise<void>;
}

export interface DatabaseOptions {
  /** Postgres connection string. When absent, an embedded PGlite is used. */
  url?: string | undefined;
  /** Where PGlite keeps its files, or `memory://` for a throwaway database. */
  pgliteDataDir: string;
}

export async function connectDatabase(options: DatabaseOptions): Promise<DatabaseConnection> {
  return options.url ? connectPostgres(options.url) : connectPglite(options.pgliteDataDir);
}

function connectPostgres(url: string): DatabaseConnection {
  const pool = new pg.Pool({ connectionString: url, max: 10 });
  const db = drizzle({ client: pool });
  return {
    db,
    driver: 'postgres',
    migrate: (migrationsFolder) => migrate(db, { migrationsFolder }),
    ping: async () => {
      await db.execute(sql`select 1`);
    },
    close: () => pool.end(),
  };
}

/**
 * PGlite is real Postgres compiled to WebAssembly, running in-process. It lets
 * `npm run dev` and the test suite work with no database server installed.
 * It's a dev dependency, so it's imported lazily and never loaded in production.
 */
async function connectPglite(dataDir: string): Promise<DatabaseConnection> {
  const [{ PGlite }, { drizzle: drizzlePglite }, { migrate: migratePglite }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('drizzle-orm/pglite'),
    import('drizzle-orm/pglite/migrator'),
  ]);

  if (!dataDir.startsWith('memory://')) await mkdir(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzlePglite({ client });
  return {
    db,
    driver: 'pglite',
    migrate: (migrationsFolder) => migratePglite(db, { migrationsFolder }),
    ping: async () => {
      await db.execute(sql`select 1`);
    },
    close: () => client.close(),
  };
}
