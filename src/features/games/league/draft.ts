import { z } from 'zod'
import { durationSchema } from '../turnClock'
import versions from '../../../data/champions/versions.json'

export const sides = ['A', 'B'] as const
type Slot = (typeof sides)[number]
export const roster = versions.versions as Record<string, readonly string[]>
export const catalogVersion = versions.current
export const catalogVersions = Object.keys(roster).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
export const hasCatalog = (patch: string) => Object.hasOwn(roster, patch)
export const championId = z.string().regex(/^[1-9]\d{0,5}$/)
export const positionNames = ['top', 'jungle', 'mid', 'bot', 'support'] as const
export const draftRules = z.object({
  patch: z.string().refine(hasCatalog),
  mode: z.enum(['standard', 'fearless', 'custom']),
  disabled: z.array(championId).max(200),
  timer: durationSchema,
  carryBans: z.boolean().optional(),
}).strict().superRefine(({ patch, mode, carryBans, disabled }, ctx) => {
  if ((!hasCatalog(patch) || disabled.some((id) => !roster[patch].includes(id))) ||
    disabled.length !== new Set(disabled).size || (carryBans && mode !== 'custom'))
    ctx.addIssue({ code: 'custom', message: 'invalidDraftRules' })
})
export type DraftRules = z.infer<typeof draftRules>

export const draftEvent = z.object({
  kind: z.literal('draft'),
  action: z.enum(['ban', 'pick']),
  team: z.enum(sides),
  id: championId,
}).strict()
export const roleEvent = z.object({
  kind: z.literal('role'),
  team: z.enum(sides),
  id: championId,
  position: z.enum(positionNames),
}).strict()
export type Lock = z.infer<typeof draftEvent>
export type Assignment = z.infer<typeof roleEvent>
export type Phase = 'ban1' | 'pick1' | 'ban2' | 'pick2'
type Turn = { phase: Phase; action: Lock['action']; team: Slot }
export type Restriction = { id: string; game: number; team: Slot; reason: 'fearless' | 'priorBan' }
export type Draft = {
  number: number
  rules: DraftRules
  locks: Lock[]
  roles: Assignment[]
  restricted: Restriction[]
  plan: Turn[]
}

const phases = [
  ['ban1', 'ban', 'ABABAB'],
  ['pick1', 'pick', 'ABBAAB'],
  ['ban2', 'ban', 'BABA'],
  ['pick2', 'pick', 'BAAB'],
] as const

// A in the source is the team with First Pick. It can be on either side of the Rift.
export function planDraft(first: Slot): Turn[] {
  const second = first === 'A' ? 'B' : 'A'
  return phases.flatMap(([phase, action, order]) => Array.from(order, (role) => ({
    phase, action, team: role === 'A' ? first : second,
  })))
}
export const draftTurn = (draft: Draft) => draft.plan[draft.locks.length]
export const draftComplete = (draft: Draft) => !draftTurn(draft)

export function startDraft(rules: DraftRules, number: number, first: Slot, previous: readonly Draft[] = []): Draft {
  draftRules.parse(rules)
  const restricted: Restriction[] = []
  for (const draft of previous) {
    if (draft.number >= number || draft.rules.patch !== rules.patch || !draftComplete(draft)) throw Error('invalidCarryover')
    for (const lock of draft.locks) {
      if (rules.mode === 'fearless' && lock.action === 'pick')
        restricted.push({ id: lock.id, game: draft.number, team: lock.team, reason: 'fearless' })
      if (rules.carryBans && lock.action === 'ban')
        restricted.push({ id: lock.id, game: draft.number, team: lock.team, reason: 'priorBan' })
    }
  }
  const ids = new Set(restricted.map((entry) => entry.id))
  if (ids.size !== restricted.length) throw Error('invalidCarryover')
  if (roster[rules.patch].filter((id) => !ids.has(id) && !rules.disabled.includes(id)).length < 20)
    throw Error('championPoolSmall')
  return { number, rules, restricted, locks: [], roles: [], plan: planDraft(first) }
}

export function availability(draft: Draft, id: string) {
  if (!roster[draft.rules.patch].includes(id) || draft.rules.disabled.includes(id)) return 'disabled'
  const past = draft.restricted.find((entry) => entry.id === id)
  if (past) return past.reason
  const lock = draft.locks.find((entry) => entry.id === id)
  return lock ? lock.action === 'ban' ? 'banned' : 'picked' : 'available'
}

export function lockChampion(draft: Draft, input: Lock): Draft {
  const lock = draftEvent.parse(input)
  const turn = draftTurn(draft)
  if (!turn || turn.team !== lock.team || turn.action !== lock.action) throw Error('wrongTurn')
  if (availability(draft, lock.id) !== 'available') throw Error('championUnavailable')
  return { ...draft, locks: [...draft.locks, lock] }
}
export function assignPosition(draft: Draft, input: Assignment): Draft {
  const assignment = roleEvent.parse(input)
  if (!draftComplete(draft) ||
      !draft.locks.some(({ id, team, action }) => id === assignment.id && team === assignment.team && action === 'pick') ||
      draft.roles.some(({ id, team, position }) => id === assignment.id || team === assignment.team && position === assignment.position))
    throw Error('invalidPosition')
  return { ...draft, roles: [...draft.roles, assignment] }
}
