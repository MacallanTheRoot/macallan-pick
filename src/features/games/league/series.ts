import {
  assignPosition, draftComplete, draftEvent, draftRules, draftTurn,
  lockChampion, roleEvent, roster, startDraft, type Draft,
} from './draft'
import { clockSchema, commandClock, startClock, type ClockCommand } from '../turnClock'
import { imageData } from '../team'
import { coinDesignSchema } from '../coinDesign'
import { defaultEntrant } from '../identities'
import { z } from 'zod'
import { formats } from '../rules'
import { teamSchema } from '../team'

export const slots = ['A', 'B'] as const
export type Slot = (typeof slots)[number]
export const opposite = (s: Slot): Slot => (s === 'A' ? 'B' : 'A')
const slot = z.enum(slots)
export const presetIds = [
  'custom',
  'worlds-2026-sf-final-v1',
  'lec-2026-regular-v3.1',
] as const
export const evidence = {
  'worlds-2026-sf-final-v1': {
    event: 'Worlds 2026',
    stage: 'Semifinals and final',
    version: '1.0',
    reviewed: '2026-12-07',
    url: 'https://cdn.sanity.io/files/dsfx7636/news_live/faa5ce974e58615911fbee931c6123e2785a8b46.pdf',
  },
  'lec-2026-regular-v3.1': {
    event: 'LEC 2026',
    stage: 'Spring and Summer regular season',
    version: '3.1',
    reviewed: '2026-12-07',
    url: 'https://cdn.sanity.io/files/dsfx7636/news_live/0f4dfef1847940147e991c54e9228f6dbe2787b6.pdf',
  },
}
export const configSchema = z.object({
  teams: z.object({ A: teamSchema, B: teamSchema }),
  format: z.enum(formats),
  preset: z.enum(presetIds),
  coinDesign: coinDesignSchema.optional(),
  opening: z.enum(['coin', 'seed', 'organizer']),
  next: z.enum(['organizer', 'loser', 'winner']),
  priority: z.enum(['independent', 'coupled']),
  championDraft: z.enum(['standard', 'fearless', 'external']),
  drafting: draftRules.optional(),
  tournamentName: z.string().max(80).optional(),
  matchName: z.string().max(80).optional(),
  stage: z.string().max(80).optional(),
  organizer: z.string().max(80).optional(),
  tournamentLogo: imageData.optional(),
  muted: z.boolean().optional(),

})
export type Config = z.infer<typeof configSchema>
export function blank(): Config {
  return {
    teams: {
      A: defaultEntrant('league', 'A'),
      B: defaultEntrant('league', 'B'),
    },
    format: 'BO3',
    preset: 'custom',
    opening: 'organizer',
    next: 'organizer',
    priority: 'independent',
    championDraft: 'standard',
  }
}
export function setPreset(c: Config, preset: Config['preset']): Config {
  if (preset === 'custom')
    return {
      ...c,
      preset,
      opening: 'organizer',
      next: 'organizer',
      priority: 'independent',
      championDraft: 'standard',
    }
  const worlds = preset === 'worlds-2026-sf-final-v1'
  return {
    ...c,
    preset,
    format: worlds ? 'BO5' : 'BO3',
    opening: worlds ? 'coin' : 'organizer',
    next: 'loser',
    priority: 'independent',
    championDraft: worlds ? 'external' : 'fearless',
  }
}
export const choices = ['blue', 'red', 'first', 'second'] as const
export type Choice = (typeof choices)[number]
export const sideChoice = (choice: Choice) =>
  choice === 'blue' || choice === 'red'
const eventSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('coin'), face: z.enum(['heads', 'tails']) }),
  z.object({ kind: z.literal('entitle'), team: slot }),
  z.object({ kind: z.literal('choose'), team: slot, value: z.enum(choices) }),
  z.object({ kind: z.literal('win'), team: slot }),
  draftEvent,
  roleEvent,
])
export type Event = z.infer<typeof eventSchema>
export const recordSchema = z.object({
  version: z.literal(1),
  id: z.uuid(),
  created: z.iso.datetime(),
  config: configSchema,
  events: z.array(eventSchema).max(180),
  clock: clockSchema.optional(),
})
export type Series = z.infer<typeof recordSchema>
export type Game = {
  number: number
  map: "Summoner's Rift"
  entitled: Slot | null
  blue: Slot | null
  first: Slot | null
  winner: Slot | null
  category?: 'side' | 'order'
  draft?: Draft
}
export function validate(c: Config) {
  configSchema.parse(c)
  const { A, B } = c.teams
  if (
    !A.name.trim() ||
    !B.name.trim() ||
    A.name.trim().toLowerCase() === B.name.trim().toLowerCase()
  )
    throw Error('names')
  if (c.opening === 'seed' && (!A.seed || !B.seed || A.seed === B.seed))
    throw Error('seeds')
  if (c.drafting) {
    const maxGames = Number(c.format.slice(2))
    const carry = c.drafting.mode === 'fearless' || c.drafting.carryBans ? (maxGames - 1) * 10 : 0
    if (roster[c.drafting.patch].length - c.drafting.disabled.length < 20 + carry)
      throw Error('championPoolSmall')
    if (c.preset === 'lec-2026-regular-v3.1' && c.drafting.mode !== 'fearless')
      throw Error('invalidDraftRules')
    if (c.preset === 'worlds-2026-sf-final-v1' && c.drafting.patch !== '16.20.1')
      throw Error('invalidDraftRules')
  }
  if (c.preset === 'custom') return
  const expected = setPreset(c, c.preset)
  for (const key of [
    'format',
    'opening',
    'next',
    'priority',
    'championDraft',
  ] as const)
    if (c[key] !== expected[key]) throw Error('invalidRules')
}
export function replay(c: Config, events: readonly Event[]) {
  validate(c)
  const score = { A: 0, B: 0 },
    goal = (Number(c.format.slice(2)) + 1) / 2
  const games: Game[] = []
  let champion: Slot | null = null
  function game(entitled: Slot | null): Game {
    const g: Game = {
      number: games.length + 1,
      map: "Summoner's Rift",
      entitled,
      blue: null,
      first: null,
      winner: null,
    }
    games.push(g)
    return g
  }
  let current = game(
    c.opening === 'seed'
      ? c.teams.A.seed! < c.teams.B.seed!
        ? 'A'
        : 'B'
      : null,
  )
  for (const raw of events) {
    const e = eventSchema.parse(raw)
    if (champion) throw Error('finished')
    if (e.kind === 'coin' || e.kind === 'entitle') {
      if (current.entitled) throw Error('wrongTurn')
      const method = current.number === 1 ? c.opening : c.next
      if (e.kind === 'coin' && method === 'coin')
        current.entitled = e.face === 'heads' ? 'A' : 'B'
      else if (e.kind === 'entitle' && method === 'organizer')
        current.entitled = e.team
      else throw Error('wrongTurn')
    } else if (e.kind === 'choose') {
      if (!current.entitled) throw Error('wrongTurn')
      const actor =
        current.blue || current.first
          ? opposite(current.entitled)
          : current.entitled
      if (actor !== e.team) throw Error('wrongTurn')
      if (!current.category) current.category = sideChoice(e.value) ? 'side' : 'order'
      if (sideChoice(e.value) && !current.blue) {
        current.blue = e.value === 'blue' ? e.team : opposite(e.team)
        if (c.priority === 'coupled') current.first = current.blue
      } else if (
        !sideChoice(e.value) &&
        !current.first &&
        c.priority === 'independent'
      ) {
        current.first = e.value === 'first' ? e.team : opposite(e.team)
      } else throw Error('wrongTurn')
      if (c.drafting && current.blue && current.first) {
        const previous = games.slice(0, -1).flatMap((g) => g.winner && g.draft ? [g.draft] : [])
        current.draft = startDraft(c.drafting, current.number, current.first, previous)
      }
    } else if (e.kind === 'draft' || e.kind === 'role') {
      if (!current.draft) throw Error('wrongTurn')
      current.draft = e.kind === 'draft' ? lockChampion(current.draft, e) : assignPosition(current.draft, e)
    } else {
      if (!current.blue || !current.first || (current.draft && !draftComplete(current.draft))) throw Error('wrongTurn')
      current.winner = e.team
      score[e.team]++
      if (score[e.team] === goal) champion = e.team
      else
        current = game(
          c.next === 'loser'
            ? opposite(e.team)
            : c.next === 'winner'
              ? e.team
              : null,
        )
    }
  }
  return { games, current, score, champion }
}
function clockTarget(s: Series) {
  const review = replay(s.config, s.events)
  const draft = review.current.draft
  if (!review.champion && draft && draftTurn(draft) && draft.rules.timer)
    return { turn: (draft.number - 1) * 20 + draft.locks.length, duration: draft.rules.timer * 1000 }
}
export function checkRecord(input: unknown): Series {
  const s = recordSchema.parse(input)
  const expected = clockTarget(s)
  if (Boolean(s.clock) !== Boolean(expected) || (s.clock && expected &&
    (s.clock.turn !== expected.turn || s.clock.duration !== expected.duration ||
      (s.clock.phase === 'paused' && s.clock.remaining > s.clock.duration)))) throw Error('invalidDraftClock')
  return s
}
function syncClock(s: Series, now?: number): Series {
  const target = clockTarget(s)
  if (!target) return { ...s, clock: undefined }
  if (s.clock?.turn === target.turn && s.clock.duration === target.duration) return s
  if (now === undefined || !Number.isSafeInteger(now) || now <= 0) throw Error('invalidDraftClock')
  return { ...s, clock: startClock(target.turn, target.duration, now) }
}
export function advance(s: Series, event: Event, now?: number): Series {
  return syncClock({ ...s, events: [...s.events, event] }, now)
}
export function undo(s: Series, now?: number): Series {
  if (!s.events.length || s.events.at(-1)?.kind === 'coin')
    throw Error('locked')
  return syncClock({ ...s, events: s.events.slice(0, -1) }, now)
}
export function updateClock(s: Series, command: ClockCommand, now: number): Series {
  if (!s.clock) return s
  const clock = commandClock(s.clock, command, now)
  return clock === s.clock ? s : { ...s, clock }
}
export function rewindDraft(s: Series, game: number, now: number): Series {
  let number = 1
  let lastLock = -1
  for (const [index, event] of s.events.entries()) {
    if (number === game && event.kind === 'draft') lastLock = index
    if (event.kind === 'win') number++
    if (number > game) break
  }
  if (lastLock < 0) throw Error('wrongTurn')
  return syncClock({ ...s, events: s.events.slice(0, lastLock), clock: undefined }, now)
}
