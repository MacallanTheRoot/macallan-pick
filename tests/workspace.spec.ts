import { test, expect, type Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import { evidence, viewports } from './matrix'
import { coinTiming } from '../src/features/coin/timing'
const screenshots = () => evidence() + '/cs2'
async function openSetup(page: Page) {
  await page.goto('./#/cs2')
  await page.getByRole('link', { name: 'New match', exact: true }).click()
  await page.getByLabel('Entrant 1 · Team name').fill('Northline')
  await page.getByLabel('Entrant 2 · Team name').fill('Amber Five')
}
async function commitMap(page: Page) {
  await page.locator('.map-tile:enabled').first().click()
  await page.locator('.arena-confirm .action').click()
}
async function finish(page: Page) {
  for (let i = 0; i < 60; i++) {
    if (
      await page
        .getByRole('heading', { name: 'Match summary', exact: true })
        .count()
    )
      return
    const side = page.getByRole('button', {
      name: 'Counter-Terrorist (CT)',
      exact: true,
    })
    if (await side.count()) await side.click()
    else await commitMap(page)
  }
  throw new Error('Series did not complete')
}
for (const [width, height] of viewports) {
  test(
    'BO3 broadcast workflow and screenshots at ' + width,
    async ({ page, context, browserName }) => {
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const issues: string[] = []
      page.on('pageerror', (e) => issues.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') issues.push(m.text())
      })
      page.on('requestfailed', (r) => {
        if (
          !['net::ERR_ABORTED', 'NS_BINDING_ABORTED'].includes(
            r.failure()?.errorText ?? '',
          )
        )
          issues.push(r.url())
      })
      page.on('response', (r) => {
        if (r.status() >= 400) issues.push(r.url())
      })
      await mkdir(screenshots(), { recursive: true })
      async function capture(stage: string) {
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(
            [...document.images]
              .filter((i) => i.getClientRects().length > 0)
              .map(async (i) => {
                i.loading = 'eager'
                await i.decode()
              }),
          )
        })
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true)
        await page.screenshot({
          path: screenshots() + '/' + stage + '-' + width + '.png',
          fullPage: true,
        })
      }
      await page.goto('./#/cs2')
      await capture('library')
      await page.keyboard.press('Tab')
      await expect(
        page.getByRole('link', { name: 'Skip to content' }),
      ).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.locator('main')).toBeFocused()
      await openSetup(page)
      await page.getByRole('button', { name: 'Swap teams' }).click()
      await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue(
        'Amber Five',
      )
      await page.getByRole('button', { name: 'Swap teams' }).click()
      await page
        .getByRole('combobox', { name: 'Starting order', exact: true })
        .selectOption('coin')
      await capture('setup')
      await page.getByRole('link', { name: /Edit map pool/ }).click()
      await page.getByText('More filters', { exact: true }).click()
      await page.getByLabel('Category').selectOption('active')
      await expect(page.locator('.map-tile')).toHaveCount(7)
      await capture('pool')
      await page.getByRole('link', { name: /Return to setup/ }).click()
      await page.getByRole('button', { name: 'Start with this pool' }).click()
      const flip = page.getByRole('button', { name: 'Flip coin' })
      await expect(flip).toBeVisible()
      await capture('coin')
      await flip.click()
      const winner = await page
        .getByRole('heading', { name: /chooses the order/ })
        .innerText()
      await page.reload()
      await expect(page.getByRole('heading', { name: winner })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Flip coin' })).toHaveCount(
        0,
      )
      await page.getByRole('button', { name: 'Team B', exact: true }).click()
      await commitMap(page)
      await capture('veto')
      await page.getByRole('button', { name: 'Undo', exact: true }).click()
      await expect(page.locator('.map-tile.ban')).toHaveCount(0)
      for (let i = 0; i < 3; i++) await commitMap(page)
      await capture('side')
      await page
        .getByRole('button', { name: 'Terrorist (T)', exact: true })
        .click()
      await capture('picked')
      await page.reload()
      await expect(page.locator('.map-tile.pick')).toHaveCount(1)
      await finish(page)
      await capture('summary')
      await expect(page.locator('.result-card')).toHaveCount(3)
      await page.getByRole('button', { name: 'Türkçe' }).click()
      await page.reload()
      await expect(
        page.getByRole('heading', { name: 'Maç özeti' }),
      ).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      await page.getByRole('button', { name: 'English' }).click()
      const pending = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Export JSON' }).click()
      const path = await (await pending).path()
      const json = JSON.parse(await readFile(path!, 'utf8'))
      expect(json.maps).toHaveLength(3)
      expect(json.maps[0].ct).not.toBe(json.maps[0].t)
      expect(json.history.length).toBe(12)
      if (browserName === 'chromium') {
        await context.grantPermissions(['clipboard-read', 'clipboard-write'])
        await page.getByRole('button', { name: 'Copy text' }).click()
        expect(
          await page.evaluate(() => navigator.clipboard.readText()),
        ).toContain('Northline')
      } else {
        await page.getByRole('button', { name: 'Copy text' }).click()
        await expect(
          page.getByText('Result copied.', { exact: true }),
        ).toBeVisible()
      }
      await page.emulateMedia({ media: 'print' })
      await expect(page.locator('header')).toBeHidden()
      await page.emulateMedia({ media: 'screen' })
      await page.getByRole('button', { name: 'New match' }).click()
      await page.getByRole('button', { name: 'Cancel', exact: true }).click()
      await expect(
        page.getByRole('heading', { name: 'Match summary' }),
      ).toBeVisible()
      await page.getByRole('button', { name: 'Return to setup' }).click()
      await page.getByRole('button', { name: 'Confirm reset' }).click()
      await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue(
        'Northline',
      )
      expect(issues).toEqual([])
    },
  )
}
for (const width of [390, 1440]) {
  test(
    width +
      'px BO1 Major higher seed chooses second and six bans leave the decider',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await openSetup(page)
      await page.getByRole('radio', { name: /BO1/ }).check()
      await page
        .getByRole('combobox', { name: 'Starting order', exact: true })
        .selectOption('seed')
      await page.getByRole('button', { name: 'Start with this pool' }).click()
      await expect(
        page.getByRole('heading', { name: 'Northline · chooses the order' }),
      ).toBeVisible()
      await page.getByRole('button', { name: 'Team B', exact: true }).click()
      await expect(page.locator('.turn-bar h2')).toHaveText(
        'Amber Five, ban a map',
      )
      await finish(page)
      await expect(page.locator('.result-card')).toHaveCount(1)
      await expect(page.locator('.result-card')).toContainText('Northline')
    },
  )
  test(
    width +
      'px BO5 using a reusable pool, uploaded logo, custom map and manual first action',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await openSetup(page)
      await page
        .getByText('Tournament options and team branding', { exact: true })
        .click()
      await page
        .getByLabel('Upload logo')
        .first()
        .setInputFiles('public/maps/de_anubis.webp')
      await expect(page.locator('.team-head .emblem img')).toHaveCount(1)
      await page.getByRole('link', { name: /Edit map pool/ }).click()
      await page.getByRole('button', { name: 'Clear selection' }).click()
      await page.getByText('More filters', { exact: true }).click()
      await page.getByLabel('Category').selectOption('active')
      await page.getByRole('button', { name: 'Select all matching' }).click()
      await page.getByText('Create custom map', { exact: true }).click()
      await page.getByLabel('Map name', { exact: true }).fill('Foundry')
      await page
        .getByLabel('Steam Workshop URL (optional)')
        .fill('https://example.com')
      await page.getByRole('button', { name: 'Add to pool' }).click()
      await expect(page.getByRole('status')).toContainText(
        'valid Steam Workshop',
      )
      await page.getByLabel('Steam Workshop URL (optional)').fill('')
      await page.getByLabel('Upload map photo').setInputFiles({
        name: 'bad.png',
        mimeType: 'image/png',
        buffer: Buffer.from('garbage'),
      })
      await expect(page.getByRole('alert')).toContainText('PNG')
      await page
        .getByLabel('Upload map photo')
        .setInputFiles('public/maps/de_dust2.webp')
      await expect(page.locator('.upload-preview')).toBeVisible()
      await page.getByLabel('Custom map mode').selectOption('defusal')
      await page.getByRole('button', { name: 'Add to pool' }).click()
      await page.getByText('Save or load a pool', { exact: true }).click()
      await page.getByLabel('Pool name', { exact: true }).fill('Qualifier pool')
      await page.getByRole('button', { name: 'Save pool' }).click()
      await page.getByRole('button', { name: 'Clear selection' }).click()
      await page.getByLabel('Saved pools').selectOption('Qualifier pool')
      await page.reload()
      await page.getByLabel('Search maps').fill('foundry')
      await expect(page.locator('.map-tile[aria-pressed=true]')).toHaveCount(1)
      await page.getByRole('link', { name: /Return to setup/ }).click()
      await page.getByRole('radio', { name: /BO5/ }).check()
      await page
        .getByRole('combobox', { name: 'Starting order', exact: true })
        .selectOption('manual')
      await page.getByRole('button', { name: 'Switch to custom rules' }).click()
      await page
        .getByText('Tournament options and team branding', { exact: true })
        .click()
      await page.getByLabel('Decider side choice').selectOption('knife')
      await page.getByRole('button', { name: 'Start with this pool' }).click()
      await page.getByRole('button', { name: 'Northline', exact: true }).click()
      await finish(page)
      await expect(page.locator('.result-card')).toHaveCount(5)
      await expect(page.locator('.result-card').last()).toContainText(
        'Knife round',
      )
    },
  )
}
test('incompatible modes require explicit map-only choice; broken storage recovers', async ({
  page,
}) => {
  await page.goto('./#/cs2')
  await page.evaluate(() =>
    localStorage.setItem('macallan.cs2.workspace.v2', '{'),
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('could not be restored')
  await page.getByRole('button', { name: 'Back up and recover setup' }).click()
  await openSetup(page)
  await page.getByRole('link', { name: /Edit map pool/ }).click()
  await page.getByRole('button', { name: 'Clear selection' }).click()
  await page.getByText('More filters', { exact: true }).click()
  await page.getByLabel('Category').selectOption('all')
  await page.getByLabel('Game mode').selectOption('arms')
  await page.locator('.map-tile').filter({ hasText: 'Baggage' }).click()
  await page.getByRole('link', { name: /Return to setup/ }).click()
  await page.getByRole('radio', { name: /BO1/ }).check()
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await expect(page.locator('.advice')).toContainText('incompatible')
  await page.getByRole('button', { name: 'Use custom map-only rules' }).click()
  await page
    .getByRole('combobox', { name: 'Starting order', exact: true })
    .selectOption('seed')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: 'Team A', exact: true }).click()
  await expect(page.locator('.result-card')).toContainText('Map selection only')
})
test('commits the face before animation; quota errors preserve the session', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    localStorage.setItem('macallan.preferences.v1', JSON.stringify({ coinPresentation: 'lightweight' }))
  })
  await openSetup(page)
  await page
    .getByRole('combobox', { name: 'Starting order', exact: true })
    .selectOption('coin')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await expect(page.getByRole('button', { name: 'Flip coin' })).toBeVisible()
  await page.clock.install()
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
  const result = await page.evaluate(() => {
    const button = document.querySelector<HTMLButtonElement>(
      '.order-board .action',
    )!
    button.click()
    button.click()
    return JSON.parse(localStorage.getItem('macallan.cs2.workspace.v2')!).match
  })
  expect(['heads', 'tails']).toContain(result.coin)
  expect(result.first).toBeNull()
  await page.clock.fastForward(coinTiming.reveal - 1)
  await expect(page.locator('.coin-stage')).toHaveAttribute('data-phase', 'flipping')
  await expect(
    page.getByRole('heading', { name: /chooses the order/ }),
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Coin in motion' }),
  ).toBeDisabled()
  await page.reload()
  await page.clock.resume()
  await expect(page.locator('.coin-stage')).toHaveAttribute('data-displayed-face', result.coin)
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await page.getByRole('button', { name: 'Team A', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Could not save')
  const unchanged = await page.evaluate(
    () => JSON.parse(localStorage.getItem('macallan.cs2.workspace.v2')!).match,
  )
  expect(unchanged).toEqual(result)
})

