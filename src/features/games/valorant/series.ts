import { z } from 'zod'
import { applyAction, startVeto, type VetoRule } from '../../veto/engine'
import { other, type Slot } from '../../veto/series'
import { formats, type MatchFormat } from '../rules'
import { eventPools, standardById } from './catalog'

export const slots = ['A', 'B'] as const
export const sides = ['attack', 'defense'] as const
export const slotSchema = z.enum(slots)
export const sideSchema = z.enum(sides)
export type ValorantSide = z.infer<typeof sideSchema>
export const role = (team: Slot, roleA: Slot) => team === 'A' ? roleA : other(roleA)

type OfficialPreset = {
  event: keyof typeof eventPools
  format: MatchFormat
  priority: 'coin' | 'seed' | 'upper' | 'seedOrCoin'
  doubleBan?: true
  directCoin?: true
}
export const official = {
  shanghaiGroups: { event: 'shanghai', format: 'BO3', priority: 'seed' },
  shanghaiGroupLower: { event: 'shanghai', format: 'BO3', priority: 'upper' },
  shanghaiPlayoffOpen: { event: 'shanghai', format: 'BO3', priority: 'seed' },
  shanghaiPlayoffLower: { event: 'shanghai', format: 'BO3', priority: 'upper' },
  shanghaiPlayoffCoin: { event: 'shanghai', format: 'BO3', priority: 'coin' },
  shanghaiLowerFinal: { event: 'shanghai', format: 'BO5', priority: 'upper' },
  shanghaiGrandFinal: { event: 'shanghai', format: 'BO5', priority: 'upper', doubleBan: true },
  gcRulebookBo1: { event: 'gameChangers', format: 'BO1', priority: 'seedOrCoin' },
  gcStandard: { event: 'gameChangers', format: 'BO3', priority: 'seedOrCoin' },
  gcLowerFinal: { event: 'gameChangers', format: 'BO5', priority: 'seedOrCoin' },
  gcGrandFinal: { event: 'gameChangers', format: 'BO5', priority: 'upper', doubleBan: true },
  naStandard: { event: 'naQualifier', format: 'BO3', priority: 'seedOrCoin' },
  naPlayoff: { event: 'naQualifier', format: 'BO3', priority: 'seedOrCoin', directCoin: true },
  naLower: { event: 'naQualifier', format: 'BO3', priority: 'upper' },
  naFinals: { event: 'naQualifier', format: 'BO5', priority: 'seedOrCoin', directCoin: true },
  naGrandFinal: { event: 'naQualifier', format: 'BO5', priority: 'upper', doubleBan: true },
  naLowerFinal: { event: 'naQualifier', format: 'BO5', priority: 'upper' },
} as const satisfies Record<string, OfficialPreset>
export type OfficialId = keyof typeof official
export const ruleIds = Object.keys(official) as OfficialId[]
export const presetSchema = z.enum(['custom', ...ruleIds])
export const getPreset = (id: z.infer<typeof presetSchema>): OfficialPreset | undefined =>
  id === 'custom' ? undefined : official[id]

export const mapSchema = z.object({
  id: z.string().max(50).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(1).max(64).regex(/^[^<>\p{Cc}]+$/u),
}).strict()
export type MapEntry = z.infer<typeof mapSchema>
export const poolSchema = z.array(mapSchema).max(64).refine((maps) =>
  new Set(maps.map((map) => map.id)).size === maps.length &&
  new Set(maps.map((map) => map.name.toLowerCase())).size === maps.length &&
  maps.every(({ id, name }) => id.startsWith('local-') || standardById.get(id)?.name === name),
)
export const rulesSchema = z.object({
  format: z.enum(formats),
  preset: presetSchema,
  pool: poolSchema,
  openingBans: z.number().int().min(0).max(63).optional(),
  pickFirst: slotSchema,
  pickSide: z.enum(['opponent', 'picker']),
  deciderSide: slotSchema,
  upper: slotSchema.optional(),
}).strict()
export type Rules = z.infer<typeof rulesSchema>
type MapStep = VetoRule['sequence'][number]
export type Step = MapStep | { kind: 'side'; team: Slot }
export const decisionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ban'), team: slotSchema, mapId: z.string().max(50) }).strict(),
  z.object({ kind: z.literal('pick'), team: slotSchema, mapId: z.string().max(50) }).strict(),
  z.object({ kind: z.literal('side'), team: slotSchema, mapId: z.string().max(50), side: sideSchema }).strict(),
])
export type Decision = z.infer<typeof decisionSchema>
export type Entry = Decision | { kind: 'decider'; mapId: string }
export type Selected = { mapId: string; owner: Slot | null; attack?: Slot }

