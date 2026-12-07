import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  outputDir: 'artifacts/test-results',
  use: {
    baseURL: 'http://localhost:4173/macallan-pick/',
    headless: true,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: {
          executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
        },
      },
    },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  workers: 4,
  webServer: {
    command: 'npm run preview -- --host localhost --port 4173 --strictPort',
    url: 'http://localhost:4173/macallan-pick/',
    reuseExistingServer: !process.env.CI,
  },
})
