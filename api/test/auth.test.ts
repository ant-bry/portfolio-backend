import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, type TestContext } from './helpers';

describe('authentication', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(() => ctx.close());

  it('rejects a wrong password', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({ password: 'nope' });
    expect(res.status).toBe(401);
    expect(res.get('Set-Cookie')).toBeUndefined();
  });

  it('validates the login body', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.fields.password).toBeDefined();
  });

  it('sets an httpOnly, SameSite=Strict cookie on success', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ password: 'test-password-123' });
    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(true);
    expect(typeof res.body.token).toBe('string');

    const cookie = res.get('Set-Cookie')?.[0] ?? '';
    expect(cookie).toMatch(/portfolio_session=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api/);
  });

  it('reports the session state', async () => {
    const anonymous = await request(ctx.app).get('/api/auth/session');
    expect(anonymous.body).toEqual({ authenticated: false, expiresAt: null });

    const cookie = await login(ctx.app);
    const signedIn = await request(ctx.app).get('/api/auth/session').set('Cookie', cookie);
    expect(signedIn.body.authenticated).toBe(true);
    expect(new Date(signedIn.body.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('accepts the token as a Bearer header for API clients', async () => {
    const { body } = await request(ctx.app)
      .post('/api/auth/login')
      .send({ password: 'test-password-123' });
    const res = await request(ctx.app)
      .post('/api/stats')
      .set('Authorization', `Bearer ${body.token}`)
      .send({ value: '1', label: 'Bearer works' });
    expect(res.status).toBe(201);
  });

  it('rejects tampered tokens', async () => {
    const res = await request(ctx.app)
      .post('/api/stats')
      .set('Authorization', 'Bearer not.a.jwt')
      .send({ value: '1', label: 'x' });
    expect(res.status).toBe(401);
  });

  it('clears the cookie on logout', async () => {
    const res = await request(ctx.app).post('/api/auth/logout');
    expect(res.status).toBe(204);
    expect(res.get('Set-Cookie')?.[0]).toMatch(/portfolio_session=;/);
  });

  it('rate-limits repeated failed logins', async () => {
    const limited = await createTestApp({ seed: false });
    try {
      for (let i = 0; i < 10; i++) {
        await request(limited.app).post('/api/auth/login').send({ password: 'wrong' });
      }
      const res = await request(limited.app).post('/api/auth/login').send({ password: 'wrong' });
      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    } finally {
      await limited.close();
    }
  });
});
