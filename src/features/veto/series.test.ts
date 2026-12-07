import { it, expect, describe } from 'vitest'
import {
  sequence,
  replay,
  other,
  type Decision,
  type SeriesRules,
} from './series'
import {
  defaults,
  createMatch,
  assignOrder,
  choosePosition,
  recordFlip,
  chooser,
  decide,
  undo,
  resetMatch,
  restore,
  teamFor,
  type Workspace,
} from '../cs2/match'
import { activeDuty, competitive, catalog, workshopUrl } from '../games/cs2'
const config = {
  ...defaults,
  method: 'seed' as const,
  teams: {
    A: { ...defaults.teams.A, name: 'Atlas' },
    B: { ...defaults.teams.B, name: 'Orion' },
  },
}
function finish(rules: SeriesRules, ids: string[]) {
  const actions: Decision[] = []
  let review = replay(rules, ids, actions)
  while (review.next) {
    const step = review.next
    actions.push(
      step.kind === 'side'
        ? { ...step, mapId: review.maps.at(-1)!.mapId, side: 'ct' }
        : { ...step, mapId: review.remaining[0] },
    )
    review = replay(rules, ids, actions)
  }
  return { actions, review }
}
describe.each(['BO1', 'BO3', 'BO5'] as const)('%s generated veto', (format) => {
  const required = Number(format.slice(-1))
  const rules = { ...config, preset: 'custom' as const, format }
  it.each([
    ...Array.from({ length: 52 - required }, (_, i) => required + i),
    64,
  ])('resolves exactly one decider with %i maps', (n) => {
    const ids = Array.from({ length: n }, (_, i) => String(i))
    const { review, actions } = finish(rules, ids)
    expect(review.maps).toHaveLength(required)
    expect(review.remaining).toEqual([])
    expect(review.maps.at(-1)?.owner).toBeNull()
    expect(review.history.filter((e) => e.kind === 'ban')).toHaveLength(
      n - required,
    )
    expect(
      new Set(
        review.history.filter((e) => e.kind !== 'side').map((e) => e.mapId),
      ).size,
    ).toBe(n)
    for (const m of review.maps.filter((m) => m.owner))
      expect(m.ct).toBe(other(m.owner!))
    expect(() =>
      replay(rules, ids, [
        ...actions,
        { kind: 'ban', team: 'A', mapId: ids[0] },
      ]),
    ).toThrow()
  })
  it('rejects too few or duplicate maps', () => {
    expect(() => sequence(rules, required - 1)).toThrow()
    expect(() => replay(rules, ['x', 'x'], [])).toThrow()
  })
})
it('matches both published Major sequences including chooser changes', () => {
  const compact = (format: 'BO1' | 'BO3') =>
    sequence({ ...config, format }, 7)
      .map((s) => s.kind + ('team' in s ? s.team : ''))
      .join(' ')
  expect(compact('BO1')).toBe('banA banA banB banB banB banA decider sideB')
  expect(compact('BO3')).toBe(
    'banA banB pickA sideB pickB sideA banB banA decider sideB',
  )
  expect(() => sequence({ ...config, format: 'BO5' }, 7)).toThrow()
  expect(() => sequence(config, 8)).toThrow()
})
it('rejects out-of-turn, reused, unknown maps and a side decision on the wrong map', () => {
  const [a, b, c] = activeDuty
  const first: Decision = { kind: 'ban', team: 'A', mapId: a }
  const second: Decision = { kind: 'ban', team: 'B', mapId: b }
  expect(() => replay(config, activeDuty, [{ ...first, team: 'B' }])).toThrow()
  expect(() =>
    replay(config, activeDuty, [first, { ...second, mapId: a }]),
  ).toThrow()
  expect(() =>
    replay(config, activeDuty, [first, { ...second, mapId: 'other' }]),
  ).toThrow()
  const pick: Decision = { kind: 'pick', team: 'A', mapId: c }
  expect(() =>
    replay(config, activeDuty, [first, second, { ...pick, mapId: a }]),
  ).toThrow()
  expect(() =>
    replay(config, activeDuty, [
      first,
      second,
      pick,
      { kind: 'side', mapId: a, side: 'ct', team: 'B' },
    ]),
  ).toThrow()
  expect(() =>
    replay(config, activeDuty, [
      first,
      second,
      pick,
      { kind: 'side', mapId: c, side: 'knife', team: 'B' },
    ]),
  ).toThrow()
})
it('handles custom decider policy, both side assignments and map-only sessions', () => {
  const r = {
    ...config,
    preset: 'custom' as const,
    format: 'BO1' as const,
    deciderSide: 'A' as const,
  }
  const id = 'map'
  for (const side of ['ct', 't', 'knife'] as const) {
    const { maps } = replay(
      r,
      [id],
      [{ kind: 'side', team: 'A', side, mapId: id }],
    )
    if (side === 'knife') expect(maps[0].knife).toBe(true)
    else expect(maps[0].ct).toBe(side === 'ct' ? 'A' : 'B')
  }
  expect(
    replay({ ...r, deciderSide: 'knife' }, [id], []).maps[0].knife,
  ).toBeTruthy()
  const short = { ...r, pool: ['ar_baggage'] }
  expect(() => createMatch(short, [])).toThrow('mixed')
  expect(createMatch({ ...short, mode: 'mapOnly' }, []).config.mode).toBe(
    'mapOnly',
  )
  expect(replay({ ...r, mode: 'mapOnly' }, [id], []).next).toBeNull()
})
it('preserves toss and order through undo and reload, and resets only the match', () => {
  const draft = { ...config, method: 'coin' as const }
  let match = createMatch(draft, [])
  expect(() => assignOrder(match, 'B')).toThrow()
  match = recordFlip(match, 'tails')
  expect(chooser(match)).toBe('B')
  expect(() => recordFlip(match, 'heads')).toThrow()
  match = assignOrder(match, 'B')
  expect(teamFor(match, 'A').name).toBe('Orion')
  expect(() => assignOrder(match, 'A')).toThrow()
  match = decide(match, { kind: 'ban', team: 'A', mapId: activeDuty[0] })
  const w: Workspace = {
    version: 3,
    archive: [],
    draft,
    match,
    custom: [],
    pools: [{ name: 'league', ids: activeDuty }],
  }
  expect(restore(JSON.stringify(w))).toEqual(w)
  expect(undo(match)).toEqual({ ...match, decisions: [] })
  expect(resetMatch(w)).toEqual({ ...w, match: null })
  expect(() =>
    restore(JSON.stringify({ ...w, match: { ...match, coin: null } })),
  ).toThrow()
  expect(() => restore(JSON.stringify({ ...w, version: 99 }))).toThrow()
})
it('uses lower seed, requires a distinct seed and validates team names', () => {
  expect(chooser(createMatch(config, []))).toBe('A')
  expect(() =>
    createMatch(
      {
        ...config,
        teams: { A: config.teams.A, B: { ...config.teams.B, seed: 1 } },
      },
      [],
    ),
  ).toThrow('badSeed')
  expect(() =>
    createMatch(
      { ...config, teams: { A: config.teams.A, B: config.teams.A } },
      [],
    ),
  ).toThrow('invalid')
})
it('keeps current pools, variants and catalog ids distinct', () => {
  expect(activeDuty).toHaveLength(7)
  expect(competitive).toHaveLength(13)
  expect(new Set(catalog.map((m) => m.id)).size).toBe(51)
  expect(
    catalog.filter(
      (m) => m.tags.includes('wingman') && !m.tags.includes('archived'),
    ),
  ).toHaveLength(8)
  expect(
    catalog.some(
      (m) => m.id === 'de_ancient_night' && !competitive.includes(m.id),
    ),
  ).toBe(true)
})
it('accepts only Steam Workshop item links', () => {
  expect(
    workshopUrl('https://steamcommunity.com/sharedfiles/filedetails/?id=31337'),
  ).toBe(true)
  for (const url of [
    'https://steamcommunity.com.evil.com/sharedfiles/filedetails/?id=1',
    'javascript:alert(1)',
    'https://steamcommunity.com/id/person',
    'https://user@steamcommunity.com/sharedfiles/filedetails/?id=1',
  ])
    expect(workshopUrl(url)).toBe(false)
})
it('alternates preliminary bans, picks and remaining bans for a ten-map BO5', () => {
  const plan = sequence(
    { ...config, preset: 'custom', format: 'BO5', mode: 'mapOnly' },
    10,
  )
  expect(plan.map((s) => s.kind + ('team' in s ? s.team : '')).join(' ')).toBe(
    'banA banB pickA pickB pickA pickB banA banB banA decider',
  )
})

