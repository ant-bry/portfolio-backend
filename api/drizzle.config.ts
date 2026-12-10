import { defineConfig } from 'drizzle-kit';

// `npm run db:generate` diffs src/db/schema.ts against ./drizzle and writes a
// new SQL migration. Migrations are applied automatically when the server boots.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
