import { coinTiming } from '../src/features/coin/timing'
import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { viewports } from './matrix'

const key = 'macallan.valorant.workspace.v1'
const route = './#/valorant'
const activeTurn = (page: Page) => page.locator('.val-veto-map:not(:disabled)')
const sideButtons = (page: Page) => page.locator('.val-side-options button')
const snapshot = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), key)
const decide = async (page: Page, tr = false) => {
  const before = (await snapshot(page)).active.decisions.length
  const side = await sideButtons(page).count()
  await (side ? sideButtons(page) : activeTurn(page)).first().click()
  await page.getByRole('button', { name: tr ? 'Kararı onayla' : 'Confirm decision' }).click()
  await expect.poll(async () => (await snapshot(page)).active.decisions.length).toBe(before + 1)
}
async function chooseManual(page: Page, slot = 'A') {
  await page.getByLabel('Starting order').selectOption('manual')
  await page.getByLabel('First team').selectOption(slot)
}
async function chooseCoinFace(page: Page, value: number) {
  await page.evaluate((value) => {
    const original = crypto.getRandomValues.bind(crypto)
    Object.defineProperty(crypto, 'getRandomValues', {
      configurable: true,
      value: (array: Uint8Array<ArrayBuffer>) => {
        if (array instanceof Uint8Array && array.length === 1) {
          array[0] = 1 - value
          return array
        }
        return original(array)
      },
    })
  }, value)
}
async function images(page: Page) {
  const count = await page.locator('main img').evaluateAll(async (nodes) => {
    const photos = nodes.filter((node): node is HTMLImageElement => node instanceof HTMLImageElement)
    for (const photo of photos) photo.loading = 'eager'
    await Promise.all(photos.map((photo) => photo.decode()))
    return photos.filter((photo) => photo.naturalWidth > 0 && photo.naturalHeight > 0).length
  })
  expect(count).toBe(await page.locator('main img').count())
  await expect(page.locator('main .no-photo')).toHaveCount(0)
}

for (const [width, height] of viewports) {
  test.describe('VALORANT at ' + width, () => {
    test.use({ viewport: { width, height } })
    test('visual workflow', async ({ page, browserName, context }, info) => {
      test.setTimeout(65_000)
      const folder = 'artifacts/valorant-integration/' + info.project.name + '/' + width
      await mkdir(folder, { recursive: true })
      const tr = [320, 430, 768, 1024].includes(width)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      async function shot(name: string, surface: string) {
        await expect(page.locator(surface)).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        await images(page)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        await page.screenshot({ path: folder + '/' + name + '.png', fullPage: true, animations: 'disabled' })
      }
      await page.goto(route)
      if (tr) await page.getByRole('button', { name: 'Türkçe' }).click()
      await shot('home', '.val-home')
      await page.goto(route + '/maps')
      await expect(page.locator('.val-gallery > li')).toHaveCount(13)
      await shot('map-library', '.val-maps')
      await page.goto(route + '/quick')
      await shot('quick-pick', '.val-setup')
      await page.goto(route + '/setup')
      await page.getByLabel(tr ? 'Seri formatı' : 'Series format').selectOption('BO3')
      await page.getByLabel(tr ? 'Turnuva adı' : 'Tournament name', { exact: true }).fill('Macallan Invitational')
      await shot('tournament-setup', '.val-setup')
      await page.getByRole('button', { name: tr ? 'Yazı turaya geç' : 'Continue to coin toss' }).click()
      await expect(page).toHaveURL(/\/coin$/)
      await chooseCoinFace(page, width % 100 === 20 ? 0 : 1)
      await shot('coin-toss', '.val-order')
      await page.clock.install()
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
      await page.getByRole('button', { name: tr ? 'Yazı tura at' : 'Flip coin' }).click()
      await expect(page.locator('.mint')).toHaveClass(/spinning/)
      const face = width % 100 === 20 ? 'heads' : 'tails'
      expect((await snapshot(page)).active.coin).toBe(face)
      await expect(page.locator('.coin-stage')).not.toHaveAttribute('data-displayed-face', face)
      await page.clock.fastForward(coinTiming.reveal + 20)
      await expect(page.locator('.coin-stage')).toHaveAttribute('data-displayed-face', face)
      await page.clock.resume()
      await page.getByRole('link', { name: tr ? 'Vetoya geç' : 'Continue to veto' }).click()
      await shot('active-veto', '.val-veto')
      await decide(page, tr)
      await decide(page, tr)
      await decide(page, tr)
      await expect(page).toHaveURL(/\/side$/)
      await expect(sideButtons(page)).toHaveCount(2)
      await shot('starting-side', '.val-veto')
      const link = page.getByRole('link', { name: tr ? 'Yayın modu' : 'Broadcast mode' })
      await expect(link).toHaveAttribute('href', '#/valorant/broadcast')
      const broadcast = await context.newPage()
      await broadcast.goto(route + '/broadcast')
      await expect(broadcast.locator('.val-broadcast')).toBeVisible()
      expect(await broadcast.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await images(broadcast)
      await broadcast.screenshot({ path: folder + '/broadcast.png', fullPage: true, animations: 'disabled' })
      await decide(page, tr)
      await expect(broadcast.locator('.val-assignments')).toBeVisible()
      await broadcast.close()
      for (let i = 0; i < 5; i++) await decide(page, tr)
      await expect(page).toHaveURL(/\/result$/)
      await shot('match-summary', '.val-result')
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: tr ? 'PNG indir' : 'Download PNG' }).click()
      const filename = folder + '/exported-result.png'
      await (await download).saveAs(filename)
      const png = await readFile(filename)
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1920, 1080])
      expect(png.length).toBeGreaterThan(25000)
      expect(errors, browserName).toEqual([])
    })
  })
}

