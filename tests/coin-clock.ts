import type { Page } from '@playwright/test'

export async function pauseBeforeToss(page: Page) {
  // No toss is active yet. Leave enough virtual-time headroom for the browser
  // to handle the pause command under load. pauseAt jumps there immediately.
  const now = await page.evaluate(() => Date.now())
  await page.clock.pauseAt(now + 120_000)
}
