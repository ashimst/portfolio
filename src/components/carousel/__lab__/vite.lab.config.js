// Dev-only: serves carousel-lab.html without HMR or file watching, so other
// edits and browser profiles in the repo never reload the page mid-shot.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  root: fileURLToPath(new URL('../../../../', import.meta.url)),
  plugins: [react(), tailwindcss()],
  server: { hmr: false, watch: { ignored: ['**/*'] } },
});
