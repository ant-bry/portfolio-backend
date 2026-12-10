import type {
  ExperienceInput,
  ProfileInput,
  ProjectInput,
  SkillGroupInput,
  SocialLinkInput,
  StatInput,
} from '@portfolio/shared';

/*
 * Initial content, ported from the Flutter app's
 * lib/features/portfolio/data/sources/portfolio_config.dart.
 *
 * It's written to an empty database on first boot. After that the database is
 * the source of truth — edit content in the admin dashboard, not here.
 */

export const seedProfile: ProfileInput = {
  name: 'Anthony Bryan Pagarigan',
  role: 'Flutter Developer',
  tagline:
    'I build fast, accessible cross-platform apps from a single Dart codebase — iOS, Android, web and desktop.',
  location: 'Manila, Philippines',
  availability: 'Open to new projects',
  initials: 'YN',
  avatarUrl: null,
  email: 'you@example.com',
  phone: null,
  resumeUrl: 'https://example.com/resume.pdf',
  aboutParagraphs: [
    "I'm a Flutter developer who cares about the details users feel: cold start time, jank-free scrolling, and interfaces that behave the same on a budget Android phone as on a MacBook.",
    'Most of my work is product engineering — turning a rough spec into a shipped app: architecture, state management, CI/CD, store releases, and the unglamorous work of keeping a codebase healthy after v1.',
    'Outside of client work I write about Dart internals, maintain a couple of open-source packages, and mentor developers making the jump to Flutter.',
  ],
  highlights: [
    'Clean Architecture + Riverpod / Bloc',
    'Melos monorepos & federated plugins',
    'Golden tests and >80% coverage',
    'Fastlane + GitHub Actions release pipelines',
  ],
  contactHeadline: "Let's build something",
  contactBlurb:
    "I'm currently taking on new Flutter work — product builds, rescues, and performance audits. Tell me what you're making and I'll reply within a day.",
  footerNote: 'Built with Flutter.',
};

export const seedSocials: SocialLinkInput[] = [
  { label: 'GitHub', icon: 'code_rounded', url: 'https://github.com/yourhandle' },
  {
    label: 'LinkedIn',
    icon: 'business_center_outlined',
    url: 'https://linkedin.com/in/yourhandle',
  },
  {
    label: 'pub.dev',
    icon: 'inventory_2_outlined',
    url: 'https://pub.dev/publishers/example.com/packages',
  },
  { label: 'Email', icon: 'alternate_email_rounded', url: 'mailto:you@example.com' },
];

export const seedStats: StatInput[] = [
  { value: '5+', label: 'Years with Flutter' },
  { value: '14', label: 'Apps shipped' },
  { value: '4.8★', label: 'Avg. store rating' },
  { value: '3', label: 'Pub packages' },
];

export const seedSkillGroups: SkillGroupInput[] = [
  {
    title: 'Languages',
    icon: 'terminal_rounded',
    skills: ['Dart', 'Kotlin', 'Swift', 'TypeScript', 'SQL'],
  },
  {
    title: 'Flutter',
    icon: 'flutter_dash_rounded',
    skills: [
      'Riverpod',
      'Bloc',
      'go_router',
      'Custom painters',
      'Animations',
      'Platform channels',
      'Impeller',
    ],
  },
  {
    title: 'Backend & data',
    icon: 'cloud_outlined',
    skills: ['Firebase', 'Supabase', 'REST', 'GraphQL', 'Drift', 'Isar'],
  },
  {
    title: 'Quality',
    icon: 'verified_outlined',
    skills: ['Unit & widget tests', 'Golden tests', 'Integration tests', 'Sentry', 'Accessibility'],
  },
  {
    title: 'Delivery',
    icon: 'rocket_launch_outlined',
    skills: ['GitHub Actions', 'Fastlane', 'Codemagic', 'App Store / Play Console', 'Shorebird'],
  },
  {
    title: 'Design',
    icon: 'design_services_outlined',
    skills: ['Figma', 'Material 3', 'Design tokens', 'Motion design'],
  },
];

export const seedProjects: ProjectInput[] = [
  {
    title: 'Northwind Field',
    subtitle: 'iOS · Android · offline-first',
    summary:
      'Field-service app for 400+ technicians. Offline-first sync layer built on Drift with conflict resolution, cutting failed job submissions by 92%.',
    tags: ['Flutter', 'Riverpod', 'Drift', 'Background sync'],
    liveUrl: 'https://example.com',
    repoUrl: 'https://github.com/yourhandle/project',
    featured: true,
    accent: '#5B6CFF',
  },
  {
    title: 'Cadence',
    subtitle: 'Habit tracking · 60fps charts',
    summary:
      'A habit tracker with hand-rolled CustomPainter charts that stay at 60fps on low-end devices. 30k downloads, 4.8★ on both stores.',
    tags: ['Flutter', 'CustomPainter', 'Isar', 'Widgets/Complications'],
    liveUrl: 'https://example.com',
    featured: true,
    accent: '#22D3EE',
  },
  {
    title: 'flutter_snap_scroll',
    subtitle: 'Open-source package',
    summary:
      'A physics-accurate snapping scroll package with 100% test coverage and golden tests across three platforms.',
    tags: ['Dart', 'Package', 'Testing'],
    repoUrl: 'https://github.com/yourhandle/package',
    accent: '#34D399',
  },
  {
    title: 'Mercado POS',
    subtitle: 'Android · Windows',
    summary:
      'Point-of-sale for a regional grocery chain. Bluetooth printer and barcode scanner integration through custom platform channels.',
    tags: ['Flutter', 'Platform channels', 'Bloc', 'Desktop'],
    accent: '#F59E0B',
  },
  {
    title: 'Atlas Design System',
    subtitle: 'Internal component library',
    summary:
      'A themeable Material 3 component library shared by four apps, published to a private pub server and documented with Widgetbook.',
    tags: ['Melos', 'Design tokens', 'Widgetbook'],
    accent: '#EC4899',
  },
  {
    title: 'Tidepool',
    subtitle: 'Web · data visualisation',
    summary:
      'Flutter Web dashboard rendering 50k live data points with a custom canvas renderer and WASM-compiled aggregation.',
    tags: ['Flutter Web', 'WASM', 'Charts'],
    liveUrl: 'https://example.com',
    accent: '#8B5CF6',
  },
];

export const seedExperience: ExperienceInput[] = [
  {
    role: 'Senior Flutter Developer',
    company: 'Acme Studio',
    period: 'Jan 2024 — Present',
    location: 'Remote',
    current: true,
    highlights: [
      'Lead mobile engineer on a fintech app with 200k monthly users.',
      'Cut cold start from 3.1s to 1.2s by deferring plugin registration and trimming the initial widget tree.',
      'Introduced golden tests and a GitHub Actions pipeline; release cycle went from two weeks to two days.',
    ],
  },
  {
    role: 'Flutter Developer',
    company: 'Bluebird Labs',
    period: 'Mar 2021 — Dec 2023',
    location: 'Manila, PH',
    highlights: [
      'Shipped six client apps across health, logistics and retail.',
      'Migrated a legacy native Android app to Flutter without losing the existing user base.',
      'Mentored three juniors through their first production release.',
    ],
  },
  {
    role: 'Mobile Developer',
    company: 'Freelance',
    period: 'Jun 2019 — Feb 2021',
    highlights: [
      'Built MVPs for early-stage startups, from Figma to store listing.',
      'Wrote the first version of a package now used by 1.2k projects.',
    ],
  },
];