for (const [random, face, winner] of [[0, 'heads', 'Protocol'], [1, 'tails', 'Legion']] as const) {
  test('animated toss restores the ' + face + ' outcome without a second draw', async ({ page }) => {
    await page.goto(route + '/quick')
    await expect(page.getByLabel('Starting order')).toHaveValue('coin')
    await page.getByRole('button', { name: 'Continue to coin toss' }).click()
    await expect(page).toHaveURL(/\/coin$/)
    expect((await snapshot(page)).active).toMatchObject({ coin: null, roleA: null, decisions: [] })
    await chooseCoinFace(page, random)
    await page.clock.install({ time: new Date('2026-12-07T10:00:00Z') })
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
    await page.getByRole('button', { name: 'Flip coin' }).click()
    await expect(page.locator('.mint')).toHaveClass(/spinning/)
    expect((await snapshot(page)).active.coin).toBe(face)
    await expect(page.locator('.mint')).not.toHaveAttribute('data-face', face)
    await page.clock.fastForward(coinTiming.reveal + 20)
    await page.clock.resume()
    await expect(page.getByRole('status')).toContainText(winner + ' won the toss')
    await page.reload()
    await expect(page.getByRole('status')).toContainText(winner + ' won the toss')
    await expect(page.locator('.mint')).toHaveAttribute('data-face', face)
    await page.getByRole('link', { name: 'Continue to veto' }).click()
    await expect(page.locator('.val-turn h2')).toHaveText('VALORANT ' + winner)
    await expect(page.getByRole('timer')).toHaveCount(0)
  })
}

test('official Shanghai grand final applies the upper bracket double ban and role B decider', async ({ page }) => {
  await page.goto(route + '/setup')
  await page.getByLabel('Rules preset').selectOption('shanghaiGrandFinal')
  await expect(page.getByLabel('Series format')).toHaveValue('BO5')
  await expect(page.locator('.val-pool-names')).toContainText('Ascent')
  await expect(page.locator('.val-pool-names')).not.toContainText('Bind')
  await page.getByLabel('Upper-bracket entrant').selectOption('B')
  await expect(page.locator('.val-sequence li').nth(1)).toContainText('VALORANT Legion')
  await page.getByRole('button', { name: 'Start match' }).click()
  await page.getByRole('button', { name: 'Play as role B' }).click()
  for (let i = 0; i < 11; i++) await decide(page)
  await expect(page.locator('.val-series-maps > li')).toHaveCount(5)
  await expect(page.locator('.val-series-info').last()).toContainText('Decider')
  await expect(page.locator('.val-series-info').last().locator('dd').first()).toHaveText('VALORANT Legion')
  await page.getByRole('button', { name: 'Undo last decision' }).click()
  await expect(page).toHaveURL(/\/side$/)
  await expect(page.locator('.val-turn h2')).toHaveText('VALORANT Legion')
})

