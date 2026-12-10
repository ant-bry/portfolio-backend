import {
  experienceInput,
  projectInput,
  skillGroupInput,
  socialLinkInput,
  statInput,
} from './schemas';

/**
 * The ordered, CRUD-able lists. `path` is the URL segment under `/api`, so
 * `projects` is served at `/api/projects` and `/api/projects/:id`.
 */
export const collections = {
  socials: { path: 'socials', input: socialLinkInput },
  stats: { path: 'stats', input: statInput },
  skillGroups: { path: 'skill-groups', input: skillGroupInput },
  projects: { path: 'projects', input: projectInput },
  experience: { path: 'experience', input: experienceInput },
} as const;

export type CollectionKey = keyof typeof collections;

/**
 * Icon names offered as suggestions in the dashboard. Any Material icon name
 * is accepted — the Flutter app owns the name → IconData mapping.
 */
export const ICON_SUGGESTIONS = [
  'alternate_email_rounded',
  'article_outlined',
  'bug_report_outlined',
  'business_center_outlined',
  'cloud_outlined',
  'code_rounded',
  'design_services_outlined',
  'flutter_dash_rounded',
  'groups_outlined',
  'inventory_2_outlined',
  'language_rounded',
  'link_rounded',
  'palette_outlined',
  'phone_iphone_rounded',
  'play_circle_outline',
  'rocket_launch_outlined',
  'school_outlined',
  'speed_rounded',
  'storage_rounded',
  'terminal_rounded',
  'verified_outlined',
  'work_outline',
] as const;
