import { expect, test } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { evidence, viewports } from './matrix'
const output = () => evidence() + '/cs2/map-library'
for (const [width, height] of viewports) {
  test(
    'library photography, filters and review at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height })
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto('./#pools')
      await expect(page.locator('.map-tile')).toHaveCount(51)
      await page.evaluate(() => document.fonts.ready)
      await expect
        .poll(() =>
          page
            .locator('.map-tile .map-photo')
            .first()
            .evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBe(320)
      const measured = await page.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((r) => r.name.includes('/maps/'))
          .map((r) => ({
            file: new URL(r.name).pathname,
            bytes: (r as PerformanceResourceTiming).encodedBodySize,
          })),
      )
      expect(measured.length).toBeGreaterThan(0)
      expect(measured.every((r) => r.file.includes('/thumbs/'))).toBe(true)
      await mkdir(output(), { recursive: true })
      await writeFile(
        output() + '/network-' + width + '.json',
        JSON.stringify(measured, null, 2),
      )
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      await page.screenshot({ path: output() + '/library-' + width + '.png' })
      await page.getByLabel('Search maps').fill('d2')
      await expect(page.locator('.map-tile')).toHaveCount(1)
      await page
        .getByRole('button', { name: 'View details for Dust II' })
        .click()
      await expect(page.getByRole('dialog')).toContainText('de_dust2')
      await page.keyboard.press('Escape')
      await page.getByLabel('Search maps').fill('')
      await page.getByText('More filters', { exact: true }).click()
      await page.getByLabel('Availability').selectOption('archived')
      await expect(page.locator('.map-tile')).toHaveCount(24)
      await page.getByLabel('Sort by').selectOption('az')
      await expect(page.locator('.map-tile').first()).toContainText('Agency')
      await page.getByRole('button', { name: 'Select all matching' }).click()
      await page.getByRole('button', { name: 'Deselect matching' }).click()
      if (width === 390) {
        await page.getByRole('button', { name: 'Review selection (7)' }).click()
        const dialog = page.getByRole('dialog')
        await expect(dialog.locator('li')).toHaveCount(7)
        await dialog
          .getByRole('button', { name: 'Remove Ancient from selection' })
          .click()
        await expect(dialog.locator('li')).toHaveCount(6)
        await page.screenshot({ path: output() + '/selected-mobile.png' })
        await page.keyboard.press('Escape')
      }
      await page.getByRole('button', { name: 'Premier', exact: true }).click()
      await expect(page.locator('.map-tile[aria-pressed=true]')).toHaveCount(7)
      await page.getByRole('button', { name: 'Türkçe' }).click()
      await expect(page.getByLabel('Erişilebilirlik')).toBeVisible()
      expect(errors).toEqual([])
    },
  )
}
test('manage, export and import a named pool without changing the draft on failure', async ({
  page,
}) => {
  await page.goto('./#pools')
  await page.getByText('Save or load a pool', { exact: true }).click()
  const field = page.getByLabel('Pool name', { exact: true })
  await field.fill('Qualifier')
  await page.getByRole('button', { name: 'Save pool', exact: true }).click()
  await field.fill('Final')
  await page.getByRole('button', { name: 'Rename', exact: true }).click()
  await field.fill('Backup')
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click()
  await page.getByRole('button', { name: 'Competitive', exact: true }).click()
  await page.getByRole('button', { name: 'Update', exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export pool JSON' }).click()
  const file = await (await download).path()
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByLabel('Import pool JSON').setInputFiles(file!)
  await page.getByLabel('Saved pools').selectOption('Backup')
  await expect(page.locator('.map-tile[aria-pressed=true]')).toHaveCount(13)
  await page.getByLabel('Import pool JSON').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"script":"bad"}'),
  })
  await expect(page.getByRole('status')).toContainText('Invalid pool file')
  await expect(page.locator('.map-tile[aria-pressed=true]')).toHaveCount(13)
})
test('custom map editor preserves identity through edits and protects referenced maps', async ({
  page,
}) => {
  await page.goto('./#pools')
  await page.locator('summary').filter({ hasText: 'Create custom map' }).click()
  const name = page.getByLabel('Map name', { exact: true }),
    manage = page.getByLabel('Manage local map')
  await name.fill('Depot')
  await page.getByLabel('Custom map mode').selectOption('hostage')
  await page.getByRole('button', { name: 'Add to pool' }).click()
  await manage.selectOption({ label: 'Depot' })
  const id = await manage.inputValue()
  await name.fill('Depot East')
  await page.getByRole('button', { name: 'Update', exact: true }).click()
  await manage.selectOption(id)
  await expect(name).toHaveValue('Depot East')
  await name.fill('Depot West')
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click()
  await manage.selectOption({ label: 'Depot West' })
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(manage.locator('option')).toHaveCount(2)
  await page.getByText('Save or load a pool', { exact: true }).click()
  await page.getByLabel('Pool name', { exact: true }).fill('Local maps')
  await page.getByRole('button', { name: 'Save pool', exact: true }).click()
  await manage.selectOption(id)
  await expect(
    page.getByText('A saved pool uses this map.', { exact: false }),
  ).toBeVisible()
  await expect(
    manage
      .locator('xpath=ancestor::details')
      .getByRole('button', { name: 'Delete' }),
  ).toBeDisabled()
})
test('an approved full-size photo replaces a failed thumbnail', async ({
  page,
}) => {
  await page.route('**/maps/thumbs/de_dust2.webp', (route) => route.abort())
  await page.goto('./#pools/de_dust2')
  const card = page.locator('.map-tile')
  await expect
    .poll(() =>
      card.locator('.map-photo').evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0)
  await page.route('**/maps/de_dust2.webp', (route) => route.abort())
  await page.reload()
  await expect(card.locator('.no-photo')).toContainText('Dust II')
  await expect(card.locator('.no-photo')).toContainText('Photo unavailable')
  await card.click()
  await expect(card).toHaveAttribute('aria-pressed', 'false')
})
test('an active match retains its custom map after a library visit and reload', async ({
  page,
}) => {
  await page.goto('./#pools')
  await page.getByRole('button', { name: 'Clear selection' }).click()
  await page.locator('summary').filter({ hasText: 'Create custom map' }).click()
  await page.getByLabel('Map name', { exact: true }).fill('Depot')
  await page.getByLabel('Custom map mode').selectOption('hostage')
  await page.getByRole('button', { name: 'Add to pool' }).click()
  await page.getByRole('link', { name: /Return to setup/ }).click()
  await page.getByLabel('Entrant 1 · Team name').fill('Green')
  await page.getByLabel('Entrant 2 · Team name').fill('Gold')
  await page.getByRole('radio', { name: /BO1/ }).check()
  await page.getByRole('button', { name: 'Switch to custom rules' }).click()
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: 'Flip coin' }).click()
  await page.goto('./#pools')
  await page.locator('summary').filter({ hasText: 'Create custom map' }).click()
  await page.getByLabel('Manage local map').selectOption({ label: 'Depot' })
  await expect(
    page.getByRole('button', { name: 'Delete', exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Update', exact: true }),
  ).toBeDisabled()
  await page.reload()
  await page.getByRole('link', { name: /Resume match/ }).click()
  await expect(page.getByRole('button', { name: 'Flip coin' })).toHaveCount(0)
})