// The role assignment is required only for rules that give the upper-bracket
// entrant two bans independent of which veto role that entrant chooses.
export function sequence(rules: Rules, roleA?: Slot): Step[] {
  const count = Number(rules.format.slice(-1))
  const bans = rules.pool.length - count
  if (![1, 3, 5].includes(count) || bans < 0) throw Error('poolSmall')
  const preset = getPreset(rules.preset)
  if (preset) {
    const expected = eventPools[preset.event].maps
    if (rules.format !== preset.format || rules.pool.length !== expected.length ||
        !expected.every((map) => rules.pool.some(({ id }) => id === map.id)))
      throw Error('presetPool')
    if (preset.priority === 'upper' && !rules.upper) throw Error('needUpper')
  }
  const plan: Step[] = []
  let banned = 0
  function ban() {
    const team = preset?.doubleBan && roleA && rules.upper
      ? role(rules.upper, roleA)
      : banned % 2 === 0 ? 'A' : 'B'
    banned++
    plan.push({ kind: 'ban', team })
  }
  const opening = count === 1 ? bans : preset ? 2 : rules.openingBans ?? Math.min(2, bans)
  if (opening > bans) throw Error('openingBans')
  for (let i = 0; i < opening; i++) ban()
  const first = preset ? 'A' : rules.pickFirst
  for (let i = 0; i < count - 1; i++) {
    const team = i % 2 === 0 ? first : other(first)
    plan.push({ kind: 'pick', team }, { kind: 'side', team: !preset && rules.pickSide === 'picker' ? team : other(team) })
  }
  while (banned < bans) ban()
  plan.push({ kind: 'decider' }, { kind: 'side', team: preset ? count === 5 ? 'B' : 'A' : rules.deciderSide })
  return plan
}

export function replay(rules: Rules, roleA: Slot, decisions: readonly Decision[]) {
  const plan = sequence(rules, roleA)
  const mapRule: VetoRule = {
    game: 'valorant',
    format: rules.format,
    sequence: plan.filter((step): step is MapStep => step.kind !== 'side'),
  }
  let state = startVeto(mapRule, rules.pool.map((map) => map.id))
  const maps: Selected[] = []
  const history: Entry[] = []
  let consumed = 0
  for (const step of plan) {
    if (step.kind === 'decider') {
      const action = { kind: 'decider', mapId: state.remaining[0] } as const
      state = applyAction(mapRule, state, action)
      maps.push({ mapId: action.mapId, owner: null })
      history.push(action)
      continue
    }
    const action = decisions[consumed]
    if (!action) return { plan, maps, history, next: step, remaining: state.remaining }
    consumed++
    if (step.kind !== action.kind || step.team !== action.team) throw Error('wrongTurn')
    if (action.kind === 'side') {
      const map = maps.at(-1)
      if (!map || map.mapId !== action.mapId || map.attack || !sideSchema.safeParse(action.side).success)
        throw Error('invalidSide')
      map.attack = action.side === 'attack' ? action.team : other(action.team)
    } else {
      state = applyAction(mapRule, state, action)
      if (action.kind === 'pick') maps.push({ mapId: action.mapId, owner: action.team })
    }
    history.push(action)
  }
  if (consumed !== decisions.length) throw Error('finished')
  return { plan, maps, history, next: null, remaining: state.remaining }
}
