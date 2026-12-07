import { describe, expect, it } from 'vitest'
import { competitivePool, eventPools, premierStage, standardPool } from './catalog'
import { chooseRole, complete, createMatch, decide, defaults, recordCoin, review, teamFor, undo, validateMatch, type Config, type Match } from './match'
import { getPreset, ruleIds, sequence, type OfficialId } from './series'
import { commandClock } from '../turnClock'
import { restoreValorant } from '../../valorant/store'
import { exportMatch, importFile, readShare, shareLink } from '../../valorant/exchange'
import { decodeShare, encodeShare } from '../../broadcast/shareToken'
import en from '../../../locales/en.json'
import tr from '../../../locales/tr.json'

const now = Date.UTC(2026, 11, 7, 12)
function start(config = defaults()) {
  return createMatch(config, now, crypto.randomUUID())
}
function officialConfig(id: OfficialId): Config {
  const preset = getPreset(id)!
  const config = defaults()
  return {
    ...config,
    method: preset.priority === 'upper' ? 'manual' : preset.priority === 'seed' ? 'seed' : 'coin',
    teams: { A: { ...config.teams.A, seed: 2 }, B: { ...config.teams.B, seed: 1 } },
    rules: { ...config.rules, preset: id, format: preset.format, pool: eventPools[preset.event].maps,
      upper: preset.priority === 'upper' ? 'B' : undefined },
  }
}
function run(match: Match) {
  for (;;) {
    const { next, maps, remaining } = review(match)
    if (!next) return match
    const mapId = next.kind === 'side' ? maps.at(-1)!.mapId : remaining[0]
    match = decide(match, next.kind === 'side' ? { ...next, mapId, side: 'defense' } : { ...next, mapId }, now + 100)
  }
}

describe('reviewed VALORANT data', () => {
  it('keeps Competitive, Premier, and tournament memberships distinct', () => {
    const expected = ['Abyss', 'Bind', 'Corrode', 'Haven', 'Lotus', 'Sunset', 'Summit']
    expect(competitivePool.maps.map(({ name }) => name)).toEqual(expected)
    expect(competitivePool.patchVersion).toBe('13.08')
    expect(competitivePool.lastVerifiedAt).toBe('2026-12-07')
    expect(premierStage.maps.map(({ name }) => name).sort()).toEqual([...expected].sort())
    expect(premierStage.effectiveDate).toBe('2026-10-21')
    expect(standardPool.maps.filter((map) => !expected.includes(map.name)).map(({ name }) => name))
      .toEqual(['Ascent', 'Breeze', 'Fracture', 'Icebox', 'Pearl', 'Split'])
    expect(eventPools.shanghai.maps.map(({ name }) => name).sort())
      .toEqual(['Abyss', 'Ascent', 'Haven', 'Lotus', 'Split', 'Summit', 'Sunset'])
    expect(eventPools.gameChangers.maps).toEqual(eventPools.shanghai.maps)
    expect(eventPools.naQualifier.maps).toEqual(competitivePool.maps)
    expect(new Set(Object.values(eventPools).map((pool) => pool.tournamentId)).size).toBe(3)
  })
  it('provides translated labels for all presets and feature keys', () => {
    expect(Object.keys(tr.val).sort()).toEqual(Object.keys(en.val).sort())
    expect(Object.keys(tr.val.error).sort()).toEqual(Object.keys(en.val.error).sort())
    expect(Object.keys(tr.val.presetName).sort()).toEqual([...ruleIds].sort())
    expect(Object.keys(en.val.presetName).sort()).toEqual([...ruleIds].sort())
  })
})

