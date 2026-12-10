import { z } from 'zod';

/*
 * One schema per resource. The API validates request bodies with these and the
 * admin dashboard validates its forms with the same ones, so a rule only ever
 * changes in this file.
 *
 * Field names mirror the Flutter domain entities
 * (portfolio/lib/features/portfolio/domain/entities) so the app can map the
 * JSON one-to-one. Two deliberate differences:
 *   - `icon` is a Material icon *name* ("code_rounded"), not an IconData.
 *   - `accent` is a hex string ("#5B6CFF"), not a Color.
 */

// ── Field helpers ───────────────────────────────────────────────────────────

const tooLong = (max: number) => `Keep it under ${max} characters`;

/** Trimmed, non-empty text. */
const requiredText = (max: number) =>
  z.string({ error: 'Required' }).trim().min(1, 'Required').max(max, tooLong(max));

/** Optional text. Missing, null and blank all become `null`. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, tooLong(max))
    .nullish()
    .transform((value) => value || null);

/** Only link schemes that are safe to render as an `href`. */
const url = z
  .url({
    protocol: /^(https?|mailto|tel)$/,
    error: 'Enter a full link starting with https://, mailto: or tel:',
  })
  .max(500, tooLong(500));

const requiredUrl = z.string({ error: 'Required' }).trim().min(1, 'Required').pipe(url);

const optionalUrl = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null)
  .pipe(url.nullable());

const optionalHexColor = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null)
  .pipe(
    z
      .string()
      .regex(/^#[0-9a-f]{6}$/i, 'Use a hex colour like #5B6CFF')
      .nullable(),
  );

/** A Material icon name, e.g. `code_rounded`, mapped to IconData by the app. */
const iconName = requiredText(60).regex(
  /^[a-z0-9_]+$/,
  'Use a Material icon name, e.g. code_rounded',
);

/** A list of short strings. Blank entries are dropped rather than rejected. */
const stringList = ({ maxItems, maxLength }: { maxItems: number; maxLength: number }) =>
  z
    .array(z.string().trim().max(maxLength, tooLong(maxLength)), { error: 'Must be a list' })
    .max(maxItems, `At most ${maxItems} items`)
    .optional()
    .transform((items) => (items ?? []).filter((item) => item.length > 0));

// ── Resources ───────────────────────────────────────────────────────────────

export const profileInput = z.object({
  name: requiredText(80),
  role: requiredText(80),
  tagline: requiredText(300),
  location: requiredText(80),
  availability: requiredText(80),
  initials: requiredText(4),
  /** Image URL, or a Flutter asset path such as `assets/images/avatar.jpg`. */
  avatarUrl: optionalText(500),
  email: z
    .string({ error: 'Required' })
    .trim()
    .min(1, 'Required')
    .pipe(z.email('Enter a valid email address')),
  phone: optionalText(40),
  resumeUrl: requiredUrl,
  aboutParagraphs: stringList({ maxItems: 10, maxLength: 1500 }),
  highlights: stringList({ maxItems: 12, maxLength: 160 }),
  contactHeadline: requiredText(120),
  contactBlurb: requiredText(600),
  footerNote: requiredText(160),
});

export const socialLinkInput = z.object({
  label: requiredText(40),
  icon: iconName,
  url: requiredUrl,
});

export const statInput = z.object({
  value: requiredText(16),
  label: requiredText(60),
});

export const skillGroupInput = z.object({
  title: requiredText(60),
  icon: iconName,
  skills: stringList({ maxItems: 40, maxLength: 60 }),
});

export const projectInput = z.object({
  title: requiredText(80),
  subtitle: optionalText(120),
  summary: requiredText(1000),
  tags: stringList({ maxItems: 20, maxLength: 40 }),
  /** Image URL, or a Flutter asset path such as `assets/images/app.png`. */
  imageUrl: optionalText(500),
  repoUrl: optionalUrl,
  liveUrl: optionalUrl,
  caseStudyUrl: optionalUrl,
  featured: z.boolean().default(false),
  accent: optionalHexColor,
});

export const experienceInput = z.object({
  role: requiredText(80),
  company: requiredText(80),
  period: requiredText(60),
  location: optionalText(80),
  highlights: stringList({ maxItems: 12, maxLength: 400 }),
  current: z.boolean().default(false),
});

/** Body of `PUT /api/<collection>/order`: every id in the new order. */
export const reorderInput = z.object({
  ids: z.array(z.number().int().positive()).max(500),
});

export const loginInput = z.object({
  password: z.string({ error: 'Required' }).min(1, 'Required').max(200),
});

// ── Types ───────────────────────────────────────────────────────────────────

/** Every collection item carries a database id and its place in the list. */
type Stored<T> = T & { id: number; position: number };

export type ProfileInput = z.input<typeof profileInput>;
export type Profile = z.output<typeof profileInput>;

export type SocialLinkInput = z.input<typeof socialLinkInput>;
export type SocialLink = Stored<z.output<typeof socialLinkInput>>;

export type StatInput = z.input<typeof statInput>;
export type Stat = Stored<z.output<typeof statInput>>;

export type SkillGroupInput = z.input<typeof skillGroupInput>;
export type SkillGroup = Stored<z.output<typeof skillGroupInput>>;

export type ProjectInput = z.input<typeof projectInput>;
export type Project = Stored<z.output<typeof projectInput>>;

export type ExperienceInput = z.input<typeof experienceInput>;
export type ExperienceItem = Stored<z.output<typeof experienceInput>>;

/** `GET /api/portfolio` — everything the site renders, in one request. */
export interface PortfolioContent {
  /** `null` only before the profile has been saved for the first time. */
  profile: Profile | null;
  socials: SocialLink[];
  stats: Stat[];
  skillGroups: SkillGroup[];
  projects: Project[];
  experience: ExperienceItem[];
}

export interface SessionInfo {
  authenticated: boolean;
  /** ISO timestamp, present when authenticated. */
  expiresAt: string | null;
}

export interface LoginResponse extends SessionInfo {
  /** Bearer token for scripts and other API clients. Browsers use the cookie. */
  token: string;
}

/** Shape of every non-2xx JSON response. */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    /** Per-field validation messages, keyed by field name. */
    fields?: Record<string, string[]>;
  };
}
