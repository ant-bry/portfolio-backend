import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// In development the dashboard runs on :5173 and forwards /api to the API on
// :3000, so the browser sees one origin and the session cookie just works.
// In production the API serves the built files itself (see api/src/app.ts).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
