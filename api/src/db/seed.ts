import {
  experienceInput,
  profileInput,
  projectInput,
  skillGroupInput,
  socialLinkInput,
  statInput,
} from '@portfolio/shared';
import type { Database } from './client';
import { experience, profile, projects, skillGroups, socialLinks, stats } from './schema';
import {
  seedExperience,
  seedProfile,
  seedProjects,
  seedSkillGroups,
  seedSocials,
  seedStats,
} from './seed-data';

/** Adds each item's place in the list. */
const ordered = <T>(items: T[]) => items.map((item, position) => ({ ...item, position }));

/**
 * Writes the starter content, but only into a brand-new database — the
 * profile row doubles as the "already seeded" marker, and the dashboard can't
 * delete it. Returns true when it seeded.
 */
export async function seedIfEmpty(db: Database): Promise<boolean> {
  return db.transaction(async (tx) => {
    // ON CONFLICT DO NOTHING makes two instances booting at once safe: the
    // loser inserts nothing and skips the rest.
    const inserted = await tx
      .insert(profile)
      .values(profileInput.parse(seedProfile))
      .onConflictDoNothing()
      .returning({ id: profile.id });
    if (inserted.length === 0) return false;

    // Validate through the same schemas as the API, so seed data can't hold
    // anything the dashboard would reject.
    await tx.insert(socialLinks).values(ordered(seedSocials.map((s) => socialLinkInput.parse(s))));
    await tx.insert(stats).values(ordered(seedStats.map((s) => statInput.parse(s))));
    await tx
      .insert(skillGroups)
      .values(ordered(seedSkillGroups.map((s) => skillGroupInput.parse(s))));
    await tx.insert(projects).values(ordered(seedProjects.map((p) => projectInput.parse(p))));
    await tx
      .insert(experience)
      .values(ordered(seedExperience.map((e) => experienceInput.parse(e))));
    return true;
  });
}