test('custom BO1, profiles, favorites, timer, workspace isolation and all result formats', async ({ page, browser }) => {
  test.setTimeout(55_000)
  await page.goto('./#/cs2')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  const csKey = 'macallan.cs2.workspace.v2'
  const leagueKey = 'macallan.league.workspace.v1'
  await page.goto('./#/league')
  await page.getByRole('button', { name: 'Start League series' }).click()
  const otherGames = () => page.evaluate(([a, b]) => [localStorage.getItem(a), localStorage.getItem(b)], [csKey, leagueKey])
  const before = await otherGames()
  expect(before.every(Boolean)).toBe(true)
  await page.goto(route + '/maps')
  await page.getByLabel('Map collection').selectOption('rotated')
  await expect(page.locator('.val-gallery h2')).toHaveText(['Ascent', 'Breeze', 'Fracture', 'Icebox', 'Pearl', 'Split'])
  await page.getByRole('button', { name: 'Favorite Ascent' }).click()
  await page.getByLabel('Map collection').selectOption('favorites')
  await expect(page.locator('.val-gallery h2')).toHaveText('Ascent')
  await page.goto(route + '/setup')
  await page.getByLabel('Entrant 1 name').fill('Anatolia North')
  await page.locator('.val-entrant summary').first().click()
  await page.getByRole('button', { name: 'Save team profile' }).click()
  await expect(page.getByRole('status')).toHaveText('Team profile saved.')
  await page.getByRole('button', { name: 'Edit map pool' }).click()
  await page.getByRole('button', { name: 'Favorite maps' }).click()
  await page.getByLabel('Custom map name').fill('Scrim Arena')
  await page.getByRole('button', { name: 'Add map' }).click()
  await page.getByLabel('Pool name').fill('Weekend pool')
  await page.getByRole('button', { name: 'Save pool' }).click()
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Map pool saved.')
  await page.getByRole('button', { name: 'Done' }).click()
  await chooseManual(page, 'B')
  await page.locator('.timing-setup summary').click()
  await page.locator('.duration-field select').first().selectOption('15')
  await page.getByRole('button', { name: 'Start match' }).click()
  await expect(page.locator('.val-turn h2')).toHaveText('VALORANT Legion')
  await expect(page.getByRole('timer')).toBeVisible()
  await page.locator('.clock-controls button').first().click()
  expect((await snapshot(page)).active.clock.phase).toBe('paused')
  await page.goto('./#/cs2')
  await page.goto('./#/league/matches')
  await page.goto(route + '/match')
  await expect(page.locator('.val-turn h2')).toHaveText('VALORANT Legion')
  await page.reload()
  await expect(page.getByRole('timer')).toBeVisible()
  expect((await snapshot(page)).active.clock.phase).toBe('paused')
  expect(await otherGames()).toEqual(before)
  await page.keyboard.press('ArrowRight')
  await expect(activeTurn(page).first()).toBeFocused()
  await page.keyboard.press('Space')
  await page.getByRole('button', { name: 'Confirm decision' }).click()
  await expect(page).toHaveURL(/\/side$/)
  await expect(sideButtons(page).first()).toContainText('Attack · VALORANT Legion')
  await page.keyboard.press('Control+z')
  await expect(page).toHaveURL(/\/veto$/)
  await activeTurn(page).last().click()
  await page.getByRole('button', { name: 'Confirm decision' }).click()
  await expect(page).toHaveURL(/\/side$/)
  await decide(page)
  await expect(page.locator('.val-series-info h3')).toHaveText('Ascent')
  const fileEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON' }).click()
  const file = await (await fileEvent).path()
  const payload = JSON.parse(await readFile(file, 'utf8'))
  expect(payload).toMatchObject({ kind: 'result', game: 'valorant', match: { roleA: 'B' } })
  const textEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download text' }).click()
  expect(await readFile(await (await textEvent).path(), 'utf8')).toContain('Attack · VALORANT Legion')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.val-export')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('button', { name: 'Share read-only result' }).click()
  const sharedURL = await page.getByLabel('Read-only link').inputValue()
  const shared = await browser.newPage()
  await shared.goto(sharedURL)
  await expect(shared.getByRole('heading', { name: 'Shared match result' })).toBeVisible()
  await expect(shared.locator('.val-assignments')).toContainText('Attack')
  await expect(shared.locator('.val-export')).toHaveCount(0)
  expect(await snapshot(shared)).toBeNull()
  await shared.goto(sharedURL + '!')
  await expect(shared.getByRole('alert')).toContainText('share link is unavailable')
  await shared.goto(new URL(route + '/matches', sharedURL).href)
  await shared.getByLabel('Import VALORANT JSON').setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...payload, game: 'cs2' })) })
  await expect(shared.getByRole('alert')).toContainText('valid Macallan Pick VALORANT match')
  await shared.getByLabel('Import VALORANT JSON').setInputFiles(file)
  await expect(shared.locator('.val-series-info h3')).toHaveText('Ascent')
  await shared.close()
  await page.getByRole('button', { name: 'Archive result' }).click()
  await page.goto(route + '/matches')
  await expect(page.getByRole('link', { name: /Anatolia North \/ VALORANT Legion/ })).toBeVisible()
  await expect(page.locator('.val-insights')).toContainText('Completed matches')
  await expect(page.locator('.val-history li').filter({ hasText: 'Weekend pool' })).toBeVisible()
  expect(await otherGames()).toEqual(before)
})

