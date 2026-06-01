import { defineConfig } from 'vitest/config'
import { fileURLToPath, URL } from 'node:url'

// Konfigurace testů (Vitest). Testujeme hlavně čisté jádro v /src/core,
// takže stačí běhové prostředí "node" (žádný prohlížeč / DOM).
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
