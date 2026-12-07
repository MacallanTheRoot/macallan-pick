import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/macallan-pick/' : '/',
  build: { license: { fileName: 'licenses/dependencies.md' } },
  plugins: [react(), tailwind()],
  test: { include: ['src/**/*.test.ts'] },
}))
