import { expect, test, type Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { viewports } from './matrix'

const root = './#/league'
const storage = 'macallan.league.workspace.v1'
const live = (page: Page) => page.locator('.champ-arena')
const tiles = (page: Page) => live(page).locator('.champ-tile:not(:disabled)')
const workspace = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), storage)

async function selectStartingOrder(page: Page) {
  await page.getByRole('button', { name: 'Demacia', exact: true }).click()
  await page.getByRole('button', { name: 'Red Side', exact: true }).click()
  await page.getByRole('button', { name: 'Second Pick', exact: true }).click()
  await expect(page).toHaveURL(/#\/league\/draft$/)
  await expect(live(page).locator('.champ-turn h2')).toHaveText('Demacia · Ban')
}
async function addLock(page: Page, turkish = false) {
  if (!await tiles(page).count()) await live(page).getByRole('button', { name: turkish ? 'Sonraki' : 'Next', exact: true }).click()
  const tile = tiles(page).first()
  await tile.click()
  const name = (await tile.getAttribute('aria-label'))!
  await live(page).getByRole('button', { name: turkish ? 'Şampiyonu kilitle' : 'Lock champion' }).click()
  return name
}
async function images(page: Page) {
  const count = await page.locator('main img.champ-portrait:visible').evaluateAll(async (nodes) => {
    const images = nodes as HTMLImageElement[]
    for (const img of images) img.loading = 'eager'
    await Promise.all(images.map((img) => img.decode()))
    return images.every((img) => img.naturalWidth === img.naturalHeight && img.naturalWidth >= 64 &&
      new URL(img.src).pathname.startsWith('/macallan-pick/assets/')) ? images.length : 0
  })
  expect(count).toBeGreaterThan(0)
}
async function snap(page: Page, directory: string, name: string) {
  await mkdir(directory, { recursive: true })
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
  await page.screenshot({ path: directory + '/' + name + '.png', fullPage: true, animations: 'disabled' })
}
async function recordWin(page: Page, team: string) {
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: team + ' won', exact: true }).click()
}
async function downloadPNG(page: Page, label: string, path: string) {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: label, exact: true }).click()
  const file = await event
  await file.saveAs(path)
  const png = await readFile(path)
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1920, 1080])
  expect(png.length).toBeGreaterThan(35000)
}

for (const [width, height] of viewports.filter(([width]) => [320, 390, 768, 1440].includes(width))) {
  test.describe('League draft at ' + width, () => {
    test.use({ viewport: { width, height } })
    test('visual workflow and tournament graphic', async ({ page, context }, info) => {
      test.setTimeout(100_000)
      const dir = 'artifacts/league-completion/' + info.project.name + '/' + width
      const tr = width === 320 || width === 768
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto(root)
      if (tr) await page.getByRole('button', { name: 'Türkçe' }).click()
      await expect(page.locator('.league-entrance')).toBeVisible()
      await snap(page, dir, 'home')
      await page.goto(root + '/quick')
      await expect(page.getByRole('button', { name: tr ? 'League serisini başlat' : 'Start League series' })).toBeVisible()
      await snap(page, dir, 'quick-selection')
      await page.goto(root + '/champions')
      await expect(page.locator('.champ-tile')).toHaveCount(30)
      await images(page)
      await snap(page, dir, 'champion-library')
      await page.goto(root + '/tournament')
      await page.getByLabel(tr ? 'Turnuva adı' : 'Tournament name', { exact: true }).fill('Macallan Invitational')
      await page.getByLabel(tr ? 'Seri formatı' : 'Series format').selectOption('BO1')
      await snap(page, dir, 'tournament-setup')
      await page.getByRole('button', { name: tr ? 'Turnuva serisini başlat' : 'Start tournament series' }).click()
      await page.getByRole('button', { name: 'Demacia', exact: true }).click()
      await snap(page, dir, 'first-selection')
      if (tr) await page.getByRole('button', { name: 'English' }).click()
      await page.getByRole('button', { name: 'Red Side', exact: true }).click()
      await page.getByRole('button', { name: 'Second Pick', exact: true }).click()
      if (tr) await page.getByRole('button', { name: 'Türkçe' }).click()
      await expect(live(page).locator('.champ-turn h2')).toHaveText(tr ? 'Demacia · Yasakla' : 'Demacia · Ban')
      await images(page)
      await snap(page, dir, 'standard-draft')
      await tiles(page).first().click()
      await snap(page, dir, 'draft-interaction')
      await live(page).getByRole('button', { name: tr ? 'Şampiyonu kilitle' : 'Lock champion' }).click()
      const stream = await context.newPage()
      await stream.goto(root + '/broadcast')
      await expect(stream.locator('.champ-broadcast .champ-bans img')).toHaveCount(1)
      await snap(stream, dir, 'broadcast')
      for (let i = 0; i < 19; i++) await addLock(page, tr)
      await expect(stream.locator('.champ-broadcast .champ-picks img')).toHaveCount(10)
      await stream.close()
      await page.getByRole('link', { name: tr ? 'Seriye dön' : 'Return to series', exact: true }).first().click()
      await page.locator('.champ-game-review > summary').click()
      await expect(page.locator('.champ-recap .champ-picks img')).toHaveCount(10)
      await images(page)
      await snap(page, dir, 'draft-summary')
      await downloadPNG(page, tr ? '1. oyun PNG' : 'Game 1 PNG', dir + '/game-graphic.png')
      if (tr) await page.getByRole('button', { name: 'English' }).click()
      await recordWin(page, 'Demacia')
      await expect(page.locator('.league-winner')).toContainText('Demacia')
      await snap(page, dir, 'game-progression')
      expect(errors).toEqual([])
    })
  })
}

