import { test, expect, type Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { evidence, viewports } from './matrix'
const root = () => evidence() + ''
const league = 'macallan.league.workspace.v1',
  cs = 'macallan.cs2.workspace.v2'
async function capture(page: Page, file: string) {
  await mkdir(root(), { recursive: true })
  await page.evaluate(() => document.fonts.ready)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
  await page.screenshot({ path: root() + '/' + file + '.png', fullPage: true })
}
async function teams(page: Page) {
  await page.goto('./#league')
  await page.getByLabel('Enter team name').nth(0).fill('Aurora')
  await page.getByLabel('Enter team name').nth(1).fill('Ember')
}
async function win(page: Page, name: string) {
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: name + ' won', exact: true }).click()
}
for (const [width, height] of viewports)
  test(
    'League independent BO3, restore, archive and export at ' + width,
    async ({ page, context, browserName }) => {
      await page.setViewportSize({ width, height })
      await page.goto('./')
      await page
        .locator('main')
        .getByRole('link', { name: /League of Legends/ })
        .click()
      await expect(
        page.getByRole('heading', { name: 'Set up a League series' }),
      ).toBeVisible()
      await teams(page)
      await capture(page, 'setup-' + width)
      await page
        .getByLabel('Rules to use')
        .selectOption('lec-2026-regular-v3.1')
      await expect(page.getByLabel('Series format')).toBeDisabled()
      await page.getByRole('button', { name: 'Start League series' }).click()
      await page.getByRole('button', { name: 'Aurora', exact: true }).click()
      await page.getByRole('button', { name: 'Red Side', exact: true }).click()
      await page.reload()
      await expect(
        page.getByRole('heading', { name: 'Ember chooses' }),
      ).toBeVisible()
      await capture(page, 'arena-' + width)
      await page
        .getByRole('button', { name: 'Second Pick', exact: true })
        .click()
      await win(page, 'Aurora')
      await expect(
        page.getByRole('heading', { name: 'Ember chooses' }),
      ).toBeVisible()
      await page
        .getByRole('button', { name: 'First Pick', exact: true })
        .click()
      await page.getByRole('button', { name: 'Blue Side', exact: true }).click()
      await win(page, 'Aurora')
      await expect(
        page.getByRole('heading', { name: 'Series complete' }),
      ).toBeVisible()
      await expect(page.locator('.league-games li')).toHaveCount(2)
      await capture(page, 'result-' + width)
      if (width === 1440) {
        if (browserName === 'chromium') {
          await context.grantPermissions(['clipboard-read', 'clipboard-write'])
          await page.getByRole('button', { name: 'Copy text' }).click()
          expect(
            await page.evaluate(() => navigator.clipboard.readText()),
          ).toContain('First Selection · Ember')
        }
        for (const [label, file] of [
          ['Export JSON', 'series.json'],
          ['Download PNG', 'series.png'],
        ]) {
          const download = page.waitForEvent('download')
          await page.getByRole('button', { name: label }).click()
          await (await download).saveAs(root() + '/' + file)
        }
        const json = JSON.parse(await readFile(root() + '/series.json', 'utf8'))
        expect(json.score).toEqual({ A: 2, B: 0 })
        expect(json.assignments[0]).toMatchObject({
          red: 'A',
          first: 'A',
          second: 'B',
          winner: 'A',
        })
        const png = await readFile(root() + '/series.png')
        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
          1920, 1080,
        ])
        await page.emulateMedia({ media: 'print' })
        await expect(page.getByText('PNG ready to share.')).toBeHidden()
        if (browserName === 'chromium')
          await page.pdf({ path: root() + '/series.pdf' })
        await page.emulateMedia({ media: 'screen' })
      }
      await page
        .getByRole('button', { name: 'Archive completed series' })
        .click()
      await page.getByRole('link', { name: 'Aurora / Ember' }).click()
      await page.reload()
      await expect(page.locator('.league-winner')).toContainText('Aurora')
      await expect(
        page.getByRole('button', { name: 'Undo', exact: true }),
      ).toHaveCount(0)
    },
  )
