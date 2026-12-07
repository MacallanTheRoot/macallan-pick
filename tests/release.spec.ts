import { expect, test, type Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import catalog from '../src/data/cs2-catalog.json' with { type: 'json' }
import { evidence, viewports } from './matrix'
const dir = () => evidence() + '/cs2'
const key = 'macallan.cs2.workspace.v2'
const local = 'local-98989898-9898-4989-8989-989898989898'
const teamA = 'Northline International Championship Contenders'
const teamB = 'Amber Five'
const maps = [
  {
    id: local,
    name: 'Foundry Championship Long Hall and Observation Deck',
    mode: 'defusal',
  },
  ...['de_nuke', 'de_mirage', 'de_anubis', 'de_thera'].map((id) => {
    const { name, mode } = catalog.maps.find((m) => m.id === id)!
    return { id, name, mode }
  }),
]
const config = {
  teams: {
    A: { name: teamA, seed: 1, color: '#79a7c9' },
    B: { name: teamB, seed: 2, color: '#c39a61' },
  },
  format: 'BO5',
  pool: maps.map((m) => m.id),
  preset: 'custom',
  mode: 'standard',
  deciderSide: 'knife',
  method: 'manual',
}
async function file(page: Page, value: unknown) {
  await page
    .getByLabel('Choose a match or configuration JSON file')
    .setInputFiles({
      name: 'match.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    })
}
async function download(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  return await event
}
test('migrates v2, archives frozen BO5, exports offline PNG and round trips result and setup', async ({
  page,
  browserName,
  context,
}) => {
  await mkdir(dir(), { recursive: true })
  await page.goto('./#center')
  await expect(
    page.getByText('No match in progress.', { exact: false }),
  ).toBeVisible()
  await page.screenshot({ path: dir() + '/empty-center.png', fullPage: true })
  const logo = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 100
    canvas.height = 100
    const c = canvas.getContext('2d')!
    c.fillStyle = '#3475a1'
    c.fillRect(0, 0, 100, 100)
    c.fillStyle = '#fff'
    c.font = 'bold 64px sans-serif'
    c.fillText('N', 22, 72)
    return canvas.toDataURL('image/webp')
  })
  const photo = await page.evaluate(async () => {
    const image = new Image()
    image.src = new URL('maps/de_dust2.webp', document.baseURI).href
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = Math.round((image.height * 600) / image.width)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/webp', 0.76)
  })
  const draft = {
    ...config,
    teams: { ...config.teams, A: { ...config.teams.A, logo } },
  }
  await page.evaluate(
    ({ key, draft, map, photo }) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          draft,
          custom: [{ ...map, image: photo }],
          pools: [{ name: 'League pool', ids: draft.pool }],
          profiles: [draft.teams.A],
          match: { config: draft, first: 'A', coin: null, decisions: [] },
        }),
      ),
    { key, draft, map: maps[0], photo },
  )
  await page.reload()
  await page.getByRole('link', { name: 'Resume match' }).click()
  for (let i = 0; i < 4; i++) {
    await page.locator('.arena .map-tile:enabled').first().click()
    await page.getByRole('button', { name: 'Confirm pick' }).click()
    await page
      .getByRole('button', { name: 'Counter-Terrorist (CT)', exact: true })
      .click()
  }
  await expect(page.locator('.result-card')).toHaveCount(5)
  await expect(page.locator('.result-card').last()).toContainText('Thera')
  await expect(page.locator('.result-card').last()).toContainText('Knife round')
  await page.getByText('Rules, starting order and veto history').click()
  await expect(page.locator('.history li')).toHaveCount(10)
  await page.screenshot({
    path: dir() + '/expanded-result.png',
    fullPage: true,
  })
  await page.getByText('Rules, starting order and veto history').click()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.history li').first()).toBeVisible()
  if (browserName === 'chromium')
    await page.pdf({
      path: dir() + '/planned-series.pdf',
      format: 'A4',
      printBackground: true,
    })
  await page.emulateMedia({ media: 'screen' })
  const exported = JSON.parse(
    await readFile(
      (await (await download(page, 'Export JSON')).path())!,
      'utf8',
    ),
  )
  expect(exported.session.snapshot[0].image).toEqual(photo)
  await context.setOffline(true)
  const poster = await download(page, 'Download PNG')
  await poster.saveAs(dir() + '/veto-bo5.png')
  const png = await readFile(dir() + '/veto-bo5.png')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1920, 1080])
  await context.setOffline(false)
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Match center' })
    .click()
  await page.getByRole('button', { name: 'Move to archive' }).click()
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    key,
  )
  expect(saved.version).toBe(3)
  expect(saved.profiles[0].logo).toEqual(logo)
  expect(saved.pools[0].ids).toEqual(config.pool)
  expect(saved.archive).toHaveLength(1)
  await page.getByRole('button', { name: 'Start rematch' }).click()
  await expect(page.locator('.order-board')).toBeVisible()
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Match center' })
    .click()
  const records = page.locator('.center-card')
  await expect(records).toHaveCount(2)
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true)
    await page.screenshot({
      path: dir() + '/center-' + width + '.png',
      fullPage: true,
    })
  }
  const configDownload = page.waitForEvent('download')
  await records
    .last()
    .getByRole('button', { name: 'Export configuration' })
    .click()
  const setup = JSON.parse(
    await readFile((await (await configDownload).path())!, 'utf8'),
  )
  await file(page, setup)
  page.once('dialog', (d) => d.dismiss())
  await page.getByRole('button', { name: 'Create draft from file' }).click()
  await expect(records.first()).toContainText('In progress')
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Create draft from file' }).click()
  await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue(teamA)
  await page.getByLabel('Entrant 1 · Team name').fill('Renamed entrant')
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Match center' })
    .click()
  await file(page, exported)
  await expect(
    page.getByRole('button', { name: 'Restore archived result' }),
  ).toBeVisible()
  await page.screenshot({ path: dir() + '/import-preview.png', fullPage: true })
  await page.getByRole('button', { name: 'Restore archived result' }).click()
  await expect(records).toHaveCount(4)
  await records.last().getByRole('link', { name: 'View match result' }).click()
  await expect(page.locator('.lineup')).toContainText(teamA)
  await expect(
    page.getByRole('button', { name: 'Undo', exact: true }),
  ).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.result-card').first()).toContainText(maps[0].name)
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Match center' })
    .click()
  for (const confirm of [false, true]) {
    page.once('dialog', (d) => (confirm ? d.accept() : d.dismiss()))
    await records
      .last()
      .getByRole('button', { name: 'Delete archived match' })
      .click()
    await expect(records).toHaveCount(confirm ? 3 : 4)
  }
  await records.filter({ hasText: 'Draft' }).getByRole('link').click()
  page.once('dialog', (d) => d.dismiss())
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue(
    'Renamed entrant',
  )
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).match.config.teams.A.name,
      key,
    ),
  ).toBe(teamA)
  page.once('dialog', (d) => d.accept())
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await expect(page.locator('.lineup')).toContainText('Renamed entrant')
})

