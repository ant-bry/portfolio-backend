/*
 * Compile-time contract between the database tables and the shared schemas.
 * Nothing here runs; `npm run typecheck` fails if the two drift apart:
 *   - a validated request body must be insertable as-is, and
 *   - a selected row must satisfy the type the API promises its clients.
 */
import type {
  ExperienceItem,
  Profile,
  Project,
  SkillGroup,
  SocialLink,
  Stat,
  experienceInput,
  profileInput,
  projectInput,
  skillGroupInput,
  socialLinkInput,
  statInput,
} from '@portfolio/shared';
import type { z } from 'zod';
import type { experience, profile, projects, skillGroups, socialLinks, stats } from './schema';

type Assert<T extends true> = T;
type Extends<A, B> = [A] extends [B] ? true : false;

export type Contract = [
  Assert<Extends<z.output<typeof profileInput>, typeof profile.$inferInsert>>,
  Assert<Extends<typeof profile.$inferSelect, Profile>>,

  Assert<Extends<z.output<typeof socialLinkInput>, typeof socialLinks.$inferInsert>>,
  Assert<Extends<typeof socialLinks.$inferSelect, SocialLink>>,

  Assert<Extends<z.output<typeof statInput>, typeof stats.$inferInsert>>,
  Assert<Extends<typeof stats.$inferSelect, Stat>>,

  Assert<Extends<z.output<typeof skillGroupInput>, typeof skillGroups.$inferInsert>>,
  Assert<Extends<typeof skillGroups.$inferSelect, SkillGroup>>,

  Assert<Extends<z.output<typeof projectInput>, typeof projects.$inferInsert>>,
  Assert<Extends<typeof projects.$inferSelect, Project>>,

  Assert<Extends<z.output<typeof experienceInput>, typeof experience.$inferInsert>>,
  Assert<Extends<typeof experience.$inferSelect, ExperienceItem>>,
];
