import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Deploy-time base (e.g. /edunova/ on GitHub Pages) can be overridden via VITE_BASE.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || '/',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
