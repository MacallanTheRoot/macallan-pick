import { expect, test, type Locator } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import mapInventory from '../docs/map-assets.json' with { type: 'json' }
import { evidence, viewports } from './matrix'

async function expectPhoto(image: Locator) {
  await expect(image).toBeVisible()
  expect(
    await image.evaluate(async (element: HTMLImageElement) => {
      element.loading = 'eager'
      await element.decode()
      return element.naturalWidth
    }),
  ).toBeGreaterThan(0)
}

test('official full-size and thumbnail map files decode at the Pages base', async ({
  page,
}) => {
  await page.goto('./#pools')
  await expect(page).toHaveURL(/#\/cs2\/maps$/)
  const files = mapInventory
    .filter((item) => item.status === 'verified')
    .flatMap((item) =>
      (item.files ?? []).map((asset) => asset.file.slice('public/'.length)),
    )
  expect(files).toHaveLength(42)
  const decoded = await page.evaluate(
    async (urls) =>
      Promise.all(
        urls.map(async (url) => {
          const image = new Image()
          image.src = new URL(url, location.href).href
          await image.decode()
          return image.naturalWidth
        }),
      ),
    files,
  )
  expect(decoded.every((width) => width > 0)).toBe(true)
  for (const id of [
    'de_cbble',
    'de_mirage',
    'de_nuke',
    'de_inferno',
    'de_dust2',
  ]) {
    await page.goto('./#/cs2/maps/' + id)
    await expectPhoto(page.locator(`[data-map-id=${id}] .map-photo`))
  }
})

test('Quick Pick profiles reset, support neutral names and keep uploaded branding through reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./#library')
  await expect(page).toHaveURL(/#\/cs2$/)
  const names = page.locator('.quick-name textarea')
  const profiles = page.locator('.identity-control select')
  await expect(names.first()).toHaveValue('SAS')
  await expect(names.last()).toHaveValue('Phoenix Connexion')
  for (const name of ['Cobblestone', 'Nuke', 'Mirage'])
    await expectPhoto(
      page
        .locator('.pool-portraits figure')
        .filter({ hasText: name })
        .locator('.map-photo'),
    )
  await profiles.first().selectOption('cs2-fbi')
  await expect(names.first()).toHaveValue('FBI')
  await profiles.first().selectOption('default')
  await expect(names.first()).toHaveValue('SAS')
  await page.getByRole('button', { name: 'Türkçe' }).click()
  await expect(
    page.getByRole('heading', { name: 'Rekabetçi (MM)', exact: true }),
  ).toBeVisible()
  await profiles.last().selectOption('neutral')
  await expect(names.last()).toHaveValue('Takım 2')
  await page.getByRole('button', { name: 'English' }).click()
  const customName = 'North Coast Counter-Strike Tournament Select'
  await names.last().fill(customName)
  await page.locator('.quick-branding summary').click()
  await page
    .getByLabel('Upload logo')
    .last()
    .setInputFiles('public/maps/thumbs/de_nuke.webp')
  await expectPhoto(page.locator('.quick-name .emblem img'))
  await page.screenshot({
    path: evidence() + '/identities/profile-editor-390.png',
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  await page.reload()
  await expect(page.locator('.face-line')).toContainText(customName)
  await expectPhoto(page.locator('.face-line .emblem img'))
})

test('SAS starts T and Phoenix starts CT in the summary, broadcast and image export', async ({
  page,
  context,
}) => {
  await page.goto('./#/cs2')
  await page.getByRole('button', { name: 'SAS starts' }).click()
  await page.getByRole('button', { name: 'Start veto' }).click()
  await expect(page.locator('.turn-bar')).toContainText('SAS')
  await expectPhoto(
    page.locator('.map-tile').filter({ hasText: 'Mirage' }).locator('.map-photo'),
  )
  const observer = await context.newPage()
  await observer.goto('./#/cs2/broadcast')
  await expect(observer.locator('.lineup')).toContainText('Phoenix Connexion')
  for (let i = 0; i < 12; i++) {
    await page
      .locator('.map-tile:enabled')
      .filter({ hasNotText: 'Mirage' })
      .first()
      .click()
    await page.locator('.arena-confirm .action').click()
  }
  const ct = page.getByRole('button', {
    name: 'Counter-Terrorist (CT)',
    exact: true,
  })
  const t = page.getByRole('button', { name: 'Terrorist (T)', exact: true })
  await expect(ct).toBeVisible()
  if ((await page.locator('#assignment-ct').innerText()).startsWith('Phoenix'))
    await ct.click()
  else await t.click()
  await expectPhoto(page.locator('.result-card img.map-photo'))
  await expect(page.locator('.result-card')).toContainText(
    /CT.*Phoenix Connexion/,
  )
  await expect(page.locator('.result-card')).toContainText(/T.*SAS/)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG' }).click()
  const png = await readFile((await (await download).path())!)
  expect(png.readUInt32BE(16)).toBe(1920)
  const usesPhotograph = await page.evaluate(
    async (url) => {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const data = ctx.getImageData(550, 440, 320, 140).data
      const colors = new Set()
      for (let i = 0; i < data.length; i += 4)
        colors.add(data[i] * 65536 + data[i + 1] * 256 + data[i + 2])
      return colors.size > 800
    },
    'data:image/png;base64,' + png.toString('base64'),
  )
  expect(usesPhotograph).toBe(true)
  await expect(observer.locator('.broadcast-grid')).toContainText(
    'Phoenix Connexion',
  )
  await observer.close()
})

test('existing active Alpha and Bravo match loads without a profile ID', async ({
  page,
}) => {
  await page.goto('./#/cs2')
  await page.locator('.quick-name textarea').first().fill('Alpha')
  await page.locator('.quick-name textarea').last().fill('Bravo')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  await page.evaluate(() => {
    const key = 'macallan.cs2.workspace.v2'
    const data = JSON.parse(localStorage.getItem(key)!)
    for (const team of [data.match.config.teams.A, data.match.config.teams.B]) {
      delete team.profileId
      delete team.emblem
      delete team.tag
    }
    localStorage.setItem(key, JSON.stringify(data))
  })
  await page.reload()
  await expect(page.locator('.face-line')).toContainText('Alpha')
  await expect(page.locator('.face-line')).toContainText('Bravo')
})

for (const [width, height] of viewports) {
  test(
    'League emblems and toss stay independent from side selection at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.addInitScript(() => {
        const random = crypto.getRandomValues.bind(crypto)
        Object.defineProperty(crypto, 'getRandomValues', {
          value: (array: Uint8Array<ArrayBuffer>) =>
            array instanceof Uint8Array && array.length === 1
              ? ((array[0] = 1), array)
              : random(array),
        })
      })
      await page.goto('./#/league')
      const names = page.getByLabel('Enter team name')
      await expect(names.first()).toHaveValue('Demacia')
      await expect(names.last()).toHaveValue('Noxus')
      const profile = page.locator('.identity-control select').first()
      await profile.selectOption('league-ionia')
      await expect(names.first()).toHaveValue('Ionia')
      await profile.selectOption('default')
      await page.getByLabel('Who chooses first in Game 1?').selectOption('coin')
      await page.getByRole('button', { name: 'Start League series' }).click()
      await expect(page.locator('[data-coin-game="league"]')).toBeVisible()
      await page.screenshot({
        path: evidence() + '/identities/league-coin-' + width + '.png',
        fullPage: true,
      })
      await page.getByRole('button', { name: 'Flip coin' }).click()
      await page.reload()
      await expect(
        page.getByRole('heading', { name: 'Demacia chooses' }),
      ).toBeVisible()
      await expect(
        page.getByRole('button', { name: 'Red Side', exact: true }),
      ).toHaveAccessibleDescription(/Noxus.*Blue Side/)
      await page.screenshot({
        path: evidence() + '/identities/league-side-' + width + '.png',
        fullPage: true,
      })
      await page.getByRole('button', { name: 'Red Side', exact: true }).click()
      await page
        .getByRole('button', { name: 'First Pick', exact: true })
        .click()
      await expect(page.locator('.league-assigned')).toContainText(
        /Demacia.*Red Side/,
      )
      await expect(page.locator('.league-assigned')).toContainText(
        /Noxus.*Blue Side/,
      )
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)
    },
  )
}