test('standalone VALORANT utilities and localized controls do not create a workspace', async ({ page }) => {
  await page.goto(route + '/tools/randomMap')
  await page.getByRole('button', { name: 'Draw a map' }).click()
  await expect(page.getByRole('status')).toHaveText(/Abyss|Bind|Corrode|Haven|Lotus|Sunset|Summit/)
  await page.goto(route + '/tools/randomSide')
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await page.getByRole('button', { name: 'Taraf çek' }).click()
  await expect(page.getByRole('status')).toHaveText(/Saldırı|Savunma/)
  await page.goto(route + '/tools/coin')
  await expect(page.locator('[data-coin-game="valorant"]')).toBeVisible()
  expect(await snapshot(page)).toBeNull()
})

test('VALORANT pages expose accessible controls and landmarks', async ({ page }) => {
  await page.goto(route + '/quick')
  await expect(page.locator('.val-setup')).toBeVisible()
  const result = await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(result.violations).toEqual([])
})

test('legacy VALORANT sheets and unreadable workspace versions are preserved', async ({ page }) => {
  const legacyKey = 'macallan.sheet.v1'
  const legacy = JSON.stringify({
    version: 1, game: 'valorant', format: 'BO3', teamA: 'Historic Protocol', teamB: 'Historic Legion',
    side: 'attack', pickOrder: null, firstSelection: null,
  })
  const future = JSON.stringify({ version: 10, retained: 'fixture' })
  await page.addInitScript(({ legacy, future, legacyKey, key }) => {
    localStorage.setItem(legacyKey, legacy)
    localStorage.setItem(key, future)
  }, { legacy, future, legacyKey, key })
  await page.goto('./#legacy-sheet')
  await expect(page).toHaveURL(/#\/valorant\/legacy-sheet$/)
  await expect(page.locator('main')).toContainText('Historic Protocol')
  await page.goto(route + '/matches')
  await expect(page.getByRole('alert')).toContainText('could not be read')
  await expect(page.getByLabel('Import VALORANT JSON')).toBeDisabled()
  await expect(page.getByRole('link', { name: 'Open legacy match sheet' })).toBeVisible()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download workspace backup' }).click()
  expect(await readFile(await (await downloading).path(), 'utf8')).toEqual(future)
  expect(await page.evaluate((key) => localStorage.getItem(key), legacyKey)).toEqual(legacy)
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toEqual(future)
})
