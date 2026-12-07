// Run from the project root. Candidate mode writes only to the ignored review directory.
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import process from 'node:process'
import { checkChampionCatalogs } from './champion-catalog.mjs'
const { URL, fetch, AbortSignal, console } = globalThis
const json = async (path) => JSON.parse(await readFile(path, 'utf8'))
const { maps, verifiedAt, schemaVersion } = await json(
  'src/data/cs2-catalog.json',
)
const ids = new Set(maps.map((m) => m.id))
assert(schemaVersion === 1 && /^\d{4}-\d{2}-\d{2}$/.test(verifiedAt))
assert(maps.length && ids.size === maps.length)
const normalized = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
const owners = new Map()
for (const m of maps) {
  for (const term of [m.id, m.name, ...(m.aliases ?? [])]) {
    const key = normalized(term)
    assert(
      key && (!owners.has(key) || owners.get(key) === m.id),
      'Ambiguous map alias: ' + term,
    )
    owners.set(key, m.id)
  }
}
async function inspectImage(file) {
  const bytes = await readFile(file)
  assert(bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')
  const chunk = bytes.toString('ascii', 12, 16)
  let width, height
  if (chunk === 'VP8X') {
    width = 1 + bytes.readUIntLE(24, 3)
    height = 1 + bytes.readUIntLE(27, 3)
  } else {
    assert(chunk === 'VP8 ' && bytes.subarray(23, 26).equals(Buffer.from([0x9d, 0x01, 0x2a])))
    width = bytes.readUInt16LE(26) & 0x3fff
    height = bytes.readUInt16LE(28) & 0x3fff
  }
  assert(width > 0 && height > 0)
  return {
    file, width, height, bytes: bytes.length,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  }
}
const inventory = []
for (const m of maps) {
  assert(
    /^[a-z0-9_-]+$/.test(m.id) &&
      m.name &&
      m.sources.length &&
      m.sources.every((s) => new URL(s).protocol === 'https:'),
  )
  assert(
    typeof m.current === 'boolean' && m.current !== m.tags.includes('archived'),
  )
  assert(new Set(m.tags).size === m.tags.length)
  assert(
    !m.aliases ||
      (new Set(m.aliases).size === m.aliases.length &&
        m.aliases.every(
          (a) =>
            typeof a === 'string' &&
            a.trim() === a &&
            /^[\p{L}\d _-]+$/u.test(a),
        )),
  )
  if (
    m.tags.some((tag) =>
      [
        'active',
        'premier',
        'competitive',
        'casual',
        'retakes',
        'deathmatch',
      ].includes(tag),
    )
  )
    assert(m.current)
  if (m.tags.includes('active') || m.tags.includes('premier'))
    assert(m.tags.includes('competitive'))
  if (m.tags.includes('wingman')) assert(m.mode === 'wingman')
  if (m.levelId) assert(ids.has(m.levelId) && m.mode === 'wingman')
  assert(['defusal', 'hostage', 'wingman', 'arms', 'rush'].includes(m.mode))
  if (m.workshop)
    assert(
      /^https:\/\/steamcommunity\.com\/sharedfiles\/filedetails\/\?id=\d+$/.test(
        m.workshop,
      ),
    )
  if (m.imageSource) {
    assert(
      new URL(m.imageSource).protocol === 'https:' &&
        m.imageOwner?.trim() &&
        new URL(m.imagePermission).protocol === 'https:' &&
        !m.fallbackReason,
    )
  } else assert(m.fallbackReason?.trim() && !m.imageOwner && !m.imagePermission)
  const row = {
    id: m.id,
    verifiedAt,
    candidateSource: m.imageSource ? undefined : (m.workshop ?? m.sources[0]),
    status: m.imageSource ? 'verified' : 'withheld',
    reason: m.fallbackReason,
  }
  if (m.imageSource) {
    Object.assign(row, {
      category: 'CS2 map photograph and thumbnail',
      restrictions: 'Noncommercial fan-work composition; publisher retains rights.',
      source: m.imageSource,
      owner: m.imageOwner,
      permission: m.imagePermission,
      view: m.imageView,
      files: [],
    })
    for (const prefix of ['', 'thumbs/']) {
      row.files.push(await inspectImage('public/maps/' + prefix + m.id + '.webp'))
    }
  }
  if (m.emblemSource) {
    assert(m.emblemSource === m.id + '.png' && m.imageOwner && m.imagePermission)
    const file = await inspectImage('public/map-emblems/' + m.id + '.webp')
    assert(Math.max(file.width, file.height) === 96)
    row.emblem = {
      status: 'verified',
      source: 'https://raw.githubusercontent.com/MurkyYT/cs2-map-icons/f187cf861fe87e08e4292349904ddebac905fa9a/images/' + m.emblemSource,
      owner: m.imageOwner,
      permission: m.imagePermission,
      verifiedAt,
      file,
    }
  }
  inventory.push(row)
}
const expected = maps
  .filter((m) => m.imageSource)
  .map((m) => m.id + '.webp')
  .sort()
for (const dir of ['public/maps', 'public/maps/thumbs'])
  assert.deepEqual(
    (await readdir(dir))
      .filter((f) => dir !== 'public/maps' || f !== 'thumbs')
      .sort(),
    expected,
  )
assert.deepEqual(
  (await readdir('public/map-emblems')).sort(),
  maps.filter((m) => m.emblemSource).map((m) => m.id + '.webp').sort(),
)
for (const [tag, file] of [
  ['active', 'cs2'],
  ['premier', 'cs2-premier'],
  ['competitive', 'cs2-competitive'],
]) {
  const snap = await json('src/data/snapshots/' + file + '.json')
  assert(
    snap.lastVerifiedAt === verifiedAt && snap.effectiveDate <= verifiedAt,
    'Stale review dates',
  )
  assert(
    snap.game === 'cs2' &&
      snap.poolType === (tag === 'active' ? 'active-duty' : tag),
  )
  assert(
    snap.sourceUrls.length &&
      snap.sourceUrls.every((s) => new URL(s).protocol === 'https:'),
  )
  assert(!('maps' in snap), 'Queue membership belongs in the catalog')
  assert(maps.some((m) => m.current && m.tags.includes(tag)))
}
const inventoryFile = 'docs/map-assets.json'
if (process.argv.includes('--inventory'))
  await writeFile(inventoryFile, JSON.stringify(inventory, null, 2) + '\n')
else
  assert.deepEqual(
    JSON.parse(JSON.stringify(inventory)),
    await json(inventoryFile),
    'Regenerate and review the asset inventory',
  )
const valorantPools = (await Promise.all(
  (await readdir('src/data/snapshots'))
    .filter((file) => file.startsWith('valorant'))
    .map((file) => json('src/data/snapshots/' + file)),
))
const standard = valorantPools.find((pool) => pool.poolType === 'standard')
const standardNames = new Map(standard.maps.map(({ id, name }) => [id, name]))
const poolKeys = new Set()
for (const pool of valorantPools) {
  const key = pool.tournamentId ?? pool.poolType
  assert(!poolKeys.has(key))
  poolKeys.add(key)
  assert(pool.schemaVersion === 1 && pool.game === 'valorant')
  assert((pool.poolType === 'tournament') === Boolean(pool.tournamentId))
  assert(pool.lastVerifiedAt === verifiedAt && pool.effectiveDate <= verifiedAt)
  assert(pool.sourceUrls.length && pool.sourceUrls.every((s) => new URL(s).protocol === 'https:'))
  assert(pool.maps.length && new Set(pool.maps.map(({ id }) => id)).size === pool.maps.length)
  assert(pool.maps.every(({ id, name }) => standardNames.get(id) === name))
  if (pool.poolType !== 'standard') assert.equal(pool.maps.length, 7)
}
const otherMaps = await json('src/data/valorant-other-maps.json')
assert(otherMaps.schemaVersion === 1 && otherMaps.lastVerifiedAt === verifiedAt)
assert.equal(new Set(otherMaps.maps.map(({ id }) => id)).size, otherMaps.maps.length)
assert(otherMaps.maps.every(({ id, sourceUrl }) => !standardNames.has(id) && new URL(sourceUrl).protocol === 'https:'))
const valorantAssets = await json('docs/valorant-map-assets.json')
assert.equal(valorantAssets.schemaVersion, 1)
assert.equal(valorantAssets.assets.length, standardNames.size * 2)
assert.equal(new Set(valorantAssets.assets.map(({ file }) => file)).size, valorantAssets.assets.length)
for (const id of standardNames.keys()) {
  const assets = valorantAssets.assets.filter((asset) => asset.mapId === id)
  assert.equal(assets.length, 2)
  for (const asset of assets) {
    assert(asset.owner === 'Riot Games' && asset.verifiedAt === verifiedAt)
    assert(asset.policies.includes('https://www.riotgames.com/en/legal'))
    assert.equal(new URL(asset.originalSource).hostname, 'cmsassets.rgpub.io')
    assert(asset.source.startsWith(asset.originalSource + '&'))
    assert.match(asset.file, new RegExp('^artifacts/publisher-art/valorant/' + id + '-(360|720|900)\\.webp$'))
    assert.match(asset.sha256, /^[a-f0-9]{64}$/)
    assert(asset.width > 0 && asset.height > 0 && asset.bytes > 0)
    try {
      const actual = await inspectImage(asset.file)
      for (const key of ['width', 'height', 'bytes', 'sha256']) assert.equal(actual[key], asset[key])
    } catch (error) {
      // A source-only checkout acquires and verifies the pinned bytes in prebuild.
      if (error.code !== 'ENOENT') throw error
    }
  }
}
await checkChampionCatalogs()
console.log(standardNames.size + ' VALORANT standard maps, ' + otherMaps.maps.length + ' other-mode entries, ' + valorantAssets.assets.length + ' reviewed renditions')
if (process.argv.includes('--candidate')) {
  const url =
    'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=730&count=100&maxlength=0&feeds=steam_community_announcements'
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  assert(response.ok)
  const { appnews } = await response.json()
  assert(
    appnews.appid === 730 &&
      Array.isArray(appnews.newsitems) &&
      appnews.newsitems.length,
  )
  const releases = appnews.newsitems
    .filter(
      (item) =>
        item.appid === 730 &&
        item.feedname === 'steam_community_announcements' &&
        /map|wingman|rotation/i.test(item.contents),
    )
    .map(({ gid, title, date, contents }) => ({ gid, title, date, contents }))
  assert(releases.length)
  await mkdir('artifacts/catalog', { recursive: true })
  await writeFile(
    'artifacts/catalog/candidate-' + Date.now() + '.json',
    JSON.stringify({ url, reviewRequired: true, releases }, null, 2),
    { flag: 'wx' },
  )
}
console.log(
  maps.length + ' entries, ' + expected.length + ' verified photographs',
)