describe('VALORANT map selection', () => {
  it.each([
    ['gcRulebookBo1', 'banA banB banA banB banA banB decider sideA'],
    ['shanghaiGroups', 'banA banB pickA sideB pickB sideA banA banB decider sideA'],
    ['gcLowerFinal', 'banA banB pickA sideB pickB sideA pickA sideB pickB sideA decider sideB'],
    ['shanghaiGrandFinal', 'banB banB pickA sideB pickB sideA pickA sideB pickB sideA decider sideB'],
    ['naGrandFinal', 'banB banB pickA sideB pickB sideA pickA sideB pickB sideA decider sideB'],
  ] as const)('matches the published %s procedure', (id, plan) => {
    expect(sequence(officialConfig(id).rules, 'A').map((s) => s.kind + ('team' in s ? s.team : '')).join(' ')).toBe(plan)
  })
  it.each(ruleIds)('replays the %s preset through the last side', (id) => {
    const config = officialConfig(id)
    let match = start(config)
    if (config.method === 'coin') match = recordCoin(match, 'tails', now)
    if (!match.roleA) match = chooseRole(match, 'A', now)
    const done = run(match)
    expect(complete(done)).toBe(true)
    const { maps } = review(done)
    expect(maps).toHaveLength(Number(config.rules.format.slice(-1)))
    expect(maps.at(-1)?.owner).toBeNull()
    expect(maps.every((map) => map.attack)).toBe(true)
    expect(validateMatch(JSON.parse(JSON.stringify(done)))).toEqual(done)
    expect(review(undo(done, now + 200)).next?.kind).toBe('side')
  })
  it.each([['heads', 'A'], ['tails', 'B']] as const)('reveals %s only after the toss', (face, slot) => {
    const match = start()
    expect(match.coin).toBeNull()
    expect(match.roleA).toBeNull()
    const tossed = recordCoin(match, face, now)
    expect(tossed.roleA).toBe(slot)
    expect(() => recordCoin(tossed, face, now)).toThrow('wrongTurn')
    expect(teamFor(tossed, 'A').name).toBe(tossed.config.teams[slot].name)
  })
  it('distinguishes the NA playoff direct coin rule from open and Swiss role choice', () => {
    expect(recordCoin(start(officialConfig('naPlayoff')), 'tails', now).roleA).toBe('B')
    expect(recordCoin(start(officialConfig('naStandard')), 'tails', now).roleA).toBeNull()
  })
  it.each([1, 3, 5, 6, 8, 13, 64])('can use a valid custom pool of %s maps', (size) => {
    const config = defaults()
    config.rules.pool = Array.from({ length: size }, (_, i) => ({ id: 'local-' + i, name: 'Map ' + i }))
    config.rules.format = size >= 5 ? 'BO5' : size >= 3 ? 'BO3' : 'BO1'
    config.method = 'manual'
    config.manual = 'B'
    config.rules.pickFirst = 'B'
    config.rules.pickSide = 'picker'
    config.rules.deciderSide = 'B'
    const match = run(start(config))
    expect(match.roleA).toBe(size <= 5 ? 'A' : 'B')
    expect(review(match).maps.at(-1)?.attack).toBe('A')
    expect(validateMatch(match)).toEqual(match)
  })
  it('rejects wrong actors, repeated maps, illegal sides, impossible pools and changed event membership', () => {
    const config = { ...defaults(), method: 'manual' as const }
    config.rules.format = 'BO3'
    let match = start(config)
    expect(() => decide(match, { kind: 'ban', mapId: 'abyss', team: 'B' }, now)).toThrow('wrongTurn')
    match = decide(match, { kind: 'ban', mapId: 'abyss', team: 'A' }, now)
    expect(() => decide(match, { kind: 'ban', mapId: 'abyss', team: 'B' }, now)).toThrow()
    match = decide(match, { kind: 'ban', mapId: 'bind', team: 'B' }, now)
    expect(() => decide(match, { kind: 'pick', mapId: 'abyss', team: 'A' }, now)).toThrow()
    match = decide(match, { kind: 'pick', mapId: 'corrode', team: 'A' }, now)
    expect(() => decide(match, { kind: 'side', mapId: 'haven', team: 'B', side: 'attack' }, now)).toThrow('invalidSide')
    match = decide(match, { kind: 'side', mapId: 'corrode', team: 'B', side: 'attack' }, now)
    expect(review(match).maps[0].attack).toBe('B')
    expect(() => decide(match, { kind: 'pick', mapId: 'corrode', team: 'B' }, now)).toThrow()
    expect(() => start({ ...config, rules: { ...config.rules, pool: [] } })).toThrow('poolSmall')
    expect(() => start({ ...config, rules: { ...config.rules, pool: [config.rules.pool[0], ...config.rules.pool] } })).toThrow()
    const event = officialConfig('shanghaiGroups')
    expect(() => start({ ...event, rules: { ...event.rules, pool: competitivePool.maps } })).toThrow('presetPool')
  })
  it('restores a paused timer and a draft independently and rejects invalid saves', () => {
    const config = { ...defaults(), method: 'manual' as const, timing: { ban: 15, pick: 0, side: 0 } }
    const active = start(config)
    expect(active.clock).toMatchObject({ turn: 0, deadline: now + 15000 })
    active.clock = commandClock(active.clock!, 'pause', now + 2000)
    const archived = run(start(config))
    const raw = {
      version: 1, draft: defaults(), draftEdited: true, active, archive: [archived], profiles: [], pools: [], favorites: ['split'],
    }
    expect(restoreValorant(JSON.stringify(raw)).active?.clock).toMatchObject({ phase: 'paused', remaining: 13000 })
    expect(() => restoreValorant(JSON.stringify({ ...raw, version: 9 }))).toThrow()
    expect(() => restoreValorant(JSON.stringify({ ...raw, archive: [active] }))).toThrow()
  })
  it('validates result files and read-only shares using the replay and map catalog', async () => {
    const match = run(start({ ...defaults(), method: 'manual' }))
    const file = (value: unknown) => new File([JSON.stringify(value)], 'result.json')
    expect((await importFile(file(exportMatch(match)))).match).toEqual(match)
    await expect(importFile(file({ ...exportMatch(match), game: 'cs2' }))).rejects.toThrow()
    await expect(importFile(file(exportMatch(undo(match, now + 100))))).rejects.toThrow()
    const token = shareLink(match).split('/').at(-1)!
    expect(readShare(token).maps[0]).toMatchObject({ map: { id: 'summit' }, pick: null, attack: 'B' })
    const invalid = { ...readShare(token), maps: [{ ...readShare(token).maps[0], attack: 'ct' }] }
    expect(() => readShare(encodeShare(invalid))).toThrow()
    expect(() => readShare(encodeShare({ ...(decodeShare(token) as object), game: 'cs2' }))).toThrow()
  })
})