test('Worlds BO5 toss and completed correction preserve active CS2 session and profiles', async ({
  page,
}) => {
  await page.goto('./#setup/cs2')
  await page.getByLabel('Entrant 1 · Team name').fill('CS North')
  await page.getByLabel('Entrant 2 · Team name').fill('CS South')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: 'Flip coin' }).click()
  const before = await page.evaluate((k) => localStorage.getItem(k), cs)
  await teams(page)
  await page
    .getByText('Team identity and saved profiles', { exact: true })
    .first()
    .click()
  await page.getByLabel('Team tag').first().fill('AUR')
  await page
    .getByLabel('Upload logo')
    .first()
    .setInputFiles('public/maps/thumbs/de_nuke.webp')
  await expect(page.locator('.league-name img')).toHaveCount(1)
  await page
    .getByRole('button', { name: 'Save or update profile' })
    .first()
    .click()
  await page.getByRole('button', { name: 'Swap teams' }).click()
  await page
    .getByLabel('Local team profiles')
    .first()
    .selectOption({ label: 'Aurora' })
  await page.getByLabel('Enter team name').last().fill('Ember')
  await page.getByLabel('Rules to use').selectOption('worlds-2026-sf-final-v1')
  await page.getByRole('button', { name: 'Start League series' }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Flip coin' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Flip coin' })).toHaveCount(0)
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'First Pick', exact: true }).click()
    await page.getByRole('button', { name: 'Red Side', exact: true }).click()
    await win(page, 'Ember')
  }
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await win(page, 'Aurora')
  await page.getByRole('button', { name: 'Blue Side', exact: true }).click()
  await page.getByRole('button', { name: 'Second Pick', exact: true }).click()
  await win(page, 'Ember')
  await expect(page.locator('.league-score')).toContainText('3')
  expect(await page.evaluate((k) => localStorage.getItem(k), cs)).toBe(before)
  const series = await page.evaluate((k) => localStorage.getItem(k), league)
  await page.goto('./#match')
  await expect(page.locator('.order-board')).toBeVisible()
  expect(await page.evaluate((k) => localStorage.getItem(k), league)).toBe(
    series,
  )
})
test('custom seeded BO1 couples blue and first; Turkish selections persist', async ({
  page,
}) => {
  await teams(page)
  await page.getByLabel('Series format').selectOption('BO1')
  await page.getByLabel('Who chooses first in Game 1?').selectOption('seed')
  await page.getByLabel('Map side and pick order').selectOption('coupled')
  await page.getByRole('button', { name: 'Start League series' }).click()
  await expect(
    page.getByRole('button', { name: 'First Pick', exact: true }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'Red Side', exact: true }).click()
  await expect(page.locator('.league-games .side-blue')).toContainText(
    'Ember / First Pick',
  )
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await page.reload()
  await expect(page.locator('.league-games .side-blue')).toContainText(
    'Mavi Taraf',
  )
  await capture(page, 'planned-tr')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Ember kazandı' }).click()
  await expect(page.locator('.league-winner')).toContainText('Ember')
})
test('separate editor tabs can update different games while preserving both histories', async ({
  page,
  context,
}) => {
  await teams(page)
  await page.getByRole('button', { name: 'Start League series' }).click()
  const second = await context.newPage()
  await second.goto('./#setup/cs2')
  await second.getByLabel('Entrant 1 · Team name').fill('CS First')
  await second.getByLabel('Entrant 2 · Team name').fill('CS Second')
  await second.getByRole('button', { name: 'Start with this pool' }).click()
  await second.getByRole('button', { name: 'Flip coin' }).click()
  const saved = await second.evaluate((k) => localStorage.getItem(k), cs)
  await page.getByRole('button', { name: 'Aurora', exact: true }).click()
  await page.getByRole('button', { name: 'First Pick', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Ember chooses' }),
  ).toBeVisible()
  expect(await second.evaluate((k) => localStorage.getItem(k), cs)).toBe(saved)
})
