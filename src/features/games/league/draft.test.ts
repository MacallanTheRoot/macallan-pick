import { describe, expect, it } from 'vitest'
import { availability, catalogVersion, draftComplete, draftTurn, planDraft, roster } from './draft'
import {
  advance, blank, checkRecord, replay, rewindDraft, setPreset, undo, updateClock, validate,
  type Config, type Series,
} from './series'
import { importSeries, readSeriesShare, shareSeries } from '../../league/exchange'
import { decodeShare, encodeShare } from '../../broadcast/shareToken'
import en from '../../../locales/en.json'
import tr from '../../../locales/tr.json'

const at = Date.UTC(2026, 11, 7, 12)
const patch = catalogVersion
function blankSeries(config: Config): Series {
  return { version: 1, id: crypto.randomUUID(), created: new Date(at).toISOString(), config, events: [] }
}
function settings(format: Config['format'], mode: NonNullable<Config['drafting']>['mode'], timer = 0): Config {
  return { ...blank(), format, next: 'loser', drafting: { patch, mode, timer, disabled: [] } }
}
function nextGame(s: Series, category: 'side' | 'order' = 'side') {
  let current = replay(s.config, s.events).current
  if (!current.entitled) s = advance(s, { kind: 'entitle', team: 'A' }, at)
  current = replay(s.config, s.events).current
  const team = current.entitled!, other = team === 'A' ? 'B' : 'A'
  s = advance(s, { kind: 'choose', team, value: category === 'side' ? 'red' : 'first' }, at)
  return advance(s, { kind: 'choose', team: other, value: category === 'side' ? 'second' : 'blue' }, at)
}
function draft(s: Series) {
  return replay(s.config, s.events).current.draft!
}
function fill(s: Series) {
  for (;;) {
    const d = draft(s)
    const turn = draftTurn(d)
    if (!turn) return s
    const id = roster[patch].find((id) => availability(d, id) === 'available')!
    s = advance(s, { kind: 'draft', action: turn.action, team: turn.team, id }, at)
  }
}
const file = (value: unknown) => new File([JSON.stringify(value)], 'league.json')

