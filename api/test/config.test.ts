import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';

describe('loadConfig', () => {
  it('runs in development with no configuration at all', () => {
    const config = loadConfig({});
    expect(config.env).toBe('development');
    expect(config.database.url).toBeUndefined();
    expect(config.auth.adminPassword).toBe('admin');
    expect(config.warnings).toHaveLength(1);
  });

  it('refuses to start in production without real secrets', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(
      /DATABASE_URL[\s\S]*ADMIN_PASSWORD[\s\S]*JWT_SECRET/,
    );
    expect(() =>
      loadConfig({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgres://db/portfolio',
        ADMIN_PASSWORD: 'short',
        JWT_SECRET: 'x'.repeat(32),
      }),
    ).toThrow(/ADMIN_PASSWORD/);
  });

  it('accepts a complete production configuration', () => {
    const config = loadConfig({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://db/portfolio',
      ADMIN_PASSWORD: 'a-long-admin-password',
      JWT_SECRET: 'x'.repeat(32),
      CORS_ORIGINS: 'https://a.dev, https://b.dev',
      TRUST_PROXY: '1',
      SEED_ON_EMPTY: 'false',
    });
    expect(config.isProduction).toBe(true);
    expect(config.corsOrigins).toEqual(['https://a.dev', 'https://b.dev']);
    expect(config.trustProxy).toBe(1);
    expect(config.database.seedOnEmpty).toBe(false);
    expect(config.logLevel).toBe('info');
  });

  it('treats empty variables as unset', () => {
    expect(loadConfig({ DATABASE_URL: '', PORT: '' }).database.url).toBeUndefined();
  });
});