test('hard Fearless locks survive reload, timer expiry, broadcasting and controlled correction', async ({ page, browser }, info) => {
  test.setTimeout(110_000)
  const dir = 'artifacts/league-completion/' + info.project.name + '/fearless'
  await page.clock.install({ time: new Date('2026-12-07T11:00:00Z') })
  await page.goto('./#/cs2')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  await page.goto('./#/valorant/quick')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  const others = () => page.evaluate(() => ['macallan.cs2.workspace.v2', 'macallan.valorant.workspace.v1'].map((key) => localStorage.getItem(key)))
  const before = await others()
  expect(before.every(Boolean)).toBe(true)
  await page.goto(root + '/tournament')
  await page.getByLabel('Rules to use').selectOption('lec-2026-regular-v3.1')
  await expect(page.getByLabel('Draft mode')).toHaveValue('fearless')
  await expect(page.getByLabel('Draft mode')).toBeDisabled()
  await page.locator('.champ-setup details').first().locator('summary').click()
  await page.getByRole('button', { name: 'Aatrox', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Aatrox', exact: true })).toHaveAttribute('aria-description', 'Disabled by organizer')
  await page.locator('.champ-setup details').last().locator('summary').click()
  await page.getByLabel('Draft timer').selectOption('custom')
  await page.locator('.champ-setup input[type=number]').fill('5')
  await page.getByRole('button', { name: 'Start tournament series' }).click()
  await selectStartingOrder(page)
  await expect(page.getByRole('timer')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Aatrox', exact: true })).toBeDisabled()
  await page.clock.fastForward(6000)
  await expect.poll(async () => (await workspace(page)).active.clock.phase).toBe('expired')
  expect((await workspace(page)).active.events.filter((e: {kind: string}) => e.kind === 'draft')).toHaveLength(0)
  const ban = await addLock(page)
  await page.reload()
  await expect(live(page).locator('.champ-bans img')).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(live(page).locator('.champ-bans img')).toHaveCount(0)
  expect(await addLock(page)).toBe(ban)
  let earlyPick = ''
  for (let i = 1; i < 20; i++) {
    const name = await addLock(page)
    if (i === 6) earlyPick = name
  }
  await page.getByRole('link', { name: 'Return to series', exact: true }).first().click()
  await recordWin(page, 'Demacia')
  await expect(page.getByRole('heading', { name: 'Noxus chooses' })).toBeVisible()
  await page.getByRole('button', { name: 'First Pick', exact: true }).click()
  await page.getByRole('button', { name: 'Blue Side', exact: true }).click()
  await expect(live(page).locator('.champ-turn h2')).toHaveText('Noxus · Ban')
  await expect(page.getByRole('button', { name: earlyPick, exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: ban, exact: true })).toBeEnabled()
  await page.locator('.champ-restrictions').first().locator('summary').click()
  await expect(page.locator('.champ-restrictions').first()).toContainText('Game 1 · Demacia')
  await images(page)
  await snap(page, dir, 'fearless-draft')
  await addLock(page)
  await page.goto('./#/valorant')
  await page.goto(root + '/draft')
  await expect(live(page).locator('.champ-bans img')).toHaveCount(1)
  expect(await others()).toEqual(before)
  await page.getByRole('link', { name: 'Return to series', exact: true }).first().click()
  await page.locator('.champ-game-review > summary').click()
  await downloadPNG(page, 'Series draft PNG', dir + '/series-graphic.png')
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click()
  const downloaded = await (await event).path()
  const payload = JSON.parse(await readFile(downloaded, 'utf8'))
  expect(payload.series.config.drafting).toMatchObject({ patch: '16.23.1', mode: 'fearless', timer: 5, disabled: ['266'] })
  await page.getByRole('button', { name: 'Share read-only series' }).click()
  const url = await page.getByLabel('Read-only series link').inputValue()
  const reader = await browser.newPage()
  await reader.goto(url)
  await expect(reader.getByRole('heading', { name: 'Shared League series' })).toBeVisible()
  await expect(reader.locator('.champ-game-review')).toHaveCount(1)
  await expect(reader.getByRole('button', { name: 'Reopen draft' })).toHaveCount(0)
  await reader.goto(new URL(root + '/matches', url).href)
  await reader.getByLabel('Import League JSON').setInputFiles({
    name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...payload, game: 'cs2' })),
  })
  await expect(reader.getByRole('alert')).toContainText('valid Macallan Pick League file')
  await reader.getByLabel('Import League JSON').setInputFiles(downloaded)
  await expect(reader).toHaveURL(/#\/league\/match$/)
  await expect.poll(async () => (await workspace(reader)).active.id).toBe(payload.series.id)
  await reader.close()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Reopen draft' }).click()
  await expect(page).toHaveURL(/#\/league\/draft$/)
  await expect(live(page).locator('.champ-progress')).toContainText('19 / 20')
  expect((await workspace(page)).active.events.some((e: {kind: string}) => e.kind === 'win')).toBe(false)
})

test('champion library aliases, local titles, image bytes and accessible controls', async ({ page }) => {
  await page.goto(root + '/champions')
  await expect(page.locator('.champ-tile')).toHaveCount(30)
  await page.getByRole('searchbox', { name: 'Search champions' }).fill('monkey king')
  await expect(page.locator('.champ-tile strong')).toHaveText('Wukong')
  await images(page)
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await expect(page.getByRole('heading', { name: 'Şampiyon kütüphanesi' })).toBeVisible()
  await expect(page.locator('.champ-tile small').first()).toHaveText('Maymun Kral')
  const result = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(result.violations).toEqual([])
})
