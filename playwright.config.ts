import { defineConfig } from '@playwright/test'

const ci = !!process.env.CI
const port = Number(process.env.PLAYWRIGHT_PREVIEW_PORT ?? 4173)
const baseURL = 'http://localhost:' + port + '/macallan-pick/'

export default defineConfig({
  testDir: './tests',
  outputDir: 'artifacts/test-results',
  reporter: ci
    ? [['line'], ['json', { outputFile: 'artifacts/playwright-report/results.json' }]]
    : 'list',
  use: {
    baseURL,
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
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
  workers: ci ? 2 : 4,
  webServer: {
    command: 'npm run preview -- --host localhost --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: !ci,
  },
})
