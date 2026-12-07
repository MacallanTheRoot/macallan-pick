import { expect, test, type Page } from '@playwright/test'
import { coinTiming } from '../src/features/coin/timing'

test.describe.configure({ timeout: 60_000 })

const stage = (page: Page) => page.locator('.coin-stage')
const toss = (page: Page) => page.getByRole('button', { name: 'Flip coin', exact: true })
const base = './#/'
const clockTime = new Date('2026-12-07T11:00:00Z')

async function deterministic(page: Page, heads: boolean) {
  await page.addInitScript((heads) => {
    const random = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (sample) => {
      if (sample instanceof Uint8Array && sample.length === 1) sample[0] = heads ? 1 : 0
      else return random(sample)
      sessionStorage.setItem('toss-count', String(Number(sessionStorage.getItem('toss-count')) + 1))
      return sample
    }
  }, heads)
}
const draws = (page: Page) => page.evaluate(() => Number(sessionStorage.getItem('toss-count')))
async function freeze(page: Page) {
  await page.clock.install({ time: clockTime })
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000))
}
async function leagueCoin(page: Page) {
  await page.goto(base + 'league/quick')
  await page.getByLabel('Rules to use').selectOption('worlds-2026-sf-final-v1')
  await page.getByRole('button', { name: 'Start League series' }).click()
  await expect(toss(page)).toBeVisible()
}
async function headlessWebGL(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('webgl2')
    const available = !!context && !context.isContextLost()
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    return available
  })
}

async function rasterStats(page: Page) {
  // Decode a browser screenshot, so this checks the visible canvas rather than the DOM alone.
  const png = await stage(page).screenshot({ animations: 'allow' })
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + base64)).blob())
    const { width, height } = image
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    image.close()
    const colors = ctx.getImageData(0, 0, width, height).data
    let bright = 0, red = 0, green = 0, redX = 0, greenX = 0
    for (let i = 0; i < colors.length; i += 4) {
      const [r, g, b] = [colors[i], colors[i + 1], colors[i + 2]]
      if (r + g + b > 390) bright++
      if (r > 174 && r > g * 2.2 && r > b * 2.2) { red++; redX += i / 4 % width }
      if (g > 174 && g > r * 2.2 && g > b * 2.2) { green++; greenX += i / 4 % width }
    }
    return { bright, red, green, redX: redX / red, greenX: greenX / green }
  }, png.toString('base64'))
}

test('the scene stays off unrelated routes and only requests the selected GLB', async ({ page }, info) => {
  const modelRequests: string[] = [], sceneRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.glb')) modelRequests.push(new URL(request.url()).pathname)
    if (/\/Scene-[^/]+\.js$/.test(request.url())) sceneRequests.push(request.url())
  })
  await page.goto(base + 'valorant/maps')
  await expect(page.getByRole('heading', { name: 'Map library' })).toBeVisible()
  expect(modelRequests).toEqual([])
  expect(sceneRequests).toEqual([])
  const accelerated = await headlessWebGL(page)
  if (!accelerated) expect(info.project.name).toBe('firefox')
  await page.goto(base + 'valorant/tools/coin')
  await expect(stage(page)).toHaveAttribute('data-coin-renderer', accelerated ? '3d' : 'lightweight', { timeout: 20_000 })
  if (accelerated) {
    await expect.poll(() => modelRequests).toEqual(['/macallan-pick/coins/valorant.glb'])
    expect((await rasterStats(page)).bright).toBeGreaterThan(300)
  }
})

for (const name of ['cs2', 'valorant', 'league', 'classic'] as const) {
  test(name + ' renders distinctive ready and winning faces', async ({ page }, info) => {
    const enabled = await headlessWebGL(page)
    if (!enabled) expect(info.project.name).toBe('firefox')
    await deterministic(page, name === 'league' || name === 'valorant')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    if (name === 'league') await leagueCoin(page)
    else await page.goto(base + (name === 'classic' ? 'cs2' : name) + '/tools/coin')
    if (name === 'classic') {
      await page.getByRole('button', { name: 'Settings', exact: true }).click()
      await page.getByLabel('Coin design').selectOption('classic')
      await page.keyboard.press('Escape')
    }
    await expect(stage(page)).toHaveAttribute('data-coin-renderer', enabled ? '3d' : 'lightweight', { timeout: 20_000 })
    if (enabled) {
      await expect(stage(page).locator('.coin-model canvas')).toBeVisible()
      expect((await rasterStats(page)).bright).toBeGreaterThan(300)
    }
    await toss(page).focus()
    await page.keyboard.press('Enter')
    const face = name === 'classic' || name === 'cs2' ? 'tails' : 'heads'
      await expect(stage(page)).toHaveAttribute('data-displayed-face', face)
    await expect(stage(page)).toHaveAttribute('data-phase', 'revealed')
    await expect(stage(page).locator('.mint.spinning')).toHaveCount(0)
    if (enabled) expect((await rasterStats(page)).bright).toBeGreaterThan(300)
    if (name === 'league') {
      await page.getByRole('button', { name: 'Continue to First Selection' }).click()
      await expect(page.getByRole('heading', { name: 'Demacia chooses' })).toBeVisible()
      await expect(page.getByRole('button', { name: 'First Pick', exact: true })).toBeVisible()
    }
  })
}

