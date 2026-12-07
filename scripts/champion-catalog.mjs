import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir, mkdir, writeFile, rename } from 'node:fs/promises'
import { Buffer } from 'node:buffer'
import path from 'node:path'
import process from 'node:process'

const { fetch, AbortSignal, console } = globalThis
const origin = 'https://ddragon.leagueoflegends.com'
const versionsUrl = origin + '/api/versions.json'
const locales = ['en_US', 'tr_TR']
const versionFormat = /^\d+\.\d+\.\d+$/
const keyFormat = /^[1-9]\d{0,5}$/
const fileFormat = /^[A-Za-z][A-Za-z0-9]*\.png$/
const dir = 'src/data/champions'
const json = async (file) => JSON.parse(await readFile(file, 'utf8'))
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')

function source(version, locale) {
  return `${origin}/cdn/${version}/data/${locale}/champion.json`
}
function dimensions(bytes) {
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(bytes.toString('ascii', 12, 16), 'IHDR')
  const size = bytes.readUInt32BE(16)
  assert.equal(size, bytes.readUInt32BE(20))
  assert(size >= 64 && size <= 160)
  return size
}
function safeLabel(value) {
  assert(typeof value === 'string' && value.trim() && value.length <= 160 && !/[<>\p{Cc}]/u.test(value))
}
export function portraitPath(version, file) {
  assert(versionFormat.test(version) && fileFormat.test(file))
  return `artifacts/publisher-art/league/${version}/${file}`
}
export function portraitInputs(snapshot) {
  return snapshot.champions.map(({ id, portrait }) => ({
    ...portrait,
    title: 'League champion ' + id,
    file: portraitPath(snapshot.version, portrait.file),
    source: `${origin}/cdn/${snapshot.version}/img/champion/${portrait.file}`,
    owner: 'Riot Games',
  }))
}
function validate(snapshot) {
  assert(snapshot.schemaVersion === 1 && versionFormat.test(snapshot.version))
  assert(!Number.isNaN(Date.parse(snapshot.verifiedAt)))
  assert.deepEqual(snapshot.sources, [versionsUrl, ...locales.map((locale) => source(snapshot.version, locale))])
  assert.equal(snapshot.owner, 'Riot Games')
  assert(snapshot.policies.includes('https://www.riotgames.com/en/legal'))
  assert(Array.isArray(snapshot.champions) && snapshot.champions.length >= 100)
  const ids = new Set(), files = new Set()
  for (const { id, token, names, titles, portrait } of snapshot.champions) {
    assert(keyFormat.test(id) && !ids.has(id))
    assert(portrait.file === token + '.png' && fileFormat.test(portrait.file) && !files.has(portrait.file))
    assert(/^[a-f0-9]{64}$/.test(portrait.sha256) && Number.isInteger(portrait.bytes) && portrait.bytes > 32)
    assert(Number.isInteger(portrait.size) && portrait.size >= 64 && portrait.size <= 160)
    for (const locale of locales) {
      safeLabel(names[locale])
      safeLabel(titles[locale])
    }
    ids.add(id)
    files.add(portrait.file)
  }
  return snapshot
}

export async function reviewedChampionCatalogs() {
  const registry = await json(dir + '/versions.json')
  assert(registry.schemaVersion === 1 && Object.hasOwn(registry.versions, registry.current))
  const snapshots = []
  for (const [version, ids] of Object.entries(registry.versions)) {
    assert(versionFormat.test(version))
    const item = validate(await json(`${dir}/${version}.json`))
    assert(item.version === version)
    assert.deepEqual(item.champions.map((c) => c.id), ids)
    snapshots.push(item)
  }
  assert.deepEqual((await readdir(dir)).sort(), ['versions.json', ...snapshots.map(({ version }) => version + '.json')].sort())
  return snapshots
}
export async function checkChampionCatalogs() {
  for (const item of await reviewedChampionCatalogs()) {
    for (const asset of portraitInputs(item)) {
      try {
        const bytes = await readFile(asset.file)
        assert.equal(bytes.length, asset.bytes)
        assert.equal(digest(bytes), asset.sha256)
        assert.equal(dimensions(bytes), asset.size)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
    }
    console.log(`${item.version}: ${item.champions.length} verified standard champions`)
  }
}
async function request(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  assert.equal(response.status, 200, url)
  return response
}
async function stage(requested) {
  const versions = await (await request(versionsUrl)).json()
  const version = requested ?? versions[0]
  assert(versionFormat.test(version) && versions.includes(version))
  const [en, tr] = await Promise.all(locales.map(async (locale) => {
    const data = await (await request(source(version, locale))).json()
    assert(data.version === version && data.type === 'champion')
    return data.data
  }))
  assert.deepEqual(Object.keys(en).sort(), Object.keys(tr).sort())
  const folder = 'artifacts/league-catalog/' + version
  await mkdir(folder + '/portraits', { recursive: true })
  const champions = []
  const rows = Object.values(en).sort((a, b) => Number(a.key) - Number(b.key))
  for (let i = 0; i < rows.length; i += 12) {
    champions.push(...await Promise.all(rows.slice(i, i + 12).map(async (c) => {
      const local = tr[c.id], file = c.image.full
      assert(keyFormat.test(c.key) && local.key === c.key && local.image.full === file && file === c.id + '.png')
      const cache = folder + '/portraits/' + file
      const bytes = Buffer.from(await (await request(`${origin}/cdn/${version}/img/champion/${file}`)).arrayBuffer())
      const size = dimensions(bytes)
      await writeFile(cache, bytes)
      return {
        id: c.key, token: c.id,
        names: { en_US: c.name, tr_TR: local.name },
        titles: { en_US: c.title, tr_TR: local.title },
        portrait: { file, size, bytes: bytes.length, sha256: digest(bytes) },
      }
    })))
  }
  const snapshot = validate({
    schemaVersion: 1, version, verifiedAt: new Date().toISOString(),
    sources: [versionsUrl, ...locales.map((locale) => source(version, locale))],
    owner: 'Riot Games',
    policies: ['https://www.riotgames.com/en/legal', 'https://developer.riotgames.com/docs/lol#data-dragon', 'https://developer.riotgames.com/policies/general'],
    champions,
  })
  const destination = folder + '/candidate.json'
  const temporary = destination + '.new'
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n')
  await rename(temporary, destination)
  console.log(`Staged ${champions.length} champions from ${version} in ${destination}`)
}
if (process.argv[1] && path.resolve(process.argv[1]) === new globalThis.URL(import.meta.url).pathname) {
  if (process.argv[2] === '--candidate') await stage(process.argv[3])
  else await checkChampionCatalogs()
}
