// The VALORANT catalog stores the reviewed banner without compression. A byte
// range retrieves that member without downloading the entire 510 MB archive.
import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFile, mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { portraitInputs, reviewedChampionCatalogs } from './champion-catalog.mjs'
const { fetch, AbortSignal } = globalThis
const { assets } = JSON.parse(
  await readFile('docs/publisher-assets.json', 'utf8'),
)
const valorant = JSON.parse(await readFile('docs/valorant-map-assets.json', 'utf8'))
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function prepare(asset) {
  let cached
  try {
    cached = await readFile(asset.file)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (cached && digest(cached) === asset.sha256) return
  assert.equal(
    asset.owner,
    'Riot Games',
    'Tracked asset differs from inventory: ' + asset.file,
  )
  const start = asset.storedMemberDataOffset
  const range =
    start === undefined
      ? undefined
      : 'bytes=' + start + '-' + (start + asset.bytes - 1)
  const response = await fetch(asset.source, {
    headers: range ? { Range: range } : {},
    signal: AbortSignal.timeout(45000),
  })
  assert.equal(
    response.status,
    range ? 206 : 200,
    'Unexpected response for ' + asset.title,
  )
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.equal(bytes.length, asset.bytes, asset.title)
  assert.equal(
    digest(bytes),
    asset.sha256,
    'Source changed; review required for ' + asset.title,
  )
  await mkdir(dirname(asset.file), { recursive: true })
  const temp = asset.file + '.' + randomUUID()
  await writeFile(temp, bytes)
  await rename(temp, asset.file)
}

for (const asset of assets) await prepare(asset)
for (let i = 0; i < valorant.assets.length; i += 6)
  await Promise.all(valorant.assets.slice(i, i + 6).map(prepare))

for (const snapshot of await reviewedChampionCatalogs()) {
  const portraits = portraitInputs(snapshot)
  for (let i = 0; i < portraits.length; i += 12)
    await Promise.all(portraits.slice(i, i + 12).map(prepare))
}