test('the committed VALORANT face survives leaving during flight and a subsequent reload', async ({ page }) => {
  await deterministic(page, false)
  await page.goto(base + 'valorant/quick')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  await page.reload()
  await expect(toss(page)).toBeEnabled()
  await freeze(page)
  await toss(page).evaluate((button: HTMLButtonElement) => { button.click(); button.click() })
  await expect(stage(page)).toHaveAttribute('data-phase', 'flipping')
  await expect(stage(page)).not.toHaveAttribute('data-displayed-face', 'tails')
  await expect(page.getByRole('button', { name: 'Reset match' })).toBeDisabled()
  expect(await draws(page)).toBe(1)
  await page.goto(base + 'league')
  await page.clock.runFor(120)
  await expect(page.locator('.league-entrance')).toBeVisible()
  await page.goto(base + 'valorant/coin')
  await page.clock.resume()
  await expect(page.getByRole('status')).toContainText('VALORANT Legion won the toss')
  await expect(stage(page)).toHaveAttribute('data-displayed-face', 'tails')
  await page.reload()
  await expect(stage(page)).toHaveAttribute('data-phase', 'revealed')
  expect(await draws(page)).toBe(1)
})

test('unsupported WebGL and the explicit lightweight preference both settle the committed result', async ({ page }) => {
  const unexpected: string[] = []
  page.on('pageerror', (error) => unexpected.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') unexpected.push(message.text())
  })
  page.on('request', (request) => {
    if (/\/(?:Scene-[^/]+\.js|[^/]+\.glb)$/.test(request.url())) unexpected.push(request.url())
  })
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value(this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
      if (kind.startsWith('webgl')) return null
      return Reflect.apply(get, this, [kind, ...args])
    } })
  })
  await deterministic(page, true)
  await page.goto(base + 'cs2')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  await expect(stage(page)).toHaveAttribute('data-coin-renderer', 'lightweight', { timeout: 20_000 })
  await freeze(page)
  await toss(page).click()
  await page.clock.fastForward(coinTiming.reveal + 10)
  await expect(page.locator('.face-result')).toContainText('Heads')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Coin presentation').selectOption('lightweight')
  await page.keyboard.press('Escape')
  await page.clock.resume()
  await page.reload()
  await expect(stage(page).locator('canvas')).toHaveCount(0)
  await expect(stage(page)).toHaveAttribute('data-displayed-face', 'heads')
  expect(await draws(page)).toBe(1)
  expect(unexpected).toEqual([])
})

test('a throwing WebGL2 probe is cached across coin routes without mounting the renderer', async ({ page }) => {
  const models: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.glb')) models.push(request.url())
  })
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        if (kind === 'webgl2') {
          sessionStorage.setItem('webgl-probes', String(Number(sessionStorage.getItem('webgl-probes')) + 1))
          throw new Error('WebGL2 disabled by the browser')
        }
        return Reflect.apply(original, this, [kind, ...args])
      },
    })
  })
  for (const game of ['cs2', 'valorant']) {
    await page.goto(base + game + '/tools/coin')
    await expect(toss(page)).toBeEnabled()
    await expect(stage(page)).toHaveAttribute('data-coin-renderer', 'lightweight')
    await expect(stage(page).locator('canvas')).toHaveCount(0)
  }
  expect(await page.evaluate(() => sessionStorage.getItem('webgl-probes'))).toBe('1')
  expect(models).toEqual([])
})

test('GLB failure and lost context keep the result independent of the renderer', async ({ page }) => {
  await deterministic(page, false)
  await page.route('**/coins/valorant.glb', (route) => route.abort())
  await page.goto(base + 'valorant/tools/coin')
  await expect(stage(page)).toHaveAttribute('data-coin-renderer', 'lightweight', { timeout: 20_000 })
  await freeze(page)
  await toss(page).click()
  await page.clock.fastForward(coinTiming.reveal + 10)
  await expect(stage(page)).toHaveAttribute('data-displayed-face', 'tails')
  await page.clock.resume()
  await page.unroute('**/coins/valorant.glb')
  await page.reload()
  const accelerated = await headlessWebGL(page)
  await expect(stage(page)).toHaveAttribute('data-coin-renderer', accelerated ? '3d' : 'lightweight', { timeout: 20_000 })
  await freeze(page)
  await toss(page).click()
  if (accelerated) {
    await stage(page).locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const gl = canvas.getContext('webgl2')
      const loss = gl?.getExtension('WEBGL_lose_context')
      if (loss) loss.loseContext()
      else canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    })
  }
  await page.clock.fastForward(coinTiming.reveal + 10)
  await expect(stage(page)).toHaveAttribute('data-coin-renderer', 'lightweight', { timeout: 20_000 })
  await expect(stage(page)).toHaveAttribute('data-displayed-face', 'tails')
  expect(await draws(page)).toBe(2)
})

