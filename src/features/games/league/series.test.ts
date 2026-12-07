import { describe, expect, it } from 'vitest'
import {
  advance,
  blank,
  choices,
  opposite,
  replay,
  setPreset,
  sideChoice,
  slots,
  undo,
  validate,
  type Config,
  type Event,
  type Series,
  type Slot,
} from './series'
import { restoreLeague } from '../../league/store'
const base = blank()
base.teams.A.name = 'Aurora'
base.teams.B.name = 'Ember'
function series(part: Partial<Config> = {}): Series {
  return {
    version: 1,
    id: '7a1c939b-af3c-4ed2-a176-aea71402f638',
    created: '2026-12-07T00:00:00.000Z',
    config: { ...base, ...part },
    events: [],
  }
}
function play(s: Series, winner: Slot) {
  let g = replay(s.config, s.events).current
  if (!g.entitled) {
    s = advance(s, { kind: 'entitle', team: 'A' })
    g = replay(s.config, s.events).current
  }
  s = advance(s, { kind: 'choose', team: g.entitled!, value: 'red' })
  if (s.config.priority === 'independent')
    s = advance(s, {
      kind: 'choose',
      team: opposite(g.entitled!),
      value: 'second',
    })
  return advance(s, { kind: 'win', team: winner })
}
for (const format of ['BO1', 'BO3', 'BO5'] as const)
  describe(format, () => {
    const max = Number(format.slice(2)),
      target = (max + 1) / 2
    for (const length of new Set([target, max]))
      it('stops after ' + length + ' actual games', () => {
        let s = series({ format, next: 'loser' })
        for (let i = 0; i < length; i++)
          s = play(s, i < length - target ? 'B' : 'A')
        const r = replay(s.config, s.events)
        expect(r.games).toHaveLength(length)
        expect(r.champion).toBe('A')
        expect(r.score.A).toBe(target)
        expect(() => advance(s, { kind: 'win', team: 'A' })).toThrow()
        expect(replay(s.config, undo(s).events).champion).toBeNull()
      })
  })
for (const openingTeam of slots)
  for (const v of choices)
    for (const second of choices.filter(
      (o) => sideChoice(o) !== sideChoice(v),
    )) {
      it('independent ' + [openingTeam, v, second].join('/'), () => {
        const s = series(),
          other = opposite(openingTeam)
        const events: Event[] = [
          { kind: 'entitle', team: openingTeam },
          { kind: 'choose', team: openingTeam, value: v },
          { kind: 'choose', team: other, value: second },
        ]
        const r = replay(s.config, events)
        const blue =
          v === 'blue'
            ? openingTeam
            : v === 'red'
              ? other
              : second === 'blue'
                ? other
                : openingTeam
        const first =
          v === 'first'
            ? openingTeam
            : v === 'second'
              ? other
              : second === 'first'
                ? other
                : openingTeam
        expect(r.current).toMatchObject({
          blue,
          first,
          entitled: openingTeam,
          winner: null,
          map: "Summoner's Rift",
        })
        expect(r.score).toEqual({ A: 0, B: 0 })
      })
    }
it.each(slots)('honors coupled priority for %s', (team) => {
  let s = series({ priority: 'coupled' })
  s = advance(s, { kind: 'entitle', team })
  expect(() => advance(s, { kind: 'choose', team, value: 'second' })).toThrow()
  s = advance(s, { kind: 'choose', team, value: 'red' })
  expect(replay(s.config, s.events).current).toMatchObject({
    blue: opposite(team),
    first: opposite(team),
  })
})
it.each(['heads', 'tails'] as const)(
  'locks the persisted %s result',
  (face) => {
    const s = advance(series({ opening: 'coin' }), { kind: 'coin', face })
    expect(replay(s.config, s.events).current.entitled).toBe(
      face === 'heads' ? 'A' : 'B',
    )
    expect(() => undo(s)).toThrow()
    expect(() => advance(s, { kind: 'coin', face })).toThrow()
  },
)
it.each(['winner', 'loser', 'organizer'] as const)(
  'calculates only configured later entitlement: %s',
  (next) => {
    const s = play(series({ next }), 'B')
    expect(replay(s.config, s.events).current.entitled).toBe(
      next === 'organizer' ? null : next === 'winner' ? 'B' : 'A',
    )
  },
)
it('rejects invalid actors, categories, premature outcomes and incompatible presets', () => {
  const s = series()
  expect(() => replay(s.config, [{ kind: 'win', team: 'A' }])).toThrow()
  const start = advance(s, { kind: 'entitle', team: 'B' })
  expect(() =>
    advance(start, { kind: 'choose', team: 'A', value: 'red' }),
  ).toThrow()
  const choice = advance(start, { kind: 'choose', team: 'B', value: 'blue' })
  expect(() =>
    advance(choice, { kind: 'choose', team: 'A', value: 'red' }),
  ).toThrow()
  expect(() => advance(choice, { kind: 'win', team: 'A' })).toThrow()
  expect(undo(choice)).toEqual(start)
  for (const preset of [
    'worlds-2026-sf-final-v1',
    'lec-2026-regular-v3.1',
  ] as const) {
    const c = setPreset(base, preset)
    expect(c.next).toBe('loser')
    expect(() => validate({ ...c, next: 'winner' })).toThrow()
    expect(() => validate({ ...c, format: 'BO1' })).toThrow()
    expect(() => validate({ ...c, priority: 'coupled' })).toThrow()
  }
})
it('uses rank 1 as higher seed and refuses tied or absent ranks', () => {
  const s = series({
    opening: 'seed',
    teams: { A: base.teams.B, B: base.teams.A },
  })
  expect(replay(s.config, []).current.entitled).toBe('B')
  for (const seed of [1, null])
    expect(() =>
      validate({
        ...s.config,
        teams: { ...s.config.teams, A: { ...s.config.teams.A, seed } },
      }),
    ).toThrow()
})
it('validates archives and independently restores a partial selection', () => {
  const s = advance(series({ format: 'BO1' }), { kind: 'entitle', team: 'B' })
  const w = { version: 1, draft: base, active: s, profiles: [], archive: [] }
  expect(restoreLeague(JSON.stringify(w))).toEqual(w)
  expect(() => restoreLeague(JSON.stringify({ ...w, archive: [s] }))).toThrow()
  expect(() => restoreLeague(JSON.stringify({ ...w, version: 2 }))).toThrow()
  expect(() =>
    restoreLeague(
      JSON.stringify({
        ...w,
        active: { ...s, events: [{ kind: 'win', team: 'B' }] },
      }),
    ),
  ).toThrow()
})

it('returns to organizer assignment when leaving an event preset', () => {
  const custom = setPreset(setPreset(base, 'lec-2026-regular-v3.1'), 'custom')
  expect(custom).toMatchObject({
    next: 'organizer',
    opening: 'organizer',
    championDraft: 'standard',
  })
})
