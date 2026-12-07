import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { evidence, viewports } from './matrix'

for (const [width, height] of viewports) {
  test(
    'game navigation, active theme and page composition at ' + width,
    async ({ page }) => {
      const folder = evidence() + '/platform'
      await mkdir(folder, { recursive: true })
      await page.setViewportSize({ width, height })
      await page.goto('./')
      const turkish = [320, 430, 1024].includes(width)
      if (turkish) await page.getByRole('button', { name: 'Türkçe' }).click()
      const secondary = page.getByRole('navigation', {
        name: turkish ? 'Oyun sayfaları' : 'Game pages',
      })
      const primary = page.getByRole('navigation', {
        name: turkish ? 'Oyunlar' : 'Games',
      })
      const main = page.locator('main')
      await expect(main.locator('.game-entry')).toHaveCount(3)
      await expect(main.locator('form')).toHaveCount(0)
      async function capture(name: string) {
        await expect(main.locator('h1').first()).toBeVisible()
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(
            Array.from(
              document.querySelectorAll<HTMLImageElement>(
                'header img, .game-entry img, .feature-frame img',
              ),
              (image) => image.decode(),
            ),
          )
        })
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width)
        await page.screenshot({
          path: folder + '/' + name + '-' + width + '.png',
        })
      }
      await capture('selection')
      for (const game of ['cs2', 'valorant', 'league']) {
        await primary.locator('a[href="#/' + game + '"]').click()
        await expect(page.locator('html')).toHaveAttribute('data-game', game)
        await expect(primary.locator('[aria-current]')).toHaveAttribute(
          'href',
          '#/' + game,
        )
        for (const [suffix, label] of [
          ['', turkish ? 'Ana Sayfa' : 'Home'],
          ['/maps', turkish ? 'Haritalar' : 'Maps'],
          ['/matches', turkish ? 'Maç Merkezi' : 'Match Center'],
        ]) {
          await secondary
            .getByRole('link', { name: label, exact: true })
            .click()
          await expect(secondary.locator('[aria-current]')).toHaveText(label)
          await expect(page).toHaveURL(new RegExp('#/' + game + suffix + '$'))
          await capture(game + (suffix.replace('/', '-') || '-home'))
        }
      }
      await page.locator('footer a[href="#/legal"]').click()
      await expect(page.locator('html')).toHaveAttribute('data-game', 'neutral')
      await page.reload()
      await expect(main.locator('.legal')).toBeVisible()
      await page.goBack()
      await expect(main.locator('.league-records')).toBeVisible()
      await page.goForward()
      await expect(main.locator('.legal')).toBeVisible()
      await page.locator('.wordmark').click()
      await expect(main.locator('.game-entry')).toHaveCount(3)
    },
  )
}
test('legacy routes and independent game records survive navigation', async ({
  page,
}) => {
  await page.goto('./#library')
  await expect(page).toHaveURL(/#\/cs2$/)
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  await page.goto('./#league')
  await page.getByLabel('Enter team name').nth(0).fill('League North')
  await page.getByLabel('Enter team name').nth(1).fill('League South')
  await page.getByRole('button', { name: 'Start League series' }).click()
  await page.goto('./#/league/matches')
  await expect(page.locator('main')).toContainText(
    'League North / League South',
  )
  await expect(page.locator('main')).not.toContainText('SAS')
  await page.goto('./#center')
  await expect(page.locator('main')).toContainText('SAS')
  await expect(page.locator('main')).not.toContainText('League North')
  await page.goto('./#/valorant/matches')
  await expect(page.locator('main')).not.toContainText(/League North|SAS/)
  await page.goto('./#not-a-page')
  await page.getByRole('link', { name: 'Choose a game', exact: true }).click()
  await expect(page.locator('.game-grid')).toBeVisible()
})

test('historic League sheet belongs to the League Match Center', async ({
  page,
}) => {
  await page.goto('./')
  await page.evaluate(() =>
    localStorage.setItem(
      'macallan.sheet.v1',
      JSON.stringify({
        version: 1,
        game: 'lol',
        format: 'BO1',
        teamA: 'Historic North',
        teamB: 'Historic South',
        side: 'blue',
        pickOrder: 'first',
        firstSelection: null,
      }),
    ),
  )
  await page.reload()
  await page.goto('./#legacy-sheet')
  await expect(page).toHaveURL(/#\/league\/legacy-sheet$/)
  await expect(page.locator('main')).toContainText('Historic North')
  await page.goto('./#/cs2/matches')
  await expect(page.locator('a[href*="legacy-sheet"]')).toHaveCount(0)
  await page.goto('./#/league/matches')
  await page.locator('a[href="#/league/legacy-sheet"]').click()
  await expect(page.locator('main')).toContainText('Historic South')
})
