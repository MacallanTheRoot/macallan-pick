import { coinTiming } from '../src/features/coin/timing'
import { test, expect } from '@playwright/test'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { viewports, evidence } from './matrix'
const key = 'macallan.cs2.workspace.v2'

test('Quick Pick defaults, queue visibility and responsive first veto', async ({
  page,
}) => {
  const dir = evidence() + '/quick'
  await mkdir(dir, { recursive: true })
  await page.goto('./#/cs2')
  await expect(page.getByRole('heading', { name: 'Quick Pick' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit map pool' }).click()
  await expect(page.getByRole('dialog')).toContainText('Cobblestone')
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  for (const lang of ['English', 'Türkçe']) {
    await page.getByRole('button', { name: lang, exact: true }).click()
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height })
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      await page.screenshot({ path: dir + '/' + lang + '-' + width + '.png' })
    }
  }
  await page.getByRole('button', { name: 'English', exact: true }).click()
  const start = Date.now()
  await page.getByRole('button', { name: 'SAS starts' }).click()
  await page.getByRole('button', { name: 'Start veto', exact: true }).click()
  await expect(page.locator('.turn-bar h2')).toHaveText('SAS, ban a map')
  await writeFile(
    dir + '/start.json',
    JSON.stringify({ actions: 2, automationMilliseconds: Date.now() - start }),
  )
  await expect(page.locator('.map-tile')).toHaveCount(13)
  await page.locator('.map-tile').filter({ hasText: 'Cobblestone' }).click()
  await page.locator('.arena-confirm .action').click()
  await page.reload()
  await expect(page.locator('.map-tile.ban')).toContainText('Cobblestone')
})

test('library matchmaking and Wingman filters use distinct selectable layouts', async ({
  page,
}) => {
  await page.goto('./#pools')
  await page.getByRole('button', { name: /Show Matchmaking/ }).click()
  await expect(page.locator('.map-tile')).toHaveCount(13)
  await page.getByLabel('Search maps').fill('cbble')
  await expect(page.locator('.map-tile')).toHaveCount(1)
  await page.locator('.map-tile').click()
  await expect(page.locator('.map-tile')).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: /Show Wingman/ }).click()
  await expect(page.locator('.map-tile')).toHaveCount(8)
  await page.getByRole('button', { name: /Show Premier/ }).click()
  await expect(
    page.locator('.map-tile').filter({ hasText: 'Cobblestone' }),
  ).toHaveCount(0)
})

