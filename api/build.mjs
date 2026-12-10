// Bundles the API into dist/server.js.
//
// Third-party packages stay external and are installed in the production image
// with `npm ci --omit=dev`. Only @portfolio/shared (TypeScript source) is
// inlined, so the runtime image doesn't need the shared package at all.
import { readFile, rm } from 'node:fs/promises';
import { build } from 'esbuild';

const pkg = JSON.parse(await readFile(new URL('./package.json', import.meta.url), 'utf8'));

const external = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.devDependencies ?? {}),
].filter((name) => name !== '@portfolio/shared');

await rm('dist', { recursive: true, force: true });

await build({
  entryPoints: ['src/server.ts'],
  outdir: 'dist',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  sourcemap: true,
  external,
  logLevel: 'info',
});
