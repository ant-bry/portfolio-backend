import { reorderInput } from '@portfolio/shared';
import { asc, eq, sql } from 'drizzle-orm';
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core';
import { Router, type RequestHandler } from 'express';
import type { z } from 'zod';
import type { Database } from '../db/client';
import { HttpError, notFound, parseId, parseOrThrow } from '../http/errors';

/** Any table built with the `listItem()` columns from db/schema.ts. */
type CollectionTable = PgTable & { id: AnyPgColumn; position: AnyPgColumn };

export interface CollectionOptions<T extends CollectionTable> {
  db: Database;
  table: T;
  /** Validates create and update bodies. */
  input: z.ZodType<Omit<T['$inferInsert'], 'id' | 'position'>>;
  /** Singular, for error messages: "Project not found". */
  label: string;
  requireAuth: RequestHandler;
}

/**
 * Standard REST endpoints for one ordered list:
 *
 *   GET    /           list, in display order          public
 *   GET    /:id        one item                        public
 *   POST   /           create (appended to the end)    admin
 *   PUT    /:id        replace                         admin
 *   DELETE /:id        delete                          admin
 *   PUT    /order      reorder: { "ids": [3, 1, 2] }   admin
 */
export function collectionRoutes<T extends CollectionTable>({
  db,
  table,
  input,
  label,
  requireAuth,
}: CollectionOptions<T>): Router {
  const router = Router();
  // Drizzle's builders can't infer row types through a generic table, so the
  // queries are typed against the base PgTable and rows are plain JSON here.
  const t = table as CollectionTable;

  const list = () => db.select().from(t).orderBy(asc(t.position), asc(t.id));

  const findById = async (id: number) => {
    const [row] = await db.select().from(t).where(eq(t.id, id)).limit(1);
    return row;
  };

  router.get('/', async (_req, res) => {
    res.json(await list());
  });

  // Registered before `/:id` so "order" isn't read as an id.
  router.put('/order', requireAuth, async (req, res) => {
    const { ids } = parseOrThrow(reorderInput, req.body);
    const existing = await db.select({ id: t.id }).from(t);
    const existingIds = new Set(existing.map((row) => row.id as number));

    const isPermutation =
      ids.length === existingIds.size &&
      new Set(ids).size === ids.length &&
      ids.every((id) => existingIds.has(id));
    if (!isPermutation) {
      throw new HttpError(
        400,
        'INVALID_ORDER',
        'ids must list every item in the collection exactly once',
      );
    }

    await db.transaction(async (tx) => {
      for (const [position, id] of ids.entries()) {
        await tx.update(t).set({ position }).where(eq(t.id, id));
      }
    });
    res.json(await list());
  });

  router.get('/:id', async (req, res) => {
    const row = await findById(parseId(req.params.id));
    if (!row) throw notFound(label);
    res.json(row);
  });

  router.post('/', requireAuth, async (req, res) => {
    const values = parseOrThrow(input, req.body);
    const [{ next } = { next: 0 }] = await db
      .select({ next: sql<number>`coalesce(max(${t.position}), -1)::int + 1` })
      .from(t);
    const [row] = await db
      .insert(t)
      .values({ ...values, position: next })
      .returning();
    res
      .status(201)
      .location(`${req.baseUrl}/${String(row?.id)}`)
      .json(row);
  });

  router.put('/:id', requireAuth, async (req, res) => {
    const id = parseId(req.params.id);
    const values = parseOrThrow(input, req.body);
    const [row] = await db.update(t).set(values).where(eq(t.id, id)).returning();
    if (!row) throw notFound(label);
    res.json(row);
  });

  router.delete('/:id', requireAuth, async (req, res) => {
    const id = parseId(req.params.id);
    const [row] = await db.delete(t).where(eq(t.id, id)).returning({ id: t.id });
    if (!row) throw notFound(label);
    res.status(204).end();
  });

  return router;
}
