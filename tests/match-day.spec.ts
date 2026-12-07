import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { viewports } from './matrix'
import assets from '../docs/map-assets.json' with { type: 'json' }
import { coinTiming } from '../src/features/coin/timing'

test.use({ actionTimeout: 10_000 })

const workspaceKey = 'macallan.cs2.workspace.v2'
const startTime = new Date('2026-12-07T12:00:00Z')
const mapChoice = (page: Page) => page.locator('.arena .map-tile:enabled')
const turnTimer = (page: Page) => page.getByRole('timer')

async function banOrPick(page: Page) {
  await mapChoice(page).first().click()
  await page.locator('.arena-confirm .action').click()
}

async function side(page: Page) {
  await page.getByRole('button', { name: 'Counter-Terrorist (CT)', exact: true }).click()
}

async function timingSetup(page: Page) {
  await page.getByText('Tournament options and team branding', { exact: true }).click()
  await page.getByText('Veto timer', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Map bans', exact: true }).selectOption('15')
  await page.getByRole('combobox', { name: 'Map picks', exact: true }).selectOption('30')
  await page.getByRole('combobox', { name: 'Starting sides', exact: true }).selectOption('45')
}

async function rasterLogo(page: Page) {
  return Buffer.from(await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 80
    const context = canvas.getContext('2d')!
    context.fillStyle = '#232726'
    context.fillRect(0, 0, 80, 80)
    context.fillStyle = '#e6be78'
    context.fillRect(22, 22, 12, 42)
    context.fillRect(45, 15, 12, 42)
    return canvas.toDataURL('image/png').split(',')[1]
  }), 'base64')
}

function watchErrors(page: Page, errors: string[]) {
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('response', (response) => { if (response.status() >= 400) errors.push(response.url()) })
  page.on('requestfailed', (request) => {
    if (!['net::ERR_ABORTED', 'NS_BINDING_ABORTED'].includes(request.failure()?.errorText ?? ''))
      errors.push(request.method() + ' ' + request.url())
  })
}

