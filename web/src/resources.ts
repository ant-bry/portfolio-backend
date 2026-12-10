import {
  collections,
  type CollectionKey,
  type ExperienceItem,
  type Project,
  type SkillGroup,
  type SocialLink,
  type Stat,
} from '@portfolio/shared';
import type { z } from 'zod';
import type { ListItem } from './api/queries';
import type { Field, FieldGroup } from './lib/form';

/** How a row is shown in a list. */
export interface ItemSummary {
  title: string;
  subtitle?: string | null;
  tags?: string[];
  badge?: string | null;
  /** A colour chip, e.g. a project's accent. */
  swatch?: string | null;
}

/** Everything the dashboard needs to list and edit one collection. */
export interface CollectionConfig<T extends ListItem = ListItem> {
  key: CollectionKey;
  /** Dashboard route, e.g. `/projects`. */
  route: string;
  /** API path under /api. */
  apiPath: string;
  title: string;
  singular: string;
  description: string;
  schema: z.ZodType;
  fields: Field[];
  summarize(item: T): ItemSummary;
}

const defineCollection = <T extends ListItem>(config: CollectionConfig<T>) => config;

const iconHint = 'Any Material icon name — the Flutter app maps it to an IconData.';

export const socialsConfig = defineCollection<SocialLink>({
  key: 'socials',
  route: 'socials',
  apiPath: collections.socials.path,
  title: 'Social links',
  singular: 'link',
  description: 'Shown in the hero, the contact section and the footer.',
  schema: collections.socials.input,
  fields: [
    { name: 'label', label: 'Label', kind: 'text', required: true, placeholder: 'GitHub' },
    { name: 'icon', label: 'Icon', kind: 'icon', required: true, hint: iconHint },
    {
      name: 'url',
      label: 'Link',
      kind: 'url',
      required: true,
      placeholder: 'https://github.com/you',
      hint: 'https://, mailto: or tel:',
    },
  ],
  summarize: (link) => ({ title: link.label, subtitle: link.url, tags: [link.icon] }),
});

export const statsConfig = defineCollection<Stat>({
  key: 'stats',
  route: 'stats',
  apiPath: collections.stats.path,
  title: 'Stats',
  singular: 'stat',
  description: 'The headline numbers in the hero strip.',
  schema: collections.stats.input,
  fields: [
    { name: 'value', label: 'Value', kind: 'text', required: true, placeholder: '5+' },
    {
      name: 'label',
      label: 'Label',
      kind: 'text',
      required: true,
      placeholder: 'Years with Flutter',
    },
  ],
  summarize: (stat) => ({ title: stat.value, subtitle: stat.label }),
});

export const skillsConfig = defineCollection<SkillGroup>({
  key: 'skillGroups',
  route: 'skills',
  apiPath: collections.skillGroups.path,
  title: 'Skills',
  singular: 'skill group',
  description: 'Each group renders as one card in the skills section.',
  schema: collections.skillGroups.input,
  fields: [
    { name: 'title', label: 'Title', kind: 'text', required: true, placeholder: 'Languages' },
    { name: 'icon', label: 'Icon', kind: 'icon', required: true, hint: iconHint },
    { name: 'skills', label: 'Skills', kind: 'list', placeholder: 'Dart' },
  ],
  summarize: (group) => ({ title: group.title, subtitle: group.skills.join(' · ') }),
});