test('tournament setup fits long Turkish names and wider action labels at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./#/cs2/setup')
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await page.locator('#team-A').fill('Kuzey Yıldızı Turnuva Takımı')
  await page.locator('#team-B').fill('İstanbul Şampiyonlar Takımı')
  await page.addStyleTag({ content: '.studio .journey-actions button { font: 18px "DejaVu Sans", sans-serif; }' })
  const actions = page.locator('.journey-actions button')
  await expect(actions).toHaveCount(2)
  for (const action of await actions.all()) {
    await expect(action).toBeEnabled()
    expect(await action.evaluate((el) => el.getBoundingClientRect().right)).toBeLessThanOrEqual(320)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('guided draft, back navigation, resume and safe replacement', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#/cs2')
  await page.getByRole('link', { name: 'New match', exact: true }).click()
  await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue('SAS')
  await page.getByLabel('Entrant 2 · Team name').fill('')
  await page.getByRole('button', { name: 'Choose map pool' }).click()
  await expect(page.getByRole('alert')).toContainText(
    'two different team names',
  )
  await page.getByLabel('Entrant 1 · Team name').fill('Cedar')
  await page.getByLabel('Entrant 2 · Team name').fill('Onyx')
  await page.getByRole('button', { name: 'Choose map pool' }).click()
  await page
    .getByRole('button', { name: /Ancient.*Bomb defusal/ })
    .first()
    .click()
  await expect(
    page.getByRole('button', { name: 'Switch to custom rules' }),
  ).toBeVisible()
  await page.goBack()
  await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue('Cedar')
  await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click()
  await page.reload()
  await page.getByRole('link', { name: 'Continue setup' }).click()
  await page.getByRole('button', { name: 'Switch to custom rules' }).click()
  await page.getByRole('button', { name: 'Choose map pool' }).click()
  await page.getByRole('button', { name: 'Set starting order' }).click()
  await page.getByRole('button', { name: 'Return to setup' }).click()
  await expect(page.getByLabel('Entrant 2 · Team name')).toHaveValue('Onyx')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: 'Flip coin' }).click()
  await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click()
  await page.reload()
  await expect(page.getByText(/Match in progress.*Cedar/)).toBeVisible()
  await page.getByRole('button', { name: 'New match' }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByRole('link', { name: 'Resume match' }).click()
  await expect(page.getByRole('button', { name: 'Flip coin' })).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Team A', exact: true }),
  ).toBeVisible()
})
test('footer, publisher notices, deep-linked maps and Turkish legal page', async ({
  page,
}) => {
  await page.goto('./')
  await expect(
    page
      .getByRole('contentinfo')
      .getByRole('link', { name: 'Dev by macallantheroot' }),
  ).toHaveAttribute('href', 'https://github.com/MacallanTheRoot')
  await expect(page.locator('.riot-notice')).toContainText(
    'Riot Games does not endorse or sponsor',
  )
  await page.getByRole('link', { name: 'CS2', exact: true }).click()
  await page.getByRole('link', { name: 'Mirage', exact: true }).click()
  await expect(page.locator('.map-tile')).toHaveCount(1)
  await page.getByRole('link', { name: 'Credits & Legal' }).click()
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await expect(
    page.getByRole('heading', { name: 'Katkılar ve yasal bilgiler' }),
  ).toBeVisible()
  for (const link of await page.locator('.legal a[href*="/licenses/"]').all()) {
    expect(
      (await page.request.get((await link.getAttribute('href'))!)).status(),
    ).toBe(200)
  }
  await page.screenshot({
    path: screenshots() + '/credits-tr.png',
    fullPage: true,
  })
})
