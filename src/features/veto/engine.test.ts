import { describe, it, expect } from 'vitest'
import { startVeto, applyAction, type VetoRule } from './engine'
describe.each(['BO1', 'BO3', 'BO5'] as const)('%s preset', (format) => {
  const count = Number(format.slice(-1))
  const rule: VetoRule = {
    game: 'cs2',
    format,
    sequence: [
      ...Array.from({ length: 6 }, (_, i) => ({
        kind: i < 7 - count ? ('ban' as const) : ('pick' as const),
        team: i % 2 ? ('B' as const) : ('A' as const),
      })),
      { kind: 'decider' },
    ],
  }
  const maps = Array.from({ length: 7 }, (_, i) => String(i))
  it('consumes each map once and preserves input state', () => {
    const initial = startVeto(rule, maps)
    const end = rule.sequence.reduce(
      (state, step, i) => applyAction(rule, state, { ...step, mapId: maps[i] }),
      initial,
    )
    expect(end.remaining).toEqual([])
    expect(initial.history).toEqual([])
    expect(end.history.filter((a) => a.kind !== 'ban')).toHaveLength(count)
    expect(() =>
      applyAction(rule, end, { kind: 'decider', mapId: '0' }),
    ).toThrow()
  })
  it('rejects mismatched turns, maps and presets', () => {
    const state = startVeto(rule, maps)
    expect(() =>
      applyAction(rule, state, { kind: 'ban', team: 'B', mapId: '0' }),
    ).toThrow()
    expect(() =>
      applyAction(rule, state, { kind: 'ban', team: 'A', mapId: 'absent' }),
    ).toThrow()
    expect(() => startVeto(rule, [...maps, '0'])).toThrow()
  })
})