test('production serves every reviewed image and thumbnail at the Pages base', async ({ page }) => {
  await page.goto('./#/')
  const files = assets.flatMap((entry) => [...(entry.files ?? []), ...(entry.emblem ? [entry.emblem.file] : [])])
  const decoded = await page.evaluate(async (files) => Promise.all(files.map(async ({ file }) => {
    const url = new URL(file.replace(/^public\//, ''), location.href)
    const image = new Image()
    image.src = url.href
    await image.decode()
    return { file, width: image.naturalWidth, height: image.naturalHeight, pathname: url.pathname }
  })), files)
  expect(decoded).toEqual(files.map(({ file, width, height }) => ({
    file, width, height, pathname: '/macallan-pick/' + file.replace(/^public\//, ''),
  })))
  await page.goto('./#/cs2/maps')
  await page.getByRole('button', { name: 'Show Wingman' }).click()
  const cards = page.locator('.library-card .map-tile')
  await expect(cards).toHaveCount(8)
  await expect(cards.locator('.map-photo')).toHaveCount(3)
  await expect(cards.locator('.no-photo')).toHaveCount(5)
  await page.goto('./#/cs2')
  await page.getByRole('button', { name: 'Edit map pool' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Wingman', exact: true }).click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.getByRole('button', { name: 'SAS starts' }).click()
  await page.getByRole('button', { name: 'Start veto', exact: true }).click()
  for (let count = 0; count < 7; count++) {
    await mapChoice(page).filter({ hasNotText: 'Overpass (Wingman)' }).first().click()
    await page.locator('.arena-confirm .action').click()
  }
  await side(page)
  await expect(page.locator('.result-card')).toContainText('Overpass (Wingman)')
  await page.locator('.result-card .map-photo').evaluate((img: HTMLImageElement) => img.decode())
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const image = await readFile((await (await download).path())!)
  expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1920, 1080])

})

test('clock survives reload and delayed execution while keyboard decisions stay explicit', async ({ page }) => {
  await page.clock.install({ time: startTime })
  await page.goto('./#/cs2/setup')
  await timingSetup(page)
  await page.getByRole('combobox', { name: 'Starting order', exact: true }).selectOption('manual')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await expect(turnTimer(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'SAS', exact: true }).click()
  await expect(turnTimer(page)).toHaveText(/0:1[345]/)
  await page.getByRole('button', { name: 'Pause timer' }).click()
  const pausedText = await turnTimer(page).innerText()
  await page.clock.fastForward(60_000)
  await page.reload()
  await expect(page.getByText('Paused', { exact: true })).toBeVisible()
  await expect(turnTimer(page)).toHaveText(pausedText)
  await page.getByRole('button', { name: 'Resume timer' }).click()
  await page.clock.fastForward(60_000)
  await expect(page.getByText('Time expired', { exact: true })).toBeVisible()
  await expect(page.locator('.map-tile.ban')).toHaveCount(0)
  const persisted = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).match.clock, workspaceKey)
  expect(persisted.phase).toBe('expired')
  await page.reload()
  await expect(page.getByText('Time expired', { exact: true })).toBeVisible()
  await expect(page.locator('.map-tile.ban')).toHaveCount(0)
  await page.getByRole('button', { name: 'Reset turn timer' }).click()
  await expect(turnTimer(page)).toHaveText(/0:1[345]/)
  const first = mapChoice(page).first(), second = mapChoice(page).nth(1)
  await first.focus()
  await page.keyboard.press('ArrowRight')
  await expect(second).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.locator('.map-tile.pending')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(second).toBeFocused()
  await expect(page.locator('.map-tile.pending')).toHaveCount(0)
  await page.keyboard.press('?')
  const help = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(help).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(help).toBeHidden()
  await expect(second).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.arena-confirm .action')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.map-tile.ban')).toHaveCount(1)
  await page.keyboard.press('Control+z')
  await expect(page.locator('.map-tile.ban')).toHaveCount(0)

  await page.getByRole('button', { name: 'Settings' }).click()
  const volume = page.getByRole('slider', { name: /Volume/ })
  await volume.focus()
  await page.keyboard.press('Control+z')
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Default tournament turn timer' }).selectOption('90')
  await page.keyboard.press('Escape')
  await page.reload()
  const locked = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).match, workspaceKey)
  expect(locked.config.timing).toEqual({ ban: 15, pick: 30, side: 45 })
  expect(locked.clock.duration).toBe(15_000)
})

test('favorite pools and audio preferences persist without editing the selection', async ({ page }) => {
  await page.goto('./#/cs2/maps')
  await page.getByLabel('Search maps').fill('Cobblestone')
  const favorite = page.getByRole('button', { name: 'Favorite Cobblestone', exact: true })
  await favorite.click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Favorites', exact: true }).click()
  await expect(page.locator('.map-tile')).toHaveCount(1)
  await page.locator('.favorite-tools').getByRole('button', { name: 'Save compatible favorites as a pool' }).click()
  await page.getByLabel('Pool name').fill('Castle only')
  await page.locator('#saved-pools').getByRole('button', { name: 'Save compatible favorites as a pool' }).click()
  await expect(page.getByText('Pool saved on this device.')).toBeVisible()
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), workspaceKey)
  expect(saved.pools).toContainEqual({ name: 'Castle only', ids: ['de_cbble'] })
  expect(saved.draft.pool).not.toContain('de_cbble')
  await page.reload()
  await page.getByLabel('Search maps').fill('Cobblestone')
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  await favorite.click()
  await expect(favorite).toHaveAttribute('aria-pressed', 'false')

  await page.addInitScript(() => Object.defineProperty(window, 'AudioContext', { value: undefined }))
  await page.reload()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByLabel('Enable sounds')).not.toBeChecked()
  await page.getByLabel('Enable sounds').check()
  const volume = page.getByRole('slider', { name: /Volume/ })
  await volume.press('Home')
  for (let index = 0; index < 23; index++) await volume.press('ArrowRight')
  await page.getByRole('button', { name: 'Preview sound' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByLabel('Enable sounds')).toBeChecked()
  await expect(page.getByRole('slider', { name: /Volume/ })).toHaveValue('23')
})

