import { defineConfig } from '@playwright/test'

const preview = process.env.PREVIEW_BASE
if (preview && !/^\/(?:[\w.-]+\/)*$/.test(preview)) {
  throw new Error('PREVIEW_BASE must be a path such as / or /edunova/')
}
const baseURL = preview ? `http://127.0.0.1:4173${preview}` : 'http://127.0.0.1:5174/'

export default defineConfig({
  testDir: 'e2e',
  workers: 2,
  // A slow CI runner can miss a short wait once; a retried pass is still reported as flaky.
  retries: process.env.CI ? 1 : 0,
  use: { baseURL, viewport: { width: 1200, height: 900 } },
  webServer: {
    command: preview
      ? `npm run preview -- --host 127.0.0.1 --strictPort --bypass-lock --base=${preview}`
      : 'npm run dev -- --port 5174 --host 127.0.0.1 --strictPort --bypass-lock',
    url: baseURL,
    reuseExistingServer: !process.env.CI && !preview,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'touch', use: { browserName: 'chromium', hasTouch: true } },
  ],
})