test('imports full catalog pool and completes a 51-map map-only veto', async ({
  page,
}) => {
  test.setTimeout(90000)
  const snapshot = catalog.maps.map(({ id, name, mode }) => ({
    id,
    name,
    mode,
  }))
  await page.goto('./#center')
  await file(page, {
    schemaVersion: 2,
    game: 'cs2',
    kind: 'configuration',
    snapshot,
    config: {
      ...config,
      format: 'BO1',
      pool: snapshot.map((m) => m.id),
      mode: 'mapOnly',
    },
  })
  await page.getByRole('button', { name: 'Create draft from file' }).click()
  await page.getByRole('button', { name: 'Start with this pool' }).click()
  await page.getByRole('button', { name: teamA, exact: true }).click()
  for (let i = 0; i < 50; i++) {
    await page.locator('.map-tile:enabled').first().click()
    await page.getByRole('button', { name: 'Confirm ban' }).click()
  }
  await expect(page.locator('.result-card')).toContainText('Map selection only')
})

test('rejects incompatible files without changing progress; preserves unknown workspace bytes', async ({
  page,
}) => {
  await page.goto('./#center')
  const base = {
    schemaVersion: 2,
    game: 'cs2',
    kind: 'configuration',
    config,
    snapshot: maps,
  }
  for (const input of [
    { ...base, game: 'lol' },
    { ...base, schemaVersion: 9 },
    { ...base, snapshot: [] },
    { ...base, snapshot: Array.from({ length: 2049 }, () => maps[0]) },
    { ...base, config: { ...config, preset: 'major' } },
    {
      ...base,
      config: {
        ...config,
        teams: { ...config.teams, A: { ...config.teams.A, name: '<script>' } },
      },
    },
    {
      ...base,
      snapshot: [
        { ...maps[0], image: 'https://example.invalid/x.png' },
        ...maps.slice(1),
      ],
    },
    {
      ...base,
      kind: 'result',
      session: {
        config,
        first: 'A',
        coin: null,
        decisions: [{ kind: 'ban', team: 'B', mapId: local }],
        snapshot: maps,
      },
    },
  ]) {
    await file(page, input)
    await expect(page.getByRole('alert')).toContainText('Could not import')
    await expect(
      page.getByRole('button', { name: 'Create draft from file' }),
    ).toHaveCount(0)
  }
  await page.evaluate((key) => localStorage.setItem(key, '{"version":99}'), key)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('unsupported version')
  await page.getByRole('button', { name: 'New match' }).click()
  expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
    '{"version":99}',
  )
})