export const projectsConfig = defineCollection<Project>({
  key: 'projects',
  route: 'projects',
  apiPath: collections.projects.path,
  title: 'Projects',
  singular: 'project',
  description: 'Featured projects render as wide cards at the top of the grid.',
  schema: collections.projects.input,
  fields: [
    { name: 'title', label: 'Title', kind: 'text', required: true, placeholder: 'Habit Tracker' },
    {
      name: 'subtitle',
      label: 'Subtitle',
      kind: 'text',
      placeholder: 'iOS · Android · Web',
    },
    {
      name: 'summary',
      label: 'Summary',
      kind: 'textarea',
      required: true,
      hint: '1–3 sentences: the problem, what you built, the outcome.',
    },
    { name: 'tags', label: 'Tags', kind: 'list', placeholder: 'Flutter' },
    { name: 'liveUrl', label: 'Live link', kind: 'url', placeholder: 'https://' },
    { name: 'repoUrl', label: 'Repository', kind: 'url', placeholder: 'https://github.com/…' },
    { name: 'caseStudyUrl', label: 'Case study', kind: 'url', placeholder: 'https://' },
    {
      name: 'imageUrl',
      label: 'Image',
      kind: 'text',
      placeholder: 'https://… or assets/images/app.png',
      hint: 'Leave empty to use a generated gradient cover.',
    },
    { name: 'accent', label: 'Accent colour', kind: 'color' },
    {
      name: 'featured',
      label: 'Featured',
      kind: 'checkbox',
      hint: 'Show as a wide card at the top.',
    },
  ],
  summarize: (project) => ({
    title: project.title,
    subtitle: project.subtitle ?? project.summary,
    tags: project.tags,
    badge: project.featured ? 'Featured' : null,
    swatch: project.accent,
  }),
});

export const experienceConfig = defineCollection<ExperienceItem>({
  key: 'experience',
  route: 'experience',
  apiPath: collections.experience.path,
  title: 'Experience',
  singular: 'role',
  description: 'The timeline, newest first.',
  schema: collections.experience.input,
  fields: [
    {
      name: 'role',
      label: 'Role',
      kind: 'text',
      required: true,
      placeholder: 'Senior Flutter Developer',
    },
    { name: 'company', label: 'Company', kind: 'text', required: true, placeholder: 'Acme' },
    {
      name: 'period',
      label: 'Period',
      kind: 'text',
      required: true,
      placeholder: 'Jan 2024 — Present',
    },
    { name: 'location', label: 'Location', kind: 'text', placeholder: 'Remote' },
    {
      name: 'highlights',
      label: 'Highlights',
      kind: 'paragraphs',
      hint: 'Lead with impact, not responsibilities.',
    },
    {
      name: 'current',
      label: 'Current role',
      kind: 'checkbox',
      hint: 'Adds a “Now” badge on the timeline.',
    },
  ],
  summarize: (item) => ({
    title: `${item.role} · ${item.company}`,
    subtitle: [item.period, item.location].filter(Boolean).join(' · '),
    badge: item.current ? 'Current' : null,
  }),
});

/** In sidebar order. */
export const collectionConfigs: CollectionConfig[] = [
  socialsConfig,
  statsConfig,
  skillsConfig,
  projectsConfig,
  experienceConfig,
];

export const profileGroups: FieldGroup[] = [
  {
    title: 'Identity',
    description: 'The hero section.',
    fields: [
      { name: 'name', label: 'Name', kind: 'text', required: true },
      { name: 'role', label: 'Role', kind: 'text', required: true },
      { name: 'tagline', label: 'Tagline', kind: 'textarea', required: true },
      { name: 'location', label: 'Location', kind: 'text', required: true },
      { name: 'availability', label: 'Availability', kind: 'text', required: true },
      {
        name: 'initials',
        label: 'Initials',
        kind: 'text',
        required: true,
        hint: 'Shown when there is no avatar.',
      },
      {
        name: 'avatarUrl',
        label: 'Avatar',
        kind: 'text',
        placeholder: 'https://… or assets/images/avatar.jpg',
      },
    ],
  },
  {
    title: 'Contact details',
    fields: [
      { name: 'email', label: 'Email', kind: 'email', required: true },
      { name: 'phone', label: 'Phone', kind: 'text', placeholder: '+63 900 000 0000' },
      { name: 'resumeUrl', label: 'Résumé link', kind: 'url', required: true },
    ],
  },
  {
    title: 'About',
    fields: [
      { name: 'aboutParagraphs', label: 'Paragraphs', kind: 'paragraphs' },
      {
        name: 'highlights',
        label: 'Highlights',
        kind: 'list',
        hint: 'Short list shown next to the about copy.',
      },
    ],
  },
  {
    title: 'Contact section',
    fields: [
      { name: 'contactHeadline', label: 'Headline', kind: 'text', required: true },
      { name: 'contactBlurb', label: 'Blurb', kind: 'textarea', required: true },
      { name: 'footerNote', label: 'Footer note', kind: 'text', required: true },
    ],
  },
];
