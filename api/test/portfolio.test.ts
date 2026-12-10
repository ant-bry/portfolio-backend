import type { PortfolioContent } from '@portfolio/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedIfEmpty } from '../src/db/seed';
import { createTestApp, login, type TestContext } from './helpers';

describe('public read API', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(() => ctx.close());

  it('reports healthy', async () => {
    const res = await request(ctx.app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns the whole portfolio in one request, in display order', async () => {
    const res = await request(ctx.app).get('/api/portfolio');
    expect(res.status).toBe(200);

    const body = res.body as PortfolioContent;
    expect(body.profile?.name).toBe('Anthony Bryan Pagarigan');
    expect(body.socials.map((s) => s.label)).toEqual(['GitHub', 'LinkedIn', 'pub.dev', 'Email']);
    expect(body.stats).toHaveLength(4);
    expect(body.skillGroups[1]).toMatchObject({ title: 'Flutter', icon: 'flutter_dash_rounded' });
    expect(body.projects[0]).toMatchObject({
      title: 'Northwind Field',
      featured: true,
      accent: '#5B6CFF',
      caseStudyUrl: null,
      position: 0,
    });
    expect(body.experience[0]).toMatchObject({ company: 'Acme Studio', current: true });
  });

  it('supports conditional requests so clients can poll cheaply', async () => {
    const first = await request(ctx.app).get('/api/portfolio');
    const etag = first.get('ETag');
    expect(etag).toBeTruthy();

    const second = await request(ctx.app).get('/api/portfolio').set('If-None-Match', etag!);
    expect(second.status).toBe(304);
  });

  it('allows cross-origin reads', async () => {
    const res = await request(ctx.app).get('/api/projects').set('Origin', 'https://example.dev');
    expect(res.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('serves single items and 404s for unknown ones', async () => {
    const list = await request(ctx.app).get('/api/projects');
    const first = list.body[0] as { id: number };

    expect((await request(ctx.app).get(`/api/projects/${first.id}`)).body).toMatchObject({
      title: 'Northwind Field',
    });
    const missing = await request(ctx.app).get('/api/projects/99999');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
    expect((await request(ctx.app).get('/api/projects/abc')).status).toBe(404);
  });

  it('returns JSON 404s for unknown API routes', async () => {
    const res = await request(ctx.app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('seeds only once', async () => {
    expect(await seedIfEmpty(ctx.database.db)).toBe(false);
    const res = await request(ctx.app).get('/api/socials');
    expect(res.body).toHaveLength(4);
  });
});

describe('empty database', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp({ seed: false });
  });
  afterAll(() => ctx.close());

  it('returns an empty portfolio with a null profile', async () => {
    const res = await request(ctx.app).get('/api/portfolio');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      profile: null,
      socials: [],
      stats: [],
      skillGroups: [],
      projects: [],
      experience: [],
    });
    expect((await request(ctx.app).get('/api/profile')).status).toBe(404);
  });

  it('creates the profile on first PUT', async () => {
    const cookie = await login(ctx.app);
    const res = await request(ctx.app).put('/api/profile').set('Cookie', cookie).send({
      name: 'Ada',
      role: 'Engineer',
      tagline: 'Hello',
      location: 'London',
      availability: 'Busy',
      initials: 'AL',
      email: 'ada@example.com',
      resumeUrl: 'https://example.com/cv.pdf',
      contactHeadline: 'Say hi',
      contactBlurb: 'Write to me.',
      footerNote: 'Made by hand.',
    });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 1, name: 'Ada', aboutParagraphs: [], phone: null });
  });
});