test('one writable tab, legacy sheet migration, unavailable storage', async ({
  page,
  context,
}) => {
  await page.goto('./#/cs2')
  const sheet = {
    version: 1,
    game: 'cs2',
    format: 'BO1',
    teamA: 'Old North',
    teamB: 'Old South',
    side: 'ct',
    pickOrder: null,
    firstSelection: null,
  }
  await page.evaluate(
    (sheet) => localStorage.setItem('macallan.sheet.v1', JSON.stringify(sheet)),
    sheet,
  )
  await page.reload()
  await page.getByRole('link', { name: 'Continue setup' }).click()
  await expect(page.getByLabel('Entrant 1 · Team name')).toHaveValue(
    'Old North',
  )
  const second = await context.newPage()
  await second.goto('./#setup/cs2')
  await second.getByLabel('Entrant 1 · Team name').fill('Conflicting edit')
  await expect(second.getByRole('alert')).toContainText('Another tab')
  await page.getByLabel('Entrant 1 · Team name').fill('Saved North')
  await expect(second.getByRole('alert')).toContainText(
    'changed in another tab',
  )
  await page.close()
  await second.getByRole('button', { name: 'Reload workspace' }).click()
  await expect(second.getByLabel('Entrant 1 · Team name')).toHaveValue(
    'Saved North',
  )
  expect(
    await second.evaluate(() =>
      JSON.parse(localStorage.getItem('macallan.sheet.v1')!),
    ),
  ).toEqual(sheet)
  await second.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException('denied', 'SecurityError')
    }
  })
  await second.reload()
  await expect(second.getByRole('alert')).toContainText(
    'Local saving is unavailable',
  )
})

test('quota-limited recovery retains original bytes until a downloaded backup is confirmed', async ({
  page,
}) => {
  await page.goto('./#/cs2')
  await page.evaluate((k) => localStorage.setItem(k, '{broken'), key)
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, value) {
      if (k.endsWith('.recovery'))
        throw new DOMException('full', 'QuotaExceededError')
      return write.call(this, k, value)
    }
  })
  await page.reload()
  await page.getByRole('button', { name: 'Back up and recover setup' }).click()
  const restore = page.getByRole('button', {
    name: 'Recover using downloaded backup',
  })
  await expect(restore).toBeDisabled()
  await page.screenshot({ path: dir() + '/storage-recovery.png' })
  const backup = await download(page, 'Download workspace backup')
  expect(await readFile((await backup.path())!, 'utf8')).toBe('{broken')
  page.once('dialog', (d) => d.dismiss())
  await restore.click()
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBe(
    '{broken',
  )
  page.once('dialog', (d) => d.accept())
  await restore.click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(
    await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)!).version,
      key,
    ),
  ).toBe(3)
})
