import { expect, test, type Page } from '@playwright/test'
import { coinTiming } from '../src/features/coin/timing'

async function sequence(page: Page, input: string) {
  await page.addInitScript((input) => {
    const get = crypto.getRandomValues.bind(crypto)
    Object.defineProperty(crypto, 'getRandomValues', { configurable: true, value: (sample: Uint8Array<ArrayBuffer>) => {
      if (!(sample instanceof Uint8Array) || sample.length !== 1) return get(sample)
      const count = Number(sessionStorage.getItem('fairness-draw-count'))
      if (!input[count]) throw Error('Unexpected extra draw')
      sample[0] = input[count] === 'A' ? 1 : 0
      sessionStorage.setItem('fairness-draw-count', String(count + 1))
      return sample
    } })
  }, input)
}
async function pause(page: Page) {
  await page.clock.install()
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
}
const stage = (page: Page) => page.locator('.coin-stage')
const flip = (page: Page) => page.getByRole('button', { name: /^(Flip coin|Draw again)$/ })
const counts = (page: Page) => page.evaluate(() => Number(sessionStorage.getItem('fairness-draw-count')))
const scenarios = [
  { input: 'AAAAAA', game: 'cs2', mode: 'model' },
  { input: 'BBBBBB', game: 'valorant', mode: 'model' },
  { input: 'ABABAB', game: 'cs2', mode: 'classic' },
  { input: 'BABABA', game: 'valorant', mode: 'lightweight' },
  { input: 'AABBAB', game: 'cs2', mode: 'lightweight' },
  { input: 'BBAABA', game: 'valorant', mode: 'reduced' },
] as const

for (const { input, game, mode } of scenarios) {
  test(game + ' accepts each of ' + input + ' in ' + mode, async ({ page }, info) => {
    test.setTimeout(60_000)
    await sequence(page, input)
    if (mode === 'reduced') await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('./#/' + game + '/tools/coin')
    if (mode === 'classic' || mode === 'lightweight') {
      await page.getByRole('button', { name: 'Settings' }).click()
      await page.getByLabel(mode === 'classic' ? 'Coin design' : 'Coin presentation')
        .selectOption(mode === 'classic' ? 'classic' : 'lightweight')
      await page.keyboard.press('Escape')
    }
    if (mode === 'model' || mode === 'classic') {
      const available = await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))
      if (!available) expect(info.project.name).toBe('firefox')
      await expect(stage(page)).toHaveAttribute('data-coin-renderer', available ? '3d' : 'lightweight', { timeout: 20_000 })
    }
    await pause(page)
    for (const [index, team] of [...input].entries()) {
      const face = team === 'A' ? 'heads' : 'tails'
      const winner = (game === 'cs2' ? ['SAS','Phoenix Connexion'] : ['VALORANT Protocol','VALORANT Legion'])[team === 'A' ? 0 : 1]
      await flip(page).evaluate((button: HTMLButtonElement) => { button.click(); button.click() })
      await expect(stage(page)).toHaveAttribute('data-toss-id', String(index + 1))
      expect(await counts(page)).toBe(index + 1)
      if (mode !== 'reduced') {
        await expect(stage(page)).toHaveAttribute('data-phase', 'flipping')
        await expect(stage(page)).not.toHaveAttribute('data-displayed-face', face)
      }
      await page.clock.fastForward(coinTiming.reveal + 45)
      await expect(stage(page)).toHaveAttribute('data-phase', 'revealed')
      await expect(stage(page)).toHaveAttribute('data-displayed-face', face)
      await expect(page.getByRole('status')).toContainText(winner)
      if (await stage(page).getAttribute('data-coin-renderer') === '3d') {
        await page.clock.runFor(50)
        await expect(stage(page).locator('canvas')).toHaveAttribute('data-visible-face', face)
      } else {
        const forward = await stage(page).locator('.mint').evaluate((element) =>
          new DOMMatrix(getComputedStyle(element).transform).m33 > 0,
        )
        expect(forward ? 'heads' : 'tails').toBe(face)
      }
    }
  })
}

