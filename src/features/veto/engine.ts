import type { Game, MatchFormat, Team } from '../games/rules'
type Turn = { kind: 'ban' | 'pick'; team: Team['id'] } | { kind: 'decider' }
export interface VetoRule {
  game: Exclude<Game, 'lol'>
  format: MatchFormat
  sequence: readonly Turn[]
}
export type VetoAction = Turn & { mapId: string }
export interface VetoState {
  remaining: readonly string[]
  history: readonly VetoAction[]
}
export function startVeto(rule: VetoRule, maps: readonly string[]): VetoState {
  const slots = Number(rule.format.slice(-1))
  const selected = rule.sequence.filter((step) => step.kind !== 'ban')
  if (
    !maps.length ||
    new Set(maps).size !== maps.length ||
    maps.length !== rule.sequence.length ||
    selected.length !== slots ||
    rule.sequence.at(-1)?.kind !== 'decider' ||
    selected.filter((step) => step.kind === 'decider').length !== 1
  )
    throw new Error('invalid-preset')
  return { remaining: [...maps], history: [] }
}
export function applyAction(
  rule: VetoRule,
  state: VetoState,
  action: VetoAction,
): VetoState {
  const turn = rule.sequence[state.history.length]
  if (
    !turn ||
    turn.kind !== action.kind ||
    ('team' in turn && (!('team' in action) || turn.team !== action.team)) ||
    !state.remaining.includes(action.mapId) ||
    (action.kind === 'decider' && state.remaining.length !== 1)
  )
    throw new Error('invalid-action')
  return {
    remaining: state.remaining.filter((id) => id !== action.mapId),
    history: [...state.history, action],
  }
}
