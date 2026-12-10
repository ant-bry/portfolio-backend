import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Each test file boots its own in-memory Postgres (PGlite).
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