test('Wingman BO5, same-origin broadcast and standalone tools preserve operator state', async ({
  page,
  context,
}) => {
  await page.goto('./#/cs2')
  await page.getByRole('button', { name: 'BO5', exact: true }).click()
  await page.getByRole('button', { name: 'Edit map pool' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Wingman', exact: true })
    .click()
  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page.getByRole('button', { name: 'Phoenix Connexion starts' }).click()
  await page.getByRole('button', { name: 'Start veto' }).click()
  await expect(page.locator('.turn-bar h2')).toContainText('Phoenix Connexion')
  const watcher = await context.newPage()
  await watcher.goto('./#broadcast')
  await expect(watcher.locator('.broadcast-grid article')).toHaveCount(8)
  await page.locator('.map-tile:enabled').first().click()
  await page.locator('.arena-confirm .action').click()
  await expect(watcher.locator('.broadcast-grid .ban')).toHaveCount(1)
  await watcher.screenshot({ path: evidence() + '/broadcast.png' })
  const original = await page.evaluate((k) => localStorage.getItem(k), key)
  for (const tool of ['coin', 'randomMap', 'randomSide']) {
    await watcher.goto('./#tools/' + tool)
    await watcher.locator('.utility .action').click()
    await expect(watcher.getByRole('status')).toBeVisible()
    await watcher.getByRole('button', { name: 'Draw again' }).click()
    if (tool === 'randomSide')
      await expect(watcher.locator('.utility-result')).toContainText('T ·')
  }
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    original,
  )
})

test('completed summary shares independently of another active match', async ({
  page,
}) => {
  await page.goto('./#/cs2')
  await page.getByRole('button', { name: 'Phoenix Connexion starts' }).click()
  await page.getByRole('button', { name: 'Start veto' }).click()
  for (let i = 0; i < 12; i++) {
    await page.locator('.map-tile:enabled').first().click()
    await page.locator('.arena-confirm .action').click()
  }
  await page
    .getByRole('button', { name: 'Counter-Terrorist (CT)', exact: true })
    .click()
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text
        },
      },
    }),
  )
  await page.getByRole('button', { name: 'Copy result link' }).click()
  await expect(page.getByRole('status')).toHaveText('Result link copied.')
  const url = await page.evaluate(() => document.body.dataset.copied!)
  expect(url).toContain('#shared/')
  const other = await page.context().browser()!.newContext()
  try {
    const viewer = await other.newPage()
    await viewer.goto(page.url().split('#')[0] + '#/cs2')
    await viewer.getByRole('button', { name: 'SAS starts' }).click()
    await viewer.getByRole('button', { name: 'Start veto' }).click()
    await expect(viewer.locator('.turn-bar')).toBeVisible()
    const before = await viewer.evaluate((k) => localStorage.getItem(k), key)
    await viewer.goto(url)
    await expect(viewer.getByText('Shared historical result')).toBeVisible()
    expect(await viewer.evaluate((k) => localStorage.getItem(k), key)).toBe(
      before,
    )
    await viewer.goto(url.split('#')[0] + '#shared/invalid')
    await expect(viewer.getByRole('alert')).toBeVisible()
  } finally {
    await other.close()
  }
})

test('tournament names survive reload and appear in the portable result', async ({
  page,
}) => {
  await page.goto('./#setup/cs2')
  await page.getByLabel('Entrant 1 · Team name').fill('Northline')
  await page.getByLabel('Entrant 2 · Team name').fill('Cedar')
  await page.getByRole('radio', { name: /BO1/ }).check()
  await page
    .getByRole('combobox', { name: 'Starting order', exact: true })
    .selectOption('manual')
  await page
    .getByText('Tournament options and team branding', { exact: true })
    .click()
  await page.getByLabel('Tournament name', { exact: true }).fill('Winter Cup')
  await page.getByLabel('Match name', { exact: true }).fill('Opening final')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: 'Northline', exact: true }).click()
  await page.reload()
  await expect(page.locator('.page-title')).toContainText(
    'Winter Cup · Opening final',
  )
  for (let i = 0; i < 6; i++) {
    await page.locator('.map-tile:enabled').first().click()
    await page.locator('.arena-confirm .action').click()
  }
  await page
    .getByRole('button', { name: 'Counter-Terrorist (CT)', exact: true })
    .click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  const result = JSON.parse(
    await readFile((await (await download).path())!, 'utf8'),
  )
  expect(result.session.config.tournamentName).toBe('Winter Cup')
  expect(result.session.config.matchName).toBe('Opening final')
})

