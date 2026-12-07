import {
  startVeto,
  applyAction,
  type VetoRule,
  type VetoAction,
} from './engine'
import type { MatchFormat } from '../games/rules'
export type Slot = 'A' | 'B'
export const other = (team: Slot): Slot => (team === 'A' ? 'B' : 'A')
export interface SeriesRules {
  format: MatchFormat
  preset: 'major' | 'custom'
  mode: 'standard' | 'mapOnly' | 'wingman'
  deciderSide: Slot | 'knife'
}
export type Step = VetoRule['sequence'][number] | { kind: 'side'; team: Slot }
export type Decision =
  | { kind: 'ban' | 'pick'; team: Slot; mapId: string }
  | { kind: 'side'; team: Slot; mapId: string; side: 'ct' | 't' | 'knife' }
export type RecordEntry = Decision | { kind: 'decider'; mapId: string }
export type SelectedMap = {
  mapId: string
  owner: Slot | null
  ct?: Slot
  knife?: boolean
}
export function sequence(rules: SeriesRules, size: number): Step[] {
  const length = { BO1: 1, BO3: 3, BO5: 5 }[rules.format]
  if (!length || !Number.isInteger(size) || size < length)
    throw new Error('poolSmall')
  const plan: Step[] = []
  function ban(team: Slot) {
    plan.push({ kind: 'ban', team })
  }
  function side(team: Slot) {
    if (rules.mode !== 'mapOnly') plan.push({ kind: 'side', team })
  }
  function pick(team: Slot) {
    plan.push({ kind: 'pick', team })
    side(other(team))
  }
  if (rules.preset === 'major') {
    if (size !== 7 || length === 5 || rules.mode !== 'standard')
      throw new Error('majorInvalid')
    if (length === 1) {
      ban('A')
      ban('A')
      ban('B')
      ban('B')
      ban('B')
      ban('A')
    } else {
      ban('A')
      ban('B')
      pick('A')
      pick('B')
      ban('B')
      ban('A')
    }
  } else {
    let excess = size - length
    let banning: Slot = 'A'
    const alternatingBan = () => {
      ban(banning)
      banning = other(banning)
      excess--
    }
    const preliminary = length === 1 ? excess : Math.min(2, excess)
    for (let i = 0; i < preliminary; i++) alternatingBan()
    for (let i = 0; i < length - 1; i++) pick(i % 2 ? 'B' : 'A')
    while (excess > 0) alternatingBan()
  }
  plan.push({ kind: 'decider' })
  if (rules.preset === 'major') side('B')
  else if (rules.deciderSide !== 'knife') side(rules.deciderSide)
  return plan
}
// One replay path validates new input and restores saved decisions. Automatic deciders
// consume no user input, so undo naturally removes the preceding decision.
export function replay(
  rules: SeriesRules,
  pool: string[],
  decisions: readonly Decision[],
) {
  const plan = sequence(rules, pool.length)
  const mapRule: VetoRule = {
    game: 'cs2',
    format: rules.format,
    sequence: plan.filter((step) => step.kind !== 'side'),
  }
  let state = startVeto(mapRule, pool)
  const maps: SelectedMap[] = []
  const history: RecordEntry[] = []
  let index = 0
  for (const step of plan) {
    if (step.kind === 'decider') {
      const action: VetoAction = { kind: 'decider', mapId: state.remaining[0] }
      state = applyAction(mapRule, state, action)
      maps.push({
        mapId: action.mapId,
        owner: null,
        knife:
          rules.preset === 'custom' &&
          rules.mode !== 'mapOnly' &&
          rules.deciderSide === 'knife',
      })
      history.push(action)
      continue
    }
    const action = decisions[index++]
    if (!action)
      return { plan, maps, history, next: step, remaining: state.remaining }
    if (action.kind !== step.kind || action.team !== step.team)
      throw new Error('wrongTurn')
    if (action.kind === 'side') {
      const map = maps.at(-1)
      if (
        !map ||
        action.mapId !== map.mapId ||
        !['ct', 't', 'knife'].includes(action.side) ||
        (action.side === 'knife' && rules.preset === 'major')
      )
        throw new Error('invalidSide')
      if (action.side === 'knife') map.knife = true
      else map.ct = action.side === 'ct' ? action.team : other(action.team)
    } else {
      state = applyAction(mapRule, state, action)
      if (action.kind === 'pick')
        maps.push({ mapId: action.mapId, owner: action.team })
    }
    history.push(action)
  }
  if (index !== decisions.length) throw new Error('finished')
  return { plan, maps, history, next: null, remaining: state.remaining }
}