for (const team of ['A', 'B']) {
  test('League commits ' + team + ' once and restores its First Selection after a hidden interval', async ({ page }) => {
    await sequence(page, team)
    await page.goto('./#/league/quick')
    await page.getByLabel('Rules to use').selectOption('worlds-2026-sf-final-v1')
    await page.getByRole('button', { name: 'Start League series' }).click()
    await pause(page)
    await flip(page).evaluate((button: HTMLButtonElement) => { button.click(); button.click() })
    const face = team === 'A' ? 'heads' : 'tails'
    const winner = team === 'A' ? 'Demacia' : 'Noxus'
    expect(await counts(page)).toBe(1)
    const committed = await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem('macallan.league.workspace.v1')!)
      return raw.active.events.filter((event: { kind: string }) => event.kind === 'coin').map((event: { face: string }) => event.face)
    })
    expect(committed).toEqual([face])
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
    await page.clock.fastForward(coinTiming.reveal + 20)
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
    await expect(stage(page)).toHaveAttribute('data-displayed-face', face)
    await expect(page.getByRole('heading', { name: winner + ' chooses' })).toBeVisible()
    await page.clock.resume()
    await page.reload()
    await expect(page.getByRole('heading', { name: winner + ' chooses' })).toBeVisible()
    expect(await counts(page)).toBe(1)
  })
}

test('unavailable Web Crypto leaves a standalone coin and tournament toss uncommitted', async ({ page }) => {
  await page.addInitScript(() => {
    const get = crypto.getRandomValues.bind(crypto)
    Object.defineProperty(crypto, 'getRandomValues', { value: (sample: Uint8Array<ArrayBuffer>) => {
      if (sample instanceof Uint8Array && sample.length === 1) throw new DOMException('unavailable')
      return get(sample)
    } })
  })
  for (const route of ['cs2/tools/coin', 'valorant/tools/coin', 'cs2']) {
    await page.goto('./#/' + route)
    if (route === 'cs2') await page.getByRole('button', { name: 'Continue to coin toss' }).click()
    await flip(page).click()
    await expect(page.getByRole('alert')).toContainText('Secure randomness is unavailable')
    await expect(stage(page)).not.toHaveAttribute('data-toss-id', /.+/)
    await expect(stage(page)).toHaveAttribute('data-phase', 'ready')
  }
})

test('standalone history is opt-in, game-scoped and separately clearable', async ({ page }) => {
  await sequence(page, 'AAB')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./#/cs2/tools/coin')
  const history = page.locator('.coin-history')
  const consent = history.getByRole('checkbox')
  const tournamentKeys = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)
    .filter(([key]) => /workspace|session|match/i.test(key))))
  const tournamentBefore = await tournamentKeys()
  await pause(page)
  await history.locator('summary').click()
  await expect(consent).not.toBeChecked()
  await flip(page).click()
  await expect(history.getByRole('list', { name: 'Recent results' })).toHaveCount(0)
  await consent.check()
  await page.clock.fastForward(251)
  await flip(page).click()
  await page.clock.fastForward(251)
  await flip(page).click()
  await expect(history.getByRole('listitem')).toHaveText(['Tails', 'Heads'])
  await expect(history.locator('dd')).toHaveText(['2', '1', '1'])
  await page.goto('./#/valorant/tools/coin')
  await history.locator('summary').click()
  await expect(consent).not.toBeChecked()
  await expect(history.getByRole('listitem')).toHaveCount(0)
  await page.goto('./#/cs2/tools/coin')
  await history.locator('summary').click()
  await expect(consent).toBeChecked()
  await expect(history.getByRole('listitem')).toHaveText(['Tails', 'Heads'])
  await history.getByRole('button', { name: 'Clear history' }).click()
  await expect(consent).toBeChecked()
  await expect(history.getByRole('listitem')).toHaveCount(0)
  expect(await counts(page)).toBe(3)
  expect(await tournamentKeys()).toEqual(tournamentBefore)
})
