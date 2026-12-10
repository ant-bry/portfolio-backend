import { collections, profileInput, type PortfolioContent } from '@portfolio/shared';
import { asc, eq } from 'drizzle-orm';
import { Router, type RequestHandler } from 'express';
import type { Database } from '../db/client';
import * as tables from '../db/schema';
import { notFound, parseOrThrow } from '../http/errors';
import { collectionRoutes } from './collection.routes';

export function portfolioRoutes(db: Database, requireAuth: RequestHandler): Router {
  const router = Router();

  const getProfile = async () => {
    const [row] = await db.select().from(tables.profile).where(eq(tables.profile.id, 1)).limit(1);
    return row ?? null;
  };

  /**
   * Everything the site needs in one request — the shape of the Flutter app's
   * `PortfolioContent`. Cheap to poll: responses carry an ETag, so unchanged
   * content comes back as an empty 304.
   */
  router.get('/portfolio', async (_req, res) => {
    const { socialLinks, stats, skillGroups, projects, experience } = tables;
    const [profile, socialRows, statRows, skillRows, projectRows, experienceRows] =
      await Promise.all([
        getProfile(),
        db.select().from(socialLinks).orderBy(asc(socialLinks.position), asc(socialLinks.id)),
        db.select().from(stats).orderBy(asc(stats.position), asc(stats.id)),
        db.select().from(skillGroups).orderBy(asc(skillGroups.position), asc(skillGroups.id)),
        db.select().from(projects).orderBy(asc(projects.position), asc(projects.id)),
        db.select().from(experience).orderBy(asc(experience.position), asc(experience.id)),
      ]);

    const content: PortfolioContent = {
      profile,
      socials: socialRows,
      stats: statRows,
      skillGroups: skillRows,
      projects: projectRows,
      experience: experienceRows,
    };
    res.set('Cache-Control', 'no-cache').json(content);
  });

  router.get('/profile', async (_req, res) => {
    const row = await getProfile();
    if (!row) throw notFound('Profile');
    res.json(row);
  });

  /** Replaces the profile (creating it if it was never seeded). */
  router.put('/profile', requireAuth, async (req, res) => {
    const values = parseOrThrow(profileInput, req.body);
    const [row] = await db
      .insert(tables.profile)
      .values({ id: 1, ...values })
      .onConflictDoUpdate({ target: tables.profile.id, set: { ...values, updatedAt: new Date() } })
      .returning();
    res.json(row);
  });

  // One set of CRUD endpoints per ordered list (see collection.routes.ts).
  const mount = (path: string, routes: Router) => router.use(`/${path}`, routes);
  const shared = { db, requireAuth };

  mount(
    collections.socials.path,
    collectionRoutes({
      ...shared,
      table: tables.socialLinks,
      input: collections.socials.input,
      label: 'Social link',
    }),
  );
  mount(
    collections.stats.path,
    collectionRoutes({
      ...shared,
      table: tables.stats,
      input: collections.stats.input,
      label: 'Stat',
    }),
  );
  mount(
    collections.skillGroups.path,
    collectionRoutes({
      ...shared,
      table: tables.skillGroups,
      input: collections.skillGroups.input,
      label: 'Skill group',
    }),
  );
  mount(
    collections.projects.path,
    collectionRoutes({
      ...shared,
      table: tables.projects,
      input: collections.projects.input,
      label: 'Project',
    }),
  );
  mount(
    collections.experience.path,
    collectionRoutes({
      ...shared,
      table: tables.experience,
      input: collections.experience.input,
      label: 'Experience item',
    }),
  );

  return router;
}