describe('tournament draft', () => {
  it('uses First Pick through all four phases when first pick plays Red Side', () => {
    const s = nextGame(blankSeries(settings('BO3', 'standard')))
    const { current } = replay(s.config, s.events)
    expect(current).toMatchObject({ blue: 'B', first: 'A', category: 'side', entitled: 'A' })
    expect(current.draft?.plan).toEqual(planDraft('A'))
    expect(current.draft?.plan.map(({ team }) => team).join('')).toBe('ABABABABBAABBABABAAB')
    expect(planDraft('B').map(({ team }) => team).join('')).toBe('BABABABAABB AABABABBA'.replaceAll(' ', ''))
  })
  it('lets the second actor choose side when the entitled team chooses draft order', () => {
    const s = nextGame(blankSeries(settings('BO1', 'standard')), 'order')
    expect(replay(s.config, s.events).current).toMatchObject({ blue: 'B', first: 'A', category: 'order' })
  })
  it.each(['BO1', 'BO3', 'BO5'] as const)('finishes %s using results entered by the organizer', (format) => {
    let s = nextGame(blankSeries(settings(format, 'standard')))
    const wins = (Number(format.slice(-1)) + 1) / 2
    for (let i = 0; i < wins; i++) {
      expect(() => advance(s, { kind: 'win', team: 'A' }, at)).toThrow('wrongTurn')
      s = fill(s)
      const played = draft(s)
      expect(draftComplete(played)).toBe(true)
      expect(played.restricted).toHaveLength(0)
      for (const team of ['A', 'B']) for (const action of ['ban', 'pick'])
        expect(played.locks.filter((item) => item.team === team && item.action === action)).toHaveLength(5)
      s = advance(s, { kind: 'win', team: 'A' }, at)
      if (i + 1 < wins) {
        expect(replay(s.config, s.events).current.entitled).toBe('B')
        s = nextGame(s)
      }
    }
    expect(replay(s.config, s.events)).toMatchObject({ champion: 'A', score: { A: wins, B: 0 } })
    expect(() => advance(s, { kind: 'win', team: 'B' }, at)).toThrow('finished')
  })
  it('rejects wrong actors, duplicate or unavailable ids and standard bans reused in a game', () => {
    const config = settings('BO1', 'standard')
    const [disabled, id, next] = roster[patch]
    config.drafting!.disabled = [disabled]
    let s = nextGame(blankSeries(config))
    const ban = { kind: 'draft', team: 'A', action: 'ban', id } as const
    expect(() => advance(s, { ...ban, team: 'B' }, at)).toThrow('wrongTurn')
    expect(() => advance(s, { ...ban, id: disabled }, at)).toThrow('championUnavailable')
    s = advance(s, ban, at)
    expect(() => advance(s, { ...ban, team: 'B' }, at)).toThrow('championUnavailable')
    expect(() => advance(s, { ...ban, id: next, team: 'B', action: 'pick' }, at)).toThrow('wrongTurn')
    const reverted = undo(s, at)
    expect(draft(reverted).locks).toEqual([])
  })
  it('never permits a pick from a current ban or a second pick of the same champion', () => {
    let s = nextGame(blankSeries(settings('BO3', 'standard')))
    for (const id of roster[patch].slice(0, 6)) {
      const { team, action } = draftTurn(draft(s))
      s = advance(s, { kind: 'draft', team, action, id }, at)
    }
    const { team, action } = draftTurn(draft(s))
    expect(() => advance(s, { kind: 'draft', team, action, id: roster[patch][0] }, at)).toThrow('championUnavailable')
    const id = roster[patch][6]
    s = advance(s, { kind: 'draft', team, action, id }, at)
    const next = draftTurn(draft(s))
    expect(() => advance(s, { kind: 'draft', team: next.team, action: next.action, id }, at)).toThrow('championUnavailable')
  })
  it.each(['BO1', 'BO3', 'BO5'] as const)('accumulates hard Fearless picks, excluding normal bans, in %s', (format) => {
    let s = nextGame(blankSeries(settings(format, 'fearless')))
    const max = Number(format.slice(-1))
    for (let i = 0; i < max; i++) {
      expect(draft(s).restricted).toHaveLength(i * 10)
      s = fill(s)
      const g = draft(s)
      const winner = i % 2 === 0 ? 'A' : 'B'
      s = advance(s, { kind: 'win', team: winner }, at)
      if (i < max - 1) {
        s = nextGame(s)
        for (const lock of g.locks) {
          expect(availability(draft(s), lock.id)).toBe(lock.action === 'pick' ? 'fearless' : 'available')
          if (lock.action === 'pick') expect(draft(s).restricted).toContainEqual({
            id: lock.id, game: i + 1, team: lock.team, reason: 'fearless',
          })
        }
      }
    }
    expect(replay(s.config, s.events).champion).toBe('A')
  })
  it('supports an explicit custom rule carrying bans instead of picks', () => {
    const c = settings('BO3', 'custom')
    c.drafting!.carryBans = true
    const g1 = fill(nextGame(blankSeries(c)))
    const g2 = nextGame(advance(g1, { kind: 'win', team: 'B' }, at))
    expect(draft(g2).restricted).toHaveLength(10)
    for (const lock of draft(g1).locks)
      expect(availability(draft(g2), lock.id)).toBe(lock.action === 'ban' ? 'priorBan' : 'available')
  })
  it('rewinds one game with explicit removal of dependent later drafts and scores', () => {
    const game1 = fill(nextGame(blankSeries(settings('BO3', 'fearless', 15))))
    const game2 = fill(nextGame(advance(game1, { kind: 'win', team: 'A' }, at)))
    const reopened = rewindDraft(game2, 1, at + 100)
    expect(replay(reopened.config, reopened.events)).toMatchObject({ games: [{ number: 1, winner: null }], score: { A: 0, B: 0 } })
    expect(draft(reopened).locks).toHaveLength(19)
    expect(draft(reopened).restricted).toEqual([])
    expect(reopened.clock).toMatchObject({ phase: 'running', turn: 19, duration: 15000 })
  })
  it('supports optional role assignments after complete picks', () => {
    const base = nextGame(blankSeries(settings('BO1', 'standard')))
    const complete = fill(base)
    const [a, b] = draft(complete).locks.filter((row) => row.team === 'A' && row.action === 'pick')
    const top = { kind: 'role', team: 'A', id: a.id, position: 'top' } as const
    expect(() => advance(base, top, at)).toThrow('invalidPosition')
    const marked = advance(complete, top, at)
    expect(draft(marked).roles).toEqual([top])
    expect(() => advance(marked, { ...top, id: b.id }, at)).toThrow('invalidPosition')
  })
  it('persists the turn clock and expires without drafting a champion', () => {
    const s = nextGame(blankSeries(settings('BO3', 'fearless', 5)))
    expect(s.clock).toEqual({ phase: 'running', turn: 0, duration: 5000, deadline: at + 5000 })
    const paused = updateClock(s, 'pause', at + 1000)
    expect(checkRecord(JSON.parse(JSON.stringify(paused))).clock).toMatchObject({ phase: 'paused', remaining: 4000 })
    const expired = updateClock(updateClock(paused, 'resume', at + 2000), 'expire', at + 6000)
    expect(expired.clock).toMatchObject({ phase: 'expired' })
    expect(draft(expired).locks).toHaveLength(0)
    expect(() => checkRecord({ ...expired, clock: { ...expired.clock, turn: 1 } })).toThrow('invalidDraftClock')
  })
  it('pins every participating champion to its version and validates event presets', () => {
    const worlds = setPreset(blank(), 'worlds-2026-sf-final-v1')
    expect(() => validate({ ...worlds, drafting: { patch, mode: 'fearless', timer: 0, disabled: [] } })).toThrow('invalidDraftRules')
    const valid = { ...worlds, drafting: { patch: '16.20.1', mode: 'standard' as const, timer: 0, disabled: [] } }
    const old = checkRecord(JSON.parse(JSON.stringify(blankSeries(valid))))
    expect(old.config.drafting?.patch).toBe('16.20.1')
    const lec = setPreset(blank(), 'lec-2026-regular-v3.1')
    expect(() => validate({ ...lec, drafting: { patch, mode: 'standard', timer: 0, disabled: [] } })).toThrow('invalidDraftRules')
    expect(() => validate({ ...settings('BO5', 'fearless'), drafting: { patch, mode: 'fearless', timer: 0, disabled: roster[patch].slice(0, 115) } }))
      .toThrow('championPoolSmall')
  })
})

