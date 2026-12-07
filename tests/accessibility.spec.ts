import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { evidence, viewports } from './matrix'
import { mkdir } from 'node:fs/promises'

test('public routes, landmarks and keyboard dialog under the Pages subpath', async ({
  page,
}) => {
  test.setTimeout(90_000) // Run an independent axe audit on each public page.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const hash of [
    '/',
    '/valorant/maps',
    '/league/matches',
    'library',
    'setup/cs2',
    'league',
    'center',
    'credits',
    'pools',
  ]) {
    await page.goto('./#' + hash)
    await expect(page.locator('main h1')).toBeVisible()
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(
      results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      hash,
    ).toEqual([])
  }
  await page.getByLabel('Search maps').fill('d2')
  const opener = page.getByRole('button', { name: 'View details for Dust II' })
  await opener.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(key)
    // A native modal may cycle through browser chrome; outside page controls remain inert.
    expect(
      await dialog.evaluate(
        (el) =>
          el.contains(document.activeElement) ||
          document.activeElement === document.body,
      ),
    ).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  await page.goBack()
  await expect(page.locator('.legal')).toBeVisible()
  await page.goForward()
  await expect(page.getByLabel('Search maps')).toBeVisible()
})

test('Turkish navigation, credits and empty Match Center fit the release matrix', async ({
  page,
}) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Türkçe' }).click()
  const output = evidence() + '/navigation'
  await mkdir(output, { recursive: true })
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height })
    for (const hash of ['credits', 'center']) {
      await page.goto('./#' + hash)
      await expect(page.locator('main h1')).toBeVisible()
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true)
      await expect(page.locator('footer .developer-credit')).toHaveText(
        'Dev by macallantheroot',
      )
      await page.screenshot({
        path: output + '/' + hash + '-' + width + '.png',
        fullPage: true,
      })
    }
  }
})

test('Match Center keeps the native import control inside a 320px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('./#/cs2/matches')
  // Native file inputs size themselves from the platform's font metrics.
  await page.addStyleTag({ content: 'input[type=file] { font: 14px/21px "DejaVu Sans", sans-serif; }' })
  const input = page.locator('.center-import input[type=file]')
  await expect(input).toBeVisible()
  await expect(input).toBeEnabled()
  for (const language of ['English', 'Türkçe']) {
    await page.getByRole('button', { name: language, exact: true }).click()
    expect(await input.evaluate((el) => {
      const label = el.closest('label')!
      return el.getBoundingClientRect().right <= label.getBoundingClientRect().right
    })).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
})

test('official art and publisher notices resolve under the production base', async ({
  page,
}) => {
  await page.goto('./')
  await expect(page).toHaveTitle('Macallan Pick')
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Macallan Pick')
  for (const selector of [
    '.game-entry[href="#/league"] img',
    '.game-entry[href="#/valorant"] img',
  ]) {
    const image = page.locator(selector)
    await image.evaluate((el: HTMLImageElement) => el.decode())
    expect(await image.getAttribute('src')).toMatch(
      /^\/macallan-pick\/assets\//,
    )
  }
  await page.locator('.game-entry[href="#/valorant"]').click()
  await expect(page).toHaveTitle('Macallan Pick — VALORANT')
  await expect(page.getByRole('link', { name: 'Quick Pick' })).toHaveAttribute('href', '#/valorant/quick')
  await page.locator('.wordmark').click()
  await page.locator('.game-entry[href="#/league"]').click()
  await expect(page).toHaveTitle('Macallan Pick — League of Legends')
  const rift = await page
    .locator('.league-hero')
    .evaluate((el) => getComputedStyle(el).backgroundImage)
  expect(rift).toContain('/macallan-pick/assets/map11-')
  expect((await page.request.get(rift.slice(5, -2))).ok()).toBe(true)
  await page.locator('footer a[href="#/legal"]').click()
  for (const language of ['English', 'Türkçe']) {
    await page.getByRole('button', { name: language, exact: true }).click()
    await expect(page.locator('.legal .riot-notice')).toContainText(
      "Macallan Pick isn't endorsed by Riot Games",
    )
    await expect(page.locator('.legal .riot-notice')).toContainText(
      'Riot Games does not endorse or sponsor this project.',
    )
    if (language === 'Türkçe')
      await expect(page.locator('.legal .riot-notice')).toContainText(
        'Yasal Bıdı Bıdı',
      )
    await expect(page.locator('footer .developer-credit')).toHaveAttribute(
      'href',
      'https://github.com/MacallanTheRoot',
    )
  }
  const license = page.getByRole('link', { name: 'MIT kaynak kodu lisansı' })
  const licenseUrl = await license.getAttribute('href')
  expect(licenseUrl).toMatch(/^\/macallan-pick\/assets\//)
  const licenseResponse = await page.request.get(licenseUrl!)
  expect(licenseResponse.ok()).toBe(true)
  expect(await licenseResponse.text()).toContain('Copyright (c) 2026 MacallanTheRoot')
  await expect(page.getByRole('link', { name: 'Görsel ve varlık izinleri' })).toBeVisible()
  for (const link of await page.locator('.legal a[href$=".json"]').all()) {
    expect(
      (await page.request.get((await link.getAttribute('href'))!)).ok(),
    ).toBe(true)
  }
})

test('an invalid Counter-Strike 2 result link offers localized recovery', async ({ page }) => {
  await page.goto('./#shared/invalid')
  await expect(page).toHaveTitle('Macallan Pick — Counter-Strike 2')
  await expect(page.locator('main h1')).toHaveText('Shared historical result')
  await expect(page.getByRole('alert')).toHaveText('This result link is invalid or incomplete.')
  await page.getByRole('button', { name: 'Türkçe', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Bu sonuç bağlantısı geçersiz veya eksik.')
  await page.locator('main a[href="#/cs2/matches"]').click()
  await expect(page).toHaveURL(/#\/cs2\/matches$/)
})
