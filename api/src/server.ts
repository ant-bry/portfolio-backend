import { createServer } from 'node:http';
import { createApp } from './app';
import { loadConfig } from './config';
import { connectDatabase } from './db/client';
import { seedIfEmpty } from './db/seed';
import { createLogger } from './logger';

const config = loadConfig();
const logger = createLogger(config);
for (const warning of config.warnings) logger.warn(warning);

const database = await connectDatabase(config.database);
logger.info({ driver: database.driver }, 'Database connected');

await database.migrate(config.database.migrationsDir);
logger.info('Migrations applied');

if (config.database.seedOnEmpty && (await seedIfEmpty(database.db))) {
  logger.info('Empty database seeded with starter content');
}

const app = createApp({ config, database, logger });
const server = createServer(app);

server.on('error', (err) => {
  logger.fatal({ err }, 'HTTP server error');
  process.exit(1);
});

server.listen(config.port, config.host, () => {
  logger.info(`API listening on http://${config.host}:${config.port} (${config.env})`);
});

// Docker / systemd send SIGTERM on stop: finish in-flight requests, close the
// database, then exit. Force-exit if that takes longer than 10 seconds.
let shuttingDown = false;
const shutdown = (signal: NodeJS.Signals) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');

  setTimeout(() => {
    logger.error('Shutdown timed out; forcing exit');
    process.exit(1);
  }, 10_000).unref();

  server.close(async () => {
    await database.close();
    process.exit(0);
  });
  server.closeIdleConnections();
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