it('assigns a direct first actor even when the first decision is a Team B decider side', () => {
  const match = createMatch(
    {
      ...config,
      method: 'manual',
      format: 'BO1',
      preset: 'custom',
      pool: [activeDuty[0]],
    },
    [],
  )
  expect(teamFor(choosePosition(match, 'A'), 'B').name).toBe(
    config.teams.A.name,
  )
})

it.each(['heads', 'tails'] as const)(
  'direct toss assigns %s winner the first actual decision',
  (face) => {
    const draft = {
      ...config,
      preset: 'custom' as const,
      method: 'coin' as const,
      coinRule: 'direct' as const,
      format: 'BO1' as const,
      pool: [activeDuty[0]],
      deciderSide: 'B' as const,
    }
    const flipped = recordFlip(createMatch(draft, []), face),
      winner = chooser(flipped)!
    expect(() => choosePosition(flipped, other(winner))).toThrow()
    const ordered = choosePosition(flipped, winner)
    expect(teamFor(ordered, 'B')).toEqual(draft.teams[winner])
    const automatic = choosePosition(
      { ...flipped, config: { ...draft, mode: 'mapOnly' } },
      winner,
    )
    expect(replay(automatic.config, automatic.config.pool, []).next).toBeNull()
  },
)

it.each(['BO1', 'BO3', 'BO5'] as const)(
  'replays %s map-only series across odd and even sizes without a side decision',
  (format) => {
    const rules = {
      ...config,
      preset: 'custom' as const,
      mode: 'mapOnly' as const,
      format,
    }
    for (let n = Number(format.slice(-1)); n <= 51; n++) {
      const pool = Array.from({ length: n }, (_, i) => 'arena-' + i)
      const { review, actions } = finish(rules, pool)
      expect(review.maps).toHaveLength(Number(format.slice(-1)))
      expect(actions.every((a) => a.kind !== 'side')).toBe(true)
      expect(review.history.at(-1)?.kind).toBe('decider')
      expect(replay(rules, pool, actions)).toEqual(review)
    }
  },
)
it.each([null, 0, -1, 1.5, 10000, 2])(
  'never selects a seed winner with invalid or equal seed %s',
  (seed) => {
    const m = createMatch(config, [])
    const malformed = {
      ...m,
      config: {
        ...m.config,
        teams: { ...m.config.teams, A: { ...m.config.teams.A, seed } },
      },
    }
    expect(chooser(malformed)).toBeNull()
    expect(() => assignOrder(malformed, 'A')).toThrow('badSeed')
  },
)