describe('League draft exchange', () => {
  it('round-trips an active draft, a historical series and a read-only result', async () => {
    const legacy = blankSeries(blank())
    const active = nextGame(blankSeries(settings('BO5', 'fearless', 15)))
    for (const s of [legacy, active]) {
      const imported = await importSeries(file({ game: 'lol', schemaVersion: 1, series: s, score: { A: 3, B: 0 } }))
      expect(imported).toEqual(s)
    }
    let s = active
    for (let i = 0; i < 5; i++) {
      s = advance(fill(s), { kind: 'win', team: i % 2 === 0 ? 'A' : 'B' }, at)
      if (i < 4) s = nextGame(s)
    }
    const token = shareSeries(s).split('/').at(-1)!
    const share = readSeriesShare(token)
    expect(share.events).toEqual(s.events)
    expect(replay(share.config, share.events).score).toEqual({ A: 3, B: 2 })
    const payload = decodeShare(token) as { log: string }
    expect(() => readSeriesShare(encodeShare({ ...payload, log: payload.log + '.wB' }))).toThrow()
    expect(() => readSeriesShare(token + '!')).toThrow()
  })
  it('rejects cross-game envelopes, executable markup and invalid imported decisions', async () => {
    const s = nextGame(blankSeries(settings('BO3', 'standard')))
    const value = { game: 'lol', schemaVersion: 1, series: s }
    await expect(importSeries(file({ ...value, game: 'valorant' }))).rejects.toThrow()
    await expect(importSeries(file({ ...value, series: { ...s, config: { ...s.config, stage: '<img src=x onerror=alert(1)>' } } }))).rejects.toThrow()
    await expect(importSeries(file({ ...value, series: { ...s, events: [...s.events, { kind: 'win', team: 'A' }] } }))).rejects.toThrow()
    await expect(importSeries(file({ ...value, series: { ...s, config: { ...s.config, tournamentLogo: 'javascript:alert(1)' } } }))).rejects.toThrow()
  })
  it('checks English and Turkish draft labels for matching keys', () => {
    expect(Object.keys(tr.champ).sort()).toEqual(Object.keys(en.champ).sort())
    expect(Object.keys(tr.champ.phase).sort()).toEqual(Object.keys(en.champ.phase).sort())
    expect(Object.keys(tr.champ.role).sort()).toEqual(Object.keys(en.champ.role).sort())
  })
})
