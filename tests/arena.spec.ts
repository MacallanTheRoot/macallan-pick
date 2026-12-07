import { test, expect, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

import { evidence } from './matrix'
const folder = () => evidence() + '/cs2'
async function teams(page: Page) {
  await page.goto('./#setup/cs2')
  await page.getByLabel('Entrant 1 · Team name').fill('Northline')
  await page.getByLabel('Entrant 2 · Team name').fill('Amber Five')
}
test('profile branding survives a swap and reload; seed choice rejects ties and missing seeds', async ({
  page,
}) => {
  await teams(page)
  await page
    .getByText('Tournament options and team branding', { exact: true })
    .click()
  await page.getByLabel('Team tag').first().fill('NTH')
  await page
    .getByRole('combobox', { name: 'Emblem', exact: true })
    .first()
    .selectOption('wolf')
  await page
    .getByRole('button', { name: 'Save or update profile' })
    .first()
    .click()
  await page.getByRole('button', { name: 'Swap teams' }).click()
  await expect(page.getByLabel('Team tag').last()).toHaveValue('NTH')
  await page.reload()
  await page
    .getByText('Tournament options and team branding', { exact: true })
    .click()
  await page
    .getByLabel('Local team profiles')
    .first()
    .selectOption({ label: 'Northline' })
  await expect(
    page.getByRole('combobox', { name: 'Emblem', exact: true }).first(),
  ).toHaveValue('wolf')
  await expect(page.getByLabel('Team tag').first()).toHaveValue('NTH')
  await page.getByLabel('Entrant 2 · Team name').fill('Rivals')
  await page
    .getByRole('combobox', { name: 'Starting order', exact: true })
    .selectOption('seed')
  for (const value of ['1', '']) {
    await page.locator('#seed-B').fill(value)
    await page.getByRole('button', { name: 'Start with this pool' }).click()
    await expect(page.getByRole('alert')).toContainText(/seed/i)
  }
})
test('the committed face stays hidden through motion and is revealed consistently after reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await teams(page)
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install({ time: new Date('2026-12-07T10:00:00Z') })
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
  await page
    .locator('.order-choice .action')
    .evaluate((b: HTMLButtonElement) => {
      b.click()
      b.click()
    })
  await page.clock.runFor(220)
  const coin = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('macallan.cs2.workspace.v2')!).match.coin,
  )
  expect(['heads', 'tails']).toContain(coin)
  await expect(page.locator('.mint.spinning')).toBeVisible()
  await expect(page.locator('.face-result')).toHaveCount(0)
  await expect(
    page.getByRole('heading', { name: /chooses the order/ }),
  ).toHaveCount(0)
  await mkdir(folder(), { recursive: true })
  await page.screenshot({ path: folder() + '/coin-spinning.png' })
  await page.clock.resume()
  await page.reload()
  const winner = coin === 'heads' ? 'Northline' : 'Amber Five'
  await expect(page.locator('.face-result')).toHaveText(
    (coin === 'heads' ? 'Heads' : 'Tails') + ' · ' + winner,
  )
  await expect(page.locator('.mint')).toHaveClass(
    coin === 'tails' ? /reverse/ : /^mint\s*$/,
  )
  await expect(page.getByRole('button', { name: 'Flip coin' })).toHaveCount(0)
  await page.screenshot({ path: folder() + '/coin-revealed.png' })
})
test('custom direct toss, keyboard pending selection, cancel, confirm and undo', async ({
  page,
}) => {
  await teams(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page
    .getByText('Tournament options and team branding', { exact: true })
    .click()
  await page.getByLabel('Rules preset').selectOption('custom')
  await page.getByLabel('Custom coin rule').selectOption('direct')
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: 'Flip coin' }).click()
  await expect(page.locator('.mint.spinning')).toHaveCount(0)
  const winner = await page.evaluate(() => {
    const { config, coin } = JSON.parse(
      localStorage.getItem('macallan.cs2.workspace.v2')!,
    ).match
    return config.teams[coin === 'heads' ? 'A' : 'B'].name
  })
  await expect(page.locator('.face-result')).toContainText(winner)
  await page.getByRole('button', { name: 'Continue to veto' }).click()
  await expect(page.locator('.turn-bar h2')).toContainText(winner)
  const map = page.locator('.arena .map-tile').first()
  await map.focus()
  await page.keyboard.press('Enter')
  await expect(map).toHaveClass(/pending/)
  await expect(page.getByRole('button', { name: 'Confirm ban' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(map).toBeFocused()
  await expect(page.locator('.map-tile.pending')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Confirm ban' })).toBeFocused()
  await page.screenshot({ path: folder() + '/veto-pending.png' })
  await page.keyboard.press('Enter')
  await expect(map).toBeDisabled()
  await expect(map).toHaveClass(/ban/)
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(map).toBeEnabled()
})

for (const mode of ['standard', 'mapOnly']) {
  test('single-map direct coin resolves ' + mode, async ({ page }) => {
    await teams(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByRole('radio', { name: /BO1/ }).check()
    await page.getByRole('link', { name: /Edit map pool/ }).click()
    await page.getByRole('button', { name: 'Clear selection' }).click()
    await page.locator('.map-tile').first().click()
    await page.getByRole('link', { name: /Return to setup/ }).click()
    await page.getByRole('button', { name: 'Switch to custom rules' }).click()
    await page
      .getByText('Tournament options and team branding', { exact: true })
      .click()
    await page.getByLabel('Custom coin rule').selectOption('direct')
    if (mode === 'mapOnly')
      await page.getByLabel('Session mode').selectOption('mapOnly')
    await page.getByRole('button', { name: 'Start with this pool' }).click()
    await page.getByRole('button', { name: 'Flip coin' }).click()
    const winner = await page.evaluate(() => {
      const { config, coin } = JSON.parse(
        localStorage.getItem('macallan.cs2.workspace.v2')!,
      ).match
      return config.teams[coin === 'heads' ? 'A' : 'B'].name
    })
    await expect(page.locator('.face-result')).toContainText(winner)
    if (mode === 'standard') {
      await page.getByRole('button', { name: 'Continue to veto' }).click()
      await expect(page.locator('.turn-bar h2')).toContainText(winner)
      await expect(page.locator('.series-list')).toContainText(
        'Starting side pending',
      )
      await expect(page.locator('.map-tile.decider')).toBeDisabled()
      await page
        .getByRole('button', { name: 'Terrorist (T)', exact: true })
        .click()
    } else await page.getByRole('button', { name: 'View match result' }).click()
    await expect(page.locator('.result-card')).toHaveCount(1)
    if (mode === 'standard')
      await expect(page.locator('.result-card p').last()).toContainText(winner)
    else
      await expect(page.locator('.result-card')).toContainText(
        'Map selection only',
      )
  })
}
