import { z } from 'zod'
import { coinDesignSchema } from '../coinDesign'
import { defaultEntrant } from '../identities'
import { imageData, teamSchema } from '../team'
import { clockSchema, startClock, timingSchema } from '../turnClock'
import { other, type Slot } from '../../veto/series'
import { competitivePool } from './catalog'
import { decisionSchema, getPreset, replay, role, rulesSchema, sequence, slotSchema, type Decision } from './series'

export const methods = ['coin', 'manual', 'seed'] as const
export const faceSchema = z.enum(['heads', 'tails'])
export type Face = z.infer<typeof faceSchema>
export const configSchema = z.object({
  rules: rulesSchema,
  teams: z.object({ A: teamSchema, B: teamSchema }),
  method: z.enum(methods),
  manual: slotSchema,
  tournamentName: z.string().max(80).optional(),
  matchName: z.string().max(80).optional(),
  stage: z.string().max(80).optional(),
  organizer: z.string().max(80).optional(),
  tournamentLogo: imageData.optional(),
  timing: timingSchema.optional(),
  coinDesign: coinDesignSchema.optional(),
  muted: z.boolean().optional(),
}).strict()
export type Config = z.infer<typeof configSchema>
export const matchSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  completedAt: z.iso.datetime().optional(),
  config: configSchema,
  coin: faceSchema.nullable(),
  roleA: slotSchema.nullable(),
  decisions: z.array(decisionSchema).max(68),
  clock: clockSchema.optional(),
}).strict()
export type Match = z.infer<typeof matchSchema>

export function defaults(): Config {
  return {
    teams: { A: defaultEntrant('valorant', 'A', null), B: defaultEntrant('valorant', 'B', null) },
    rules: { format: 'BO1', pool: [...competitivePool.maps], preset: 'custom', pickFirst: 'A', pickSide: 'opponent', deciderSide: 'A' },
    method: 'coin',
    manual: 'A',
  }
}

export function allowedMethods(config: Config): Config['method'][] {
  switch (getPreset(config.rules.preset)?.priority) {
    case 'coin': return ['coin']
    case 'seed': return ['seed']
    case 'upper': return ['manual']
    case 'seedOrCoin': return ['seed', 'coin']
    default: return ['coin', 'manual']
  }
}
export function priorityTeam(config: Config, coin: Face | null): Slot | null {
  if (getPreset(config.rules.preset)?.priority === 'upper') return config.rules.upper ?? null
  if (config.method === 'coin') return coin === null ? null : coin === 'heads' ? 'A' : 'B'
  if (config.method === 'seed') {
    const { A, B } = config.teams
    return A.seed && B.seed && A.seed !== B.seed ? A.seed < B.seed ? 'A' : 'B' : null
  }
  return config.manual
}
export const needsRoleChoice = (config: Config) => config.rules.preset !== 'custom' &&
  !(config.method === 'coin' && getPreset(config.rules.preset)?.directCoin)

// A custom starter gets the first manual action even when it belongs to role B.
function roleAForStarter(config: Config, starter: Slot) {
  if (config.rules.preset !== 'custom') return starter
  const first = sequence(config.rules).find((step) => step.kind !== 'decider')
  return first?.team === 'B' ? other(starter) : starter
}

export function validateConfig(input: Config) {
  const config = configSchema.parse(input)
  const { A, B } = config.teams
  if (!A.name.trim() || !B.name.trim() || A.name.trim().toLowerCase() === B.name.trim().toLowerCase())
    throw Error('teams')
  if (!allowedMethods(config).includes(config.method)) throw Error('method')
  if (config.method === 'seed' && !priorityTeam(config, null)) throw Error('badSeed')
  replay(config.rules, 'A', [])
  return config
}

export function createMatch(config: Config, now: number, id: string): Match {
  const checked = validateConfig(config)
  const match: Match = { id, createdAt: new Date(now).toISOString(), config: checked, coin: null, roleA: null, decisions: [] }
  return checked.method === 'manual' && !needsRoleChoice(checked) ? chooseRole(match, roleAForStarter(checked, checked.manual), now) : match
}
export function recordCoin(match: Match, face: Face, now: number): Match {
  if (match.roleA || match.coin || match.config.method !== 'coin') throw Error('wrongTurn')
  const flipped = { ...match, coin: faceSchema.parse(face) }
  return needsRoleChoice(match.config) ? flipped : chooseRole(flipped, roleAForStarter(match.config, priorityTeam(match.config, face)!), now)
}
export function chooseRole(match: Match, teamA: Slot, now: number): Match {
  const priority = priorityTeam(match.config, match.coin)
  if (match.roleA || !priority || (!needsRoleChoice(match.config) && teamA !== roleAForStarter(match.config, priority))) throw Error('wrongTurn')
  return synchronize({ ...match, roleA: slotSchema.parse(teamA) }, now)
}
export function teamFor(match: Match, team: Slot) {
  return match.config.teams[role(team, match.roleA ?? 'A')]
}
export function review(match: Match) {
  return replay(match.config.rules, match.roleA ?? 'A', match.decisions)
}
export function complete(match: Match) {
  return !!match.roleA && !review(match).next
}
function duration(match: Match) {
  const next = match.roleA && review(match).next
  return next ? (match.config.timing?.[next.kind] ?? 0) * 1000 : 0
}
export function synchronize(match: Match, now: number): Match {
  const length = duration(match)
  const next = { ...match, clock: length ? startClock(match.decisions.length, length, now) : undefined }
  next.completedAt = complete(next) ? new Date(Math.max(now, Date.parse(match.createdAt))).toISOString() : undefined
  return next
}
export function decide(match: Match, decision: Decision, now: number): Match {
  if (!match.roleA) throw Error('wrongTurn')
  return synchronize({ ...match, decisions: [...match.decisions, decisionSchema.parse(decision)] }, now)
}
export function undo(match: Match, now: number): Match {
  if (!match.decisions.length) throw Error('wrongTurn')
  return synchronize({ ...match, decisions: match.decisions.slice(0, -1) }, now)
}

export function validateMatch(input: unknown): Match {
  const match = matchSchema.parse(input)
  const { config, coin, roleA, decisions, clock, completedAt } = match
  validateConfig(config)
  const priority = priorityTeam(config, coin)
  if ((coin && config.method !== 'coin') || (!roleA && (decisions.length || clock || completedAt)) ||
      (roleA && (!priority || (!needsRoleChoice(config) && roleA !== roleAForStarter(config, priority)))) ||
      (!roleA && !needsRoleChoice(config) && (coin || config.method === 'manual')))
    throw Error('invalidMatch')
  const finished = complete(match)
  if (finished !== !!completedAt || (completedAt && Date.parse(completedAt) < Date.parse(match.createdAt)))
    throw Error('invalidMatch')
  const length = duration(match)
  if (Boolean(length) !== Boolean(clock) ||
      (clock && (clock.turn !== decisions.length || clock.duration !== length ||
        (clock.phase === 'paused' && clock.remaining > clock.duration))))
    throw Error('invalidMatch')
  return match
}
