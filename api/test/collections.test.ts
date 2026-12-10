import type { Project } from '@portfolio/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, login, type TestContext } from './helpers';

describe('collection CRUD', () => {
  let ctx: TestContext;
  let cookie: string;
  beforeAll(async () => {
    ctx = await createTestApp();
    cookie = await login(ctx.app);
  });
  afterAll(() => ctx.close());

  const newProject = {
    title: 'Brand new',
    summary: 'Something I built.',
    tags: ['Flutter', '  ', 'Dart '],
    liveUrl: 'https://example.com/app',
    repoUrl: '',
  };

  it('requires a session for every write', async () => {
    const results = await Promise.all([
      request(ctx.app).post('/api/projects').send(newProject),
      request(ctx.app).put('/api/projects/1').send(newProject),
      request(ctx.app).delete('/api/projects/1'),
      request(ctx.app)
        .put('/api/projects/order')
        .send({ ids: [1] }),
      request(ctx.app).put('/api/profile').send({}),
    ]);
    for (const res of results) {
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    }
  });

  it('creates an item at the end of the list and normalises its fields', async () => {
    const res = await request(ctx.app).post('/api/projects').set('Cookie', cookie).send(newProject);
    expect(res.status).toBe(201);
    expect(res.get('Location')).toBe(`/api/projects/${res.body.id}`);

    const created = res.body as Project;
    expect(created.position).toBe(6); // after the six seeded projects
    expect(created.tags).toEqual(['Flutter', 'Dart']); // trimmed, blanks dropped
    expect(created.repoUrl).toBeNull(); // '' becomes null
    expect(created.featured).toBe(false); // default
  });

  it('returns per-field validation errors', async () => {
    const res = await request(ctx.app)
      .post('/api/projects')
      .set('Cookie', cookie)
      .send({ title: '', summary: 'x', liveUrl: 'javascript:alert(1)', accent: 'blue' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['accent', 'liveUrl', 'title']);
  });

  it('rejects malformed JSON with a 400', async () => {
    const res = await request(ctx.app)
      .post('/api/projects')
      .set('Cookie', cookie)
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('replaces an item with PUT', async () => {
    const [first] = (await request(ctx.app).get('/api/stats')).body as { id: number }[];
    const res = await request(ctx.app)
      .put(`/api/stats/${first!.id}`)
      .set('Cookie', cookie)
      .send({ value: '6+', label: 'Years with Flutter' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: first!.id, value: '6+', position: 0 });

    const missing = await request(ctx.app)
      .put('/api/stats/99999')
      .set('Cookie', cookie)
      .send({ value: '1', label: 'x' });
    expect(missing.status).toBe(404);
  });

  it('reorders a collection', async () => {
    const before = (await request(ctx.app).get('/api/socials')).body as { id: number }[];
    const reversed = before.map((s) => s.id).reverse();

    const res = await request(ctx.app)
      .put('/api/socials/order')
      .set('Cookie', cookie)
      .send({ ids: reversed });
    expect(res.status).toBe(200);
    expect(res.body.map((s: { id: number }) => s.id)).toEqual(reversed);

    const after = (await request(ctx.app).get('/api/socials')).body as { label: string }[];
    expect(after.map((s) => s.label)).toEqual(['Email', 'pub.dev', 'LinkedIn', 'GitHub']);
  });

  it('refuses an order that is not a permutation of the collection', async () => {
    const ids = ((await request(ctx.app).get('/api/socials')).body as { id: number }[]).map(
      (s) => s.id,
    );
    for (const bad of [ids.slice(1), [...ids, ids[0]], [...ids.slice(1), 99999]]) {
      const res = await request(ctx.app)
        .put('/api/socials/order')
        .set('Cookie', cookie)
        .send({ ids: bad });
      expect(res.status).toBe(400);
    }
  });

  it('deletes an item', async () => {
    const [first] = (await request(ctx.app).get('/api/experience')).body as { id: number }[];
    const res = await request(ctx.app).delete(`/api/experience/${first!.id}`).set('Cookie', cookie);
    expect(res.status).toBe(204);
    expect((await request(ctx.app).get(`/api/experience/${first!.id}`)).status).toBe(404);
    expect(
      (await request(ctx.app).delete(`/api/experience/${first!.id}`).set('Cookie', cookie)).status,
    ).toBe(404);
  });

  it('covers every collection route', async () => {
    for (const path of ['socials', 'stats', 'skill-groups', 'projects', 'experience']) {
      const res = await request(ctx.app).get(`/api/${path}`);
      expect(res.status, path).toBe(200);
      expect(Array.isArray(res.body), path).toBe(true);
    }
  });

  it('updates the profile and validates it', async () => {
    const current = (await request(ctx.app).get('/api/profile')).body;
    const ok = await request(ctx.app)
      .put('/api/profile')
      .set('Cookie', cookie)
      .send({ ...current, initials: 'AP', phone: '' });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ initials: 'AP', phone: null });

    const bad = await request(ctx.app)
      .put('/api/profile')
      .set('Cookie', cookie)
      .send({ ...current, email: 'not-an-email' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.fields.email).toBeDefined();
  });
});