test('the same modeled standalone coin survives repeated tosses and releases its canvas on navigation', async ({ page }) => {
  await deterministic(page, true)
  await page.goto(base + 'cs2/tools/coin')
  const enabled = await headlessWebGL(page)
  await expect(stage(page)).toHaveAttribute('data-coin-renderer', enabled ? '3d' : 'lightweight', { timeout: 20_000 })
  const modelRequests: string[] = []
  page.on('request', (request) => { if (request.url().endsWith('.glb')) modelRequests.push(request.url()) })
  await freeze(page)
  for (const label of ['Flip coin', 'Draw again', 'Draw again']) {
    await page.getByRole('button', { name: label, exact: true }).evaluate((button: HTMLButtonElement) => {
      button.click()
      button.click()
    })
    await expect(stage(page)).toHaveAttribute('data-phase', 'flipping')
    await page.clock.fastForward(coinTiming.reveal + 10)
    await expect(stage(page)).toHaveAttribute('data-phase', 'revealed')
  }
  expect(await draws(page)).toBe(3)
  expect(modelRequests).toEqual([])
  await page.goto(base + 'cs2/maps')
  await expect(page.locator('.coin-stage, canvas')).toHaveCount(0)
})

for (const face of ['heads', 'tails'] as const) {
  test('a validated asymmetric uploaded logo reads left to right on the ' + face + ' side', async ({ page }) => {
    const enabled = await headlessWebGL(page)
    await deterministic(page, face === 'heads')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(base + 'cs2')
    await page.locator('.quick-branding summary').click()
    const img = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 120
      canvas.height = 80
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#ff1700'
      ctx.fillRect(0, 0, 60, 80)
      ctx.fillStyle = '#05ff29'
      ctx.fillRect(60, 0, 60, 80)
      return canvas.toDataURL('image/png').split(',')[1]
    })
    await page.getByLabel('Upload logo').nth(face === 'heads' ? 0 : 1).setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from(img, 'base64') })
    await expect(page.locator('.quick-name .emblem img')).toHaveCount(1)
    await page.getByRole('button', { name: 'Continue to coin toss' }).click()
    await expect(stage(page)).toHaveAttribute('data-coin-renderer', enabled ? '3d' : 'lightweight', { timeout: 20_000 })
    await toss(page).click()
    await expect(stage(page)).toHaveAttribute('data-displayed-face', face)
    await expect.poll(async () => {
      const { red, green, redX, greenX } = await rasterStats(page)
      return red > 20 && green > 20 && redX < greenX
    }).toBe(true)
  })
}

test('the shared soundtrack follows launch, contact, bounce, settlement and reveal without replay on reload', async ({ page }) => {
  await page.addInitScript(() => {
    const counter = { notes: 0, contexts: 0 }
    Object.defineProperty(window, 'coinAudioCounter', { value: counter })
    // The browser clock is virtual here. Use a running audio device so native
    // output-thread startup cannot race the clock advancement.
    class RunningAudio {
      state = 'running'
      currentTime = 0
      destination = {}
      constructor() { counter.contexts++ }
      createGain() {
        return {
          gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {}, disconnect() {},
        }
      }
      createOscillator() {
        return {
          frequency: { value: 0 },
          connect() {}, disconnect() {},
          start() { counter.notes++ }, stop() {},
        }
      }
    }
    Object.defineProperty(window, 'AudioContext', { value: RunningAudio })
  })
  const counts = () => page.evaluate(() => {
    const counter = Object.getOwnPropertyDescriptor(window, 'coinAudioCounter')!.value as { notes: number; contexts: number }
    return { ...counter }
  })
  await deterministic(page, true)
  await page.goto(base + 'cs2')
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByLabel('Enable sounds')).not.toBeChecked()
  await page.getByLabel('Enable sounds').check()
  await page.getByLabel('Coin presentation').selectOption('lightweight')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Continue to coin toss' }).click()
  expect(await counts()).toEqual({ notes: 0, contexts: 0 })
  await freeze(page)
  await toss(page).click()
  await expect.poll(counts).toEqual({ notes: 0, contexts: 1 })
  let last = 0
  for (const [milestone, notes] of [
    [coinTiming.launch, 4], [coinTiming.impact, 8], [coinTiming.bounce, 12],
    [coinTiming.settle, 14], [coinTiming.reveal, 18],
  ]) {
    await page.clock.fastForward(milestone + 1 - last)
    last = milestone + 1
    await expect.poll(counts).toEqual({ notes, contexts: 1 })
  }
  await expect(stage(page)).toHaveAttribute('data-displayed-face', 'heads')
  await page.clock.resume()
  await page.reload()
  await expect(stage(page)).toHaveAttribute('data-displayed-face', 'heads')
  expect(await counts()).toEqual({ notes: 0, contexts: 0 })
})
