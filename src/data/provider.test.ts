import { it, expect } from 'vitest'
import { bundled, candidates } from './bundled'
import { validateSnapshot, snapshotSchema } from './provider'
import { games, rules } from '../features/games/rules'
import lol from './snapshots/lol.json'
import en from '../locales/en.json'
import tr from '../locales/tr.json'
it.each(games)('validates reviewed %s snapshot', async (game) => {
  const pool = await bundled.load(game, rules[game].pool)
  expect(pool?.maps.length).toBe(game === 'lol' ? 1 : 7)
})
it('refuses empty, duplicate, wrong-scope and unsourced candidates', () => {
  for (const patch of [
    { maps: [] },
    { maps: [...lol.maps, ...lol.maps] },
    { sourceUrls: [] },
    { game: 'cs2' },
  ])
    expect(() =>
      validateSnapshot({ ...lol, ...patch }, 'lol', 'standard'),
    ).toThrow()
})
it('keeps an unverified tournament pool unavailable', async () => {
  expect(await bundled.load('valorant', 'tournament')).toBeUndefined()
})
it('keeps locale keys aligned', () => {
  expect(JSON.stringify(en, (_k, v) => (typeof v === 'string' ? '' : v))).toBe(
    JSON.stringify(tr, (_k, v) => (typeof v === 'string' ? '' : v)),
  )
})
it('resolves the separately reviewed Premier pool', async () => {
  expect((await bundled.load('cs2', 'premier'))?.poolType).toBe('premier')
  expect((await bundled.load('cs2', 'competitive'))?.maps).toHaveLength(13)
})
it('accepts a reviewed event override only in its own event scope', () => {
  const fixture = {
    ...lol,
    poolType: 'tournament',
    tournamentId: 'fixture-event',
  }
  expect(
    validateSnapshot(fixture, 'lol', 'tournament', 'fixture-event').maps,
  ).toEqual(lol.maps)
  expect(() =>
    validateSnapshot(fixture, 'lol', 'tournament', 'other'),
  ).toThrow()
})

it('validates every shipped candidate and rejects ambiguous snapshot identities', () => {
  const identities = candidates.map((raw) => {
    const snapshot = snapshotSchema.parse(raw)
    return JSON.stringify([
      snapshot.game,
      snapshot.poolType,
      snapshot.tournamentId,
    ])
  })
  expect(new Set(identities).size).toBe(identities.length)
})