for (const [width, height] of viewports) {
  test('match-day visual review at ' + width, async ({ page, context, browserName }) => {
    test.setTimeout(75_000)
    const output = 'artifacts/match-day-experience/' + browserName + '/' + width
    await mkdir(output, { recursive: true })
    await page.setViewportSize({ width, height })
    await page.clock.install({ time: startTime })
    const errors: string[] = []
    watchErrors(page, errors)
    async function capture(stage: string, target = page, fullPage = true) {
      await target.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].filter((image) => image.getClientRects().length > 0)
          .map(async (image) => { image.loading = 'eager'; await image.decode() }))
      })
      expect(await target.evaluate(() => document.documentElement.scrollWidth <= innerWidth), stage).toBe(true)
      await target.screenshot({ path: output + '/' + stage + '.png', fullPage })
    }
    async function accessible(target: Page, scope: string) {
      if (width !== 390) return
      const audit = await new AxeBuilder({ page: target }).include(scope)
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)])).toEqual([])
    }

    await page.goto('./#/')
    await expect(page.locator('.game-entry')).toHaveCount(3)
    await capture('01-game-selector')
    await page.goto('./#/cs2')
    await expect(page.getByRole('heading', { name: 'Quick Pick' })).toBeVisible()
    await capture('02-quick-pick')
    await page.goto('./#/cs2/maps')
    await page.getByRole('button', { name: 'Show Wingman' }).click()
    await expect(page.locator('.library-card')).toHaveCount(8)
    await capture('03-map-library')
    await page.goto('./#/cs2/setup')
    const names = ['SAS Northern Operations Division', 'Phoenix Connexion Eastern Command']
    await page.getByLabel('Entrant 1 · Team name').fill(names[0])
    await page.getByLabel('Entrant 2 · Team name').fill(names[1])
    const fits = await page.locator('.team-name-field').evaluateAll((fields) =>
      fields.every((field) => field.scrollHeight <= field.clientHeight + 1),
    )
    expect(fits).toBe(true)
    await capture('04-tournament-setup')
    await timingSetup(page)
    await page.getByLabel('Tournament name', { exact: true }).fill('Macallan Invitational · Counter-Strike Finals')
    await page.getByLabel('Round or stage').fill('Grand Final')
    await page.getByLabel('Match name').fill('Showmatch for the Dun Morogh Trophy')
    await page.getByLabel('Organizer', { exact: true }).fill('Macallan Pick')
    await page.getByRole('combobox', { name: 'Coin design', exact: true }).selectOption('team')
    const upload = page.getByLabel('Upload tournament logo', { exact: true })
    await upload.setInputFiles({ name: 'unsafe.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') })
    await expect(page.locator('.tournament-logo-upload').getByRole('alert')).toBeVisible()
    await upload.setInputFiles({ name: 'organizer.png', mimeType: 'image/png', buffer: await rasterLogo(page) })
    await expect(page.locator('.tournament-logo-upload img')).toHaveCount(1)
    await capture('05-timing-and-branding')
    await page.getByRole('button', { name: 'Start with this pool' }).click()
    await expect(page.locator('[data-coin-design="team"]')).toHaveCount(1)
    await expect(turnTimer(page)).toHaveCount(0)
    await capture('06-coin-ready')
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
    await page.getByRole('button', { name: 'Flip coin', exact: true }).click()
    await expect(page.locator('.coin-stage')).toHaveAttribute('data-phase', 'flipping')
    await page.clock.fastForward(coinTiming.reveal)
    await expect(page.getByRole('heading', { name: /chooses the order/ })).toBeVisible()
    await page.clock.resume()
    await capture('07-coin-reveal')
    await page.getByRole('button', { name: 'Team A', exact: true }).click()
    await expect(turnTimer(page)).toBeVisible()
    await page.getByRole('button', { name: 'Reset turn timer' }).click()
    await capture('08-veto-timer')
    await accessible(page, '.arena .turn-bar')
    if (width === 390 || width === 1440) {
      await page.getByRole('button', { name: 'Türkçe', exact: true }).click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
      await capture('08-veto-timer-tr')
      await page.getByRole('button', { name: 'English', exact: true }).click()
    }
    await page.clock.fastForward(20_000)
    await expect(page.getByText('Time expired', { exact: true })).toBeVisible()
    await capture('09-timer-expired')
    for (let i = 0; i < 3; i++) await banOrPick(page)
    await expect(page.locator('.side-board')).toBeVisible()
    await capture('10-starting-sides')

    const broadcast = await context.newPage()
    await broadcast.setViewportSize({ width, height })
    watchErrors(broadcast, errors)
    await broadcast.clock.install({ time: new Date(await page.evaluate(() => Date.now())) })
    await broadcast.goto('./#/cs2/broadcast')
    await expect(broadcast.getByText('Grand Final', { exact: false })).toBeVisible()
    await expect(broadcast.locator('.broadcast-grid .pick')).toHaveCount(1)
    await expect(turnTimer(broadcast)).toBeVisible()
    await capture('11-broadcast', broadcast)
    await accessible(broadcast, '.broadcast')
    if (width === 1920) {
      await broadcast.getByRole('button', { name: 'Full screen', exact: true }).click()
      await expect(broadcast.getByRole('button', { name: 'Exit full screen' })).toBeVisible()
      await broadcast.keyboard.press('f')
      await expect(broadcast.getByRole('button', { name: 'Full screen', exact: true })).toBeVisible()
    }
    await side(page)
    await expect(broadcast.locator('ol')).toContainText('CT ·')
    await broadcast.close()

    for (let i = 0; i < 12; i++) {
      if (await page.locator('.result-grid').count()) break
      if (await page.locator('.side-board').count()) await side(page)
      else await banOrPick(page)
    }
    await expect(page.locator('.result-card')).toHaveCount(3)
    await expect(turnTimer(page)).toHaveCount(0)
    await capture('12-result')
    if (width === 390 || width === 1440 || width === 1920) {
      const png = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download PNG' }).click()
      const path = output + '/13-result-graphic.png'
      await (await png).saveAs(path)
      const image = await readFile(path)
      expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1920, 1080])
    }
    const transfer = width === 390 ? page.waitForEvent('download') : undefined
    if (transfer) await page.getByRole('button', { name: 'Export JSON' }).click()
    const matchFile = transfer ? await (await transfer).path() : undefined
    await page.goto('./#/cs2/matches')
    if (matchFile) {
      const saved = JSON.parse(await readFile(matchFile, 'utf8'))
      expect(saved.session.config).toMatchObject({
        stage: 'Grand Final', organizer: 'Macallan Pick', coinDesign: 'team',
        tournamentLogo: expect.stringMatching(/^data:image\/webp;base64,/),
      })
      await page.getByLabel('Choose a match or configuration JSON file').setInputFiles(matchFile)
      await page.getByRole('button', { name: 'Restore archived result' }).click()
      await expect(page.getByText('Result restored to your match archive.')).toBeVisible()
      await page.locator('.center-card').last().getByRole('link', { name: 'View match result' }).click()
      await expect(page.locator('.match-brand')).toContainText('Grand Final')
      await page.goto('./#/cs2/matches')
    }
    await page.getByText('Local veto insights', { exact: true }).click()
    await expect(page.locator('.center-insights')).toContainText('Completed vetoes')
    await expect(page.locator('.center-insights dd').first()).toHaveText('1')
    await capture('14-local-insights')
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
    await capture('15-settings', page, false)
    await accessible(page, '.preferences-dialog')
    await page.keyboard.press('Escape')
    await page.goto('./#/league')
    await expect(page.getByRole('button', { name: 'Start League series' })).toBeVisible()
    await capture('16-league-setup')
    await page.getByRole('button', { name: 'Start League series' }).click()
    await expect(page.locator('.league-arena')).toBeVisible()
    await capture('17-league-arena')
    await page.goto('./#/league/broadcast')
    await expect(page.locator('.league-broadcast .rift-strip')).toBeVisible()
    await capture('18-league-broadcast')
    expect(errors).toEqual([])
  })
}
