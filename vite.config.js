import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),       // React FIRST
    tailwindcss(), // Tailwind SECOND
  ],
  server: {
    // Screenshot/QA tooling writes browser profiles and reports inside the repo;
    // watching them makes the dev server reload constantly.
    watch: {
      ignored: ['**/.taste-skill/**', '**/.agent-out/**', '**/.impeccable/**', '**/dist/**'],
    },
  },
})
