import { sql } from 'drizzle-orm';
import { boolean, check, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/*
 * Database tables. After changing this file run `npm run db:generate` to write
 * a migration into ./drizzle — the server applies pending migrations on boot.
 *
 * contract.ts checks at compile time that these tables and the shared Zod
 * schemas agree, so a column added here but not there (or vice versa) fails
 * `npm run typecheck`.
 */

const emptyTextArray = sql`'{}'::text[]`;

const timestamps = () => ({
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** Columns every ordered collection shares. */
const listItem = () => ({
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  /** 0-based place in the list; lists are returned sorted by it. */
  position: integer('position').notNull().default(0),
});

/** Single row (id = 1) — the hero, about and contact copy. */
export const profile = pgTable(
  'profile',
  {
    id: integer('id').primaryKey().default(1),
    name: text('name').notNull(),
    role: text('role').notNull(),
    tagline: text('tagline').notNull(),
    location: text('location').notNull(),
    availability: text('availability').notNull(),
    initials: text('initials').notNull(),
    avatarUrl: text('avatar_url'),
    email: text('email').notNull(),
    phone: text('phone'),
    resumeUrl: text('resume_url').notNull(),
    aboutParagraphs: text('about_paragraphs').array().notNull().default(emptyTextArray),
    highlights: text('highlights').array().notNull().default(emptyTextArray),
    contactHeadline: text('contact_headline').notNull(),
    contactBlurb: text('contact_blurb').notNull(),
    footerNote: text('footer_note').notNull(),
    ...timestamps(),
  },
  (table) => [check('profile_single_row', sql`${table.id} = 1`)],
);

export const socialLinks = pgTable('social_links', {
  ...listItem(),
  label: text('label').notNull(),
  icon: text('icon').notNull(),
  url: text('url').notNull(),
  ...timestamps(),
});

export const stats = pgTable('stats', {
  ...listItem(),
  value: text('value').notNull(),
  label: text('label').notNull(),
  ...timestamps(),
});

export const skillGroups = pgTable('skill_groups', {
  ...listItem(),
  title: text('title').notNull(),
  icon: text('icon').notNull(),
  skills: text('skills').array().notNull().default(emptyTextArray),
  ...timestamps(),
});

export const projects = pgTable('projects', {
  ...listItem(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  summary: text('summary').notNull(),
  tags: text('tags').array().notNull().default(emptyTextArray),
  imageUrl: text('image_url'),
  repoUrl: text('repo_url'),
  liveUrl: text('live_url'),
  caseStudyUrl: text('case_study_url'),
  featured: boolean('featured').notNull().default(false),
  accent: text('accent'),
  ...timestamps(),
});

export const experience = pgTable('experience', {
  ...listItem(),
  role: text('role').notNull(),
  company: text('company').notNull(),
  period: text('period').notNull(),
  location: text('location'),
  highlights: text('highlights').array().notNull().default(emptyTextArray),
  current: boolean('current').notNull().default(false),
  ...timestamps(),
});
