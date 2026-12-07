import { describe, expect, it, vi } from 'vitest'
import { quickMatch } from './quick'
import {
  competitive,
  queueMaps,
  activeDuty,
  premier,
  matchesSearch,
  catalog,
} from './cs2'
import { replay } from '../veto/series'
import {
  choosePosition,
  emptyWorkspace,
  hasDraft,
  recordFlip,
  restore,
  teamFor,
} from '../cs2/match'
import { bundled } from '../../data/bundled'

describe('reviewed CS2 selections', () => {
  it('uses the same stable IDs in both provider and playable pool', async () => {
    expect(
      (await bundled.load('cs2', 'competitive'))?.maps.map((m) => m.id),
    ).toEqual(competitive)
    expect(competitive).toHaveLength(13)
    expect(competitive).toContain('de_cbble')
    expect([...activeDuty, ...premier]).not.toContain('de_cbble')
    for (const id of ['de_boulder', 'de_fachwerk', 'cs_shelter']) {
      expect(competitive).not.toContain(id)
      expect(catalog.find((m) => m.id === id)?.tags).toContain('archived')
    }
    expect(
      matchesSearch(
        catalog.find((m) => m.id === 'de_cbble')!,
        'Cobble',
      ),
    ).toBe(true)
  })
  it.each(['BO1', 'BO3', 'BO5'] as const)(
    'starts %s with current matchmaking and custom rules',
    (format) => {
      const match = quickMatch(['', ''], format, competitive, 'A', [])
      expect(match.config.teams.A.name).toBe('SAS')
      expect(match.config.preset).toBe('custom')
      expect(match.first).toBe('A')
      expect(replay(match.config, match.config.pool, []).next?.kind).toBe('ban')
    },
  )
  it('keeps 2v2 layouts separate and includes starting sides', () => {
    const pool = queueMaps('wingman').map((m) => m.id)
    expect(pool).toHaveLength(8)
    expect(pool).toContain('de_cbble-wingman')
    expect(pool).not.toContain('de_cbble')
    const m = quickMatch(['', ''], 'BO3', pool, 'B', [])
    expect(m.config.mode).toBe('wingman')
    expect(
      replay(m.config, pool, []).plan.filter((s) => s.kind === 'side'),
    ).toHaveLength(3)
  })
  it('restores an old named pool without replacing removed maps', () => {
    const w = emptyWorkspace()
    w.pools = [{ name: 'Club', ids: ['de_boulder', 'de_cache'] }]
    expect(restore(JSON.stringify({ ...w, version: 2 })).pools).toEqual(w.pools)
  })
})

describe('Quick Pick order', () => {
  it('defers the direct coin draw until the order screen', () => {
    const draw = vi.spyOn(crypto, 'getRandomValues')
    try {
      expect(
        quickMatch(['', ''], 'BO1', competitive, 'coin', []),
      ).toMatchObject({
        config: { method: 'coin', coinRule: 'direct' },
        coin: null,
        first: null,
      })
      expect(draw).not.toHaveBeenCalled()
    } finally {
      draw.mockRestore()
    }
  })
  it.each(['A', 'B'] as const)(
    'lets %s start manually or by winning the toss',
    (slot) => {
      for (const pool of [competitive, ['de_cbble']]) {
        const m = quickMatch(['', ''], 'BO1', pool, 'coin', [])
        const revealed = recordFlip(m, slot === 'A' ? 'heads' : 'tails')
        for (const match of [
          choosePosition(revealed, slot),
          quickMatch(['', ''], 'BO1', pool, slot, []),
        ]) {
          const { next } = replay(match.config, pool, [])
          expect(next?.kind).toBe(pool.length === 1 ? 'side' : 'ban')
          expect(teamFor(match, next!.team)).toEqual(match.config.teams[slot])
        }
      }
    },
  )
  it('keeps a map-only single-map decider automatic', () => {
    const m = quickMatch(['', ''], 'BO1', ['ar_baggage'], 'coin', [])
    const match = choosePosition(recordFlip(m, 'tails'), 'B')
    expect(replay(match.config, match.config.pool, []).next).toBeNull()
  })
})

it('preserves a committed coin result and recognizes an untouched legacy draft', () => {
  const w = emptyWorkspace()
  w.draft.teams = {
    A: { name: '', seed: 1, color: '#79a7c9' },
    B: { name: '', seed: 2, color: '#c39a61' },
  }
  const unresolved = quickMatch(
    ['North', 'South'],
    'BO1',
    competitive,
    'coin',
    [],
  )
  w.match = choosePosition(recordFlip(unresolved, 'tails'), 'B')
  const saved = restore(JSON.stringify({ ...w, version: 2 }))
  expect(saved.match).toEqual(w.match)
  expect(hasDraft(saved)).toBe(false)
  saved.draft.teams.A.name = 'Saved entrant'
  expect(hasDraft(saved)).toBe(true)
})