for (const scenario of ['default heads', 'explicit tails', 'reduced motion']) {
  test('Quick Pick coin · ' + scenario, async ({ page }) => {
    const turkish = scenario === 'explicit tails'
    const reduced = scenario === 'reduced motion'
    const winner = turkish ? 'Phoenix Connexion' : 'SAS'
    await page.setViewportSize(
      turkish ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    )
    await page.emulateMedia({
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    })
    await page.addInitScript(
      (byte) => {
        localStorage.setItem('macallan.preferences.v1', JSON.stringify({ coinPresentation: 'lightweight' }))
        const original = crypto.getRandomValues.bind(crypto)
        crypto.getRandomValues = (array) => {
          if (array instanceof Uint8Array && array.length === 1) {
            array[0] = byte
            sessionStorage.setItem(
              'draws',
              String(Number(sessionStorage.getItem('draws')) + 1),
            )
            return array
          }
          return original(array)
        }
      },
      turkish ? 0 : 1,
    )
    await page.goto('./#/cs2')
    if (turkish) {
      await page.getByRole('button', { name: 'Türkçe' }).click()
      await page.getByRole('button', { name: 'SAS başlar' }).click()
      await page
        .locator('.starters')
        .getByRole('button', { name: 'Yazı tura', exact: true })
        .click()
    }
    await page
      .getByRole('button', {
        name: turkish ? 'Yazı turaya geç' : 'Continue to coin toss',
      })
      .click()
    const flip = page.getByRole('button', {
      name: turkish ? 'Para at' : 'Flip coin',
      exact: true,
    })
    await expect(flip).toBeVisible()
    await page.reload()
    await expect(page.locator('.mint')).toBeVisible()
    await expect(flip).toBeVisible()
    expect(
      await page.evaluate(() => sessionStorage.getItem('draws')),
    ).toBeNull()
    if (!reduced) {
      await page.clock.install({ time: new Date('2026-12-07T10:00:00Z') })
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
    }
    await flip.evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
    expect(
      await page.evaluate(
        (k) => JSON.parse(localStorage.getItem(k)!).match,
        key,
      ),
    ).toMatchObject({ coin: turkish ? 'tails' : 'heads', first: null })
    if (!reduced) {
      await expect(page.locator('.mint.spinning')).toBeVisible()
      await expect(page.locator('.order-choice .action')).toBeDisabled()
      await expect(page.locator('.face-result')).toHaveCount(0)
      if (turkish) {
        await page.reload()
      } else {
        await page.clock.fastForward(coinTiming.reveal)
        await expect(page.locator('.coin-stage')).toHaveAttribute('data-phase', 'revealed')
      }
      await page.clock.resume()
    } else await expect(page.locator('.mint.spinning')).toHaveCount(0)
    await expect(page.locator('.face-result')).toContainText(winner)
    await page.reload()
    await expect(page.locator('.face-result')).toContainText(winner)
    await page.locator('.order-choice .action').click()
    await expect(page.locator('.turn-bar h2')).toContainText(winner)
    expect(await page.evaluate(() => sessionStorage.getItem('draws'))).toBe('1')
  })
}

test('visual pool editing retains the setup and confirms beside the selected row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./#/cs2')
  const name = 'NorthAtlanticChampionshipContenders'
  await page.getByLabel('First team').fill(name)
  await page.getByRole('button', { name: 'BO3', exact: true }).click()
  await page.getByRole('button', { name: 'Edit map pool' }).click()
  const editor = page.getByRole('dialog')
  const tile = editor.locator('.map-tile').first()
  await expect(tile).toBeVisible()
  expect((await tile.boundingBox())!.height).toBeGreaterThan(100)
  await editor.getByLabel('Search maps').fill('Boulder')
  await editor.getByRole('button', { name: 'Boulder', exact: true }).click()
  await editor.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByLabel('First team')).toHaveValue(name)
  await expect(
    page.getByRole('button', { name: 'BO3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.quick-pool')).toContainText('14 maps selected')
  await page.getByRole('button', { name: name + ' starts' }).click()
  await page.getByRole('button', { name: 'Start veto' }).click()
  const last = page.locator('.map-tile').last()
  await expect(last).toContainText('Boulder')
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [430, 932],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await last.click()
    const bar = page.locator('.arena-confirm')
    await expect(bar).toContainText('Boulder')
    const card = (await last.boundingBox())!
    const confirm = (await bar.boundingBox())!
    if (width < 700)
      expect(confirm.y).toBeGreaterThanOrEqual(card.y + card.height - 1)
    else expect(confirm.x).toBeGreaterThanOrEqual(card.x + card.width - 1)
    await bar.getByRole('button', { name: 'Cancel' }).click()
  }
})
