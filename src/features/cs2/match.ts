import { coinDesignSchema } from '../games/coinDesign'
import { defaultEntrant } from '../games/identities'
import { z } from 'zod'
import {
  allMaps,
  activeDuty,
  catalog,
  customMapSchema,
  type CatalogMap,
} from '../games/cs2'
import { other, replay, type Decision, type Slot } from '../veto/series'
import { imageData, teamSchema } from '../games/team'
import { clockSchema, commandClock, startClock, timingSchema, type ClockCommand } from '../games/turnClock'
const slot = z.enum(['A', 'B'])
export const configSchema = z.object({
  teams: z.object({ A: teamSchema, B: teamSchema }),
  format: z.enum(['BO1', 'BO3', 'BO5']),
  preset: z.enum(['major', 'custom']),
  mode: z.enum(['standard', 'mapOnly', 'wingman']),
  tournamentName: z.string().max(80).optional(),
  matchName: z.string().max(80).optional(),
  stage: z.string().max(80).optional(),
  organizer: z.string().max(80).optional(),
  tournamentLogo: imageData.optional(),
  muted: z.boolean().optional(),
  deciderSide: z.enum(['A', 'B', 'knife']),
  method: z.enum(['coin', 'manual', 'seed']),
  coinRule: z.enum(['roles', 'direct']).optional(),
  coinDesign: coinDesignSchema.optional(),
  timing: timingSchema.optional(),
  pool: z.array(z.string()).refine((ids) => new Set(ids).size === ids.length),
})
export type Config = z.infer<typeof configSchema>
export type TeamInfo = z.infer<typeof teamSchema>
const decisionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ban'), team: slot, mapId: z.string() }),
  z.object({ kind: z.literal('pick'), team: slot, mapId: z.string() }),
  z.object({
    kind: z.literal('side'),
    team: slot,
    mapId: z.string(),
    side: z.enum(['ct', 't', 'knife']),
  }),
])
const builtinSnapshot = z
  .object({
    id: z.string().refine((id) => catalog.some((map) => map.id === id)),
    name: z.string().min(1).max(80),
    mode: z.string().min(1).max(24),
  })
  .strict()
export const snapshotSchema = z.array(
  z.union([customMapSchema.strict(), builtinSnapshot]),
)
export type MapSnapshot = z.infer<typeof snapshotSchema>
export const matchSchema = z.object({
  config: configSchema,
  coin: z.enum(['heads', 'tails']).nullable(),
  first: slot.nullable(),
  decisions: z.array(decisionSchema),
  createdAt: z.iso.datetime().optional(),
  completedAt: z.iso.datetime().optional(),
  snapshot: snapshotSchema.optional(),
  clock: clockSchema.optional(),
})
export type Match = z.infer<typeof matchSchema>
const workspaceSchema = z.object({
  version: z.literal(3),
  draftDate: z.iso.datetime().optional(),
  archive: z.array(z.object({ id: z.uuid(), match: matchSchema })).max(32),
  draft: configSchema,
  draftStarted: z.boolean().optional(),
  separateDraft: z.boolean().optional(),
  custom: z.array(customMapSchema),
  profiles: z.array(teamSchema).optional(),
  favorites: z.array(z.string().max(80)).max(2048).catch([]).optional(),
  pools: z.array(
    z.object({
      name: z.string().trim().min(1).max(48),
      ids: z.array(z.string()).min(1),
    }),
  ),
  match: matchSchema.nullable(),
})
export type Workspace = z.infer<typeof workspaceSchema>
export const defaults: Config = {
  teams: {
    A: defaultEntrant('cs2', 'A'),
    B: defaultEntrant('cs2', 'B'),
  },
  format: 'BO3',
  pool: activeDuty,
  preset: 'major',
  mode: 'standard',
  deciderSide: 'B',
  method: 'coin',
}
export function hasDraft(w: Workspace) {
  // Recognize untouched drafts from releases that used empty team defaults.
  if (w.draftStarted) return true
  const comparable = JSON.stringify(configSchema.parse(w.draft))
  if (comparable === JSON.stringify(configSchema.parse(defaults))) return false
  const untouchedLegacy = [
    ['#b6a5cc', '#82b8aa'],
    ['#79a7c9', '#c39a61'],
  ].some(
    ([a, b]) =>
      comparable ===
      JSON.stringify(
        configSchema.parse({
          ...defaults,
          teams: {
            A: { name: '', seed: 1, color: a },
            B: { name: '', seed: 2, color: b },
          },
        }),
      ),
  )
  return !untouchedLegacy
}
export const emptyWorkspace = (): Workspace => ({
  version: 3,
  archive: [],
  draft: structuredClone(defaults),
  custom: [],
  pools: [],
  match: null,
})
export function validateSetup(c: Config, custom: Workspace['custom']) {
  configSchema.parse(c)
  const { A, B } = c.teams
  if (
    !A.name.trim() ||
    !B.name.trim() ||
    A.name.trim().toLowerCase() === B.name.trim().toLowerCase()
  )
    throw new Error('invalid')
  if (c.method === 'seed' && (!A.seed || !B.seed || A.seed === B.seed))
    throw new Error('badSeed')
  const catalog = allMaps(custom)
  for (const id of c.pool) {
    const map = catalog.find((m) => m.id === id)
    if (
      c.mode === 'wingman' &&
      (map?.mode !== 'wingman' || c.preset !== 'custom')
    )
      throw new Error('mixed')
    if (!map) throw new Error('missingMap')
    if (c.mode === 'standard' && !['defusal', 'hostage'].includes(map.mode))
      throw new Error('mixed')
  }
  replay(c, c.pool, [])
}
export function createMatch(c: Config, custom: Workspace['custom']): Match {
  validateSetup(c, custom)
  return {
    createdAt: new Date().toISOString(),
    config: structuredClone(c),
    coin: null,
    first: null,
    decisions: [],
  }
}
export function recordFlip(m: Match, face: 'heads' | 'tails'): Match {
  if (m.coin || m.first || m.config.method !== 'coin')
    throw new Error('orderLocked')
  return { ...m, coin: face }
}
export function chooser(m: Match): Slot | null {
  if (m.config.method === 'coin')
    return m.coin === null ? null : m.coin === 'heads' ? 'A' : 'B'
  if (m.config.method === 'seed') {
    const a = m.config.teams.A.seed,
      b = m.config.teams.B.seed
    if (
      !a ||
      !b ||
      a === b ||
      ![a, b].every((seed) => teamSchema.shape.seed.safeParse(seed).success)
    )
      return null
    return a < b ? 'A' : 'B'
  }
  return null
}
function roleAForFirstActor(m: Match, actor: Slot) {
  return replay(m.config, m.config.pool, []).next?.team === 'B'
    ? other(actor)
    : actor
}
export function assignOrder(m: Match, first: Slot): Match {
  if (m.first || (m.config.method === 'coin' && !m.coin))
    throw new Error('orderLocked')
  if (m.config.method === 'seed' && !chooser(m)) throw new Error('badSeed')
  if (directToss(m.config)) {
    const winner = chooser(m)!
    const expected = roleAForFirstActor(m, winner)
    if (first !== expected) throw new Error('orderLocked')
  }
  return { ...m, first }
}
// Input is either the winner's requested role or the manually selected first actor.
export function choosePosition(m: Match, choice: Slot): Match {
  const winner = chooser(m)
  if (m.config.method === 'seed' && !winner) throw new Error('badSeed')
  if (directToss(m.config)) {
    if (!winner || winner !== choice) throw new Error('orderLocked')
    return assignOrder(m, roleAForFirstActor(m, winner))
  }
  if (winner) return assignOrder(m, choice === 'A' ? winner : other(winner))
  return assignOrder(m, roleAForFirstActor(m, choice))
}
export function decide(m: Match, action: Decision): Match {
  if (!m.first) throw new Error('orderLocked')
  const decisions = [...m.decisions, action]
  replay(m.config, m.config.pool, decisions)
  return { ...m, decisions, clock: undefined }
}
export function undo(m: Match): Match {
  if (!m.decisions.length) throw new Error('noUndo')
  return { ...m, decisions: m.decisions.slice(0, -1), clock: undefined }
}
function turnDuration(m: Match) {
  if (!m.first || !m.config.timing) return 0
  const { next } = replay(m.config, m.config.pool, m.decisions)
  return next ? m.config.timing[next.kind] * 1000 : 0
}

export function syncMatchClock(m: Match, now: number): Match {
  const duration = turnDuration(m)
  if (!duration) return m.clock ? { ...m, clock: undefined } : m
  if (m.clock?.turn === m.decisions.length && m.clock.duration === duration) return m
  return { ...m, clock: startClock(m.decisions.length, duration, now) }
}

export function updateMatchClock(m: Match, command: ClockCommand, now: number): Match {
  if (!m.clock) return m
  const clock = commandClock(m.clock, command, now)
  return clock === m.clock ? m : { ...m, clock }
}

export function teamFor(m: Match, role: Slot) {
  return m.config.teams[role === 'A' ? m.first! : other(m.first!)]
}
export function resetMatch(w: Workspace): Workspace {
  return { ...w, match: null }
}
export function snapshotMaps(
  config: Config,
  custom: Workspace['custom'],
): MapSnapshot {
  return config.pool.map((id) => {
    const local = custom.find((m) => m.id === id)
    if (local) return { ...local }
    const map = catalog.find((m) => m.id === id)
    if (!map) throw new Error('missingMap')
    return { id, name: map.name, mode: map.mode }
  })
}
export function resolveSnapshot(snapshot: MapSnapshot): CatalogMap[] {
  return snapshot.map((map) => ({
    ...(catalog.find((m) => m.id === map.id) ?? { tags: ['custom'] }),
    ...map,
  }))
}
export function localDefinitions(snapshot: MapSnapshot) {
  return snapshot
    .filter((m) => m.id.startsWith('local-'))
    .map((m) => customMapSchema.parse(m))
}
export function isComplete(m: Match) {
  return !!m.first && !replay(m.config, m.config.pool, m.decisions).next
}
export function validateSnapshot(c: Config, maps: MapSnapshot) {
  if (maps.length !== c.pool.length || maps.some((m, i) => m.id !== c.pool[i]))
    throw new Error('missingMap')
  if (
    c.mode === 'standard' &&
    maps.some((m) => !['hostage', 'defusal'].includes(m.mode))
  )
    throw new Error('mixed')
  validateSetup(c, localDefinitions(maps))
}
export function validateMatch(m: Match, custom: Workspace['custom']) {
  if (m.snapshot) validateSnapshot(m.config, m.snapshot)
  else validateSetup(m.config, custom)
  if (
    (m.coin && m.config.method !== 'coin') ||
    (m.first && m.config.method === 'coin' && !m.coin) ||
    (!m.first && m.decisions.length)
  )
    throw new Error('corrupt')
  if (m.clock && (
    m.clock.turn !== m.decisions.length ||
    m.clock.duration !== turnDuration(m) ||
    (m.clock.phase === 'paused' && m.clock.remaining > m.clock.duration)
  )) throw new Error('corrupt')
  if (m.first && directToss(m.config))
    assignOrder({ ...m, first: null }, m.first)
  replay(m.config, m.config.pool, m.decisions)
}
export function archiveResult(w: Workspace, m: Match): Workspace {
  if (!m.snapshot || !isComplete(m)) throw new Error('corrupt')
  if (w.archive.length >= 32) throw new Error('archiveFull')
  return {
    ...w,
    archive: [{ id: crypto.randomUUID(), match: m }, ...w.archive],
  }
}
export function restore(raw: string): Workspace {
  const data = JSON.parse(raw)
  if (!Number.isInteger(data?.version)) throw new Error('corrupt')
  if (data.version !== 2 && data.version !== 3)
    throw new Error('unknownVersion')
  const w = workspaceSchema.parse(
    data.version === 2 ? { ...data, version: 3, archive: [] } : data,
  )
  const ids = new Set(allMaps(w.custom).map((m) => m.id))
  if (
    ids.size !== allMaps(w.custom).length ||
    [...w.draft.pool, ...w.pools.flatMap((p) => p.ids)].some(
      (id) => !ids.has(id),
    ) ||
    new Set(w.archive.map((a) => a.id)).size !== w.archive.length
  )
    throw new Error('corrupt')
  if (w.favorites) w.favorites = [...new Set(w.favorites.filter((id) => ids.has(id)))]
  if (w.match) {
    validateMatch(w.match, w.custom)
    if (isComplete(w.match))
      w.match.snapshot ??= snapshotMaps(w.match.config, w.custom)
  }
  for (const { match } of w.archive) {
    validateMatch(match, [])
    if (!match.snapshot || !isComplete(match)) throw new Error('corrupt')
  }
  return w
}

// Recover independent valid records only after the user chooses recovery.
export function salvageWorkspace(raw: string): Workspace {
  const w = emptyWorkspace()
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    return w
  }
  if (!Number.isInteger(data?.version)) throw new Error('corrupt')
  if (data.version !== 2 && data.version !== 3) return w
  const ids = new Set(catalog.map((m) => m.id))
  for (const item of Array.isArray(data.custom) ? data.custom : []) {
    const parsed = customMapSchema.safeParse(item)
    if (parsed.success && !ids.has(parsed.data.id)) {
      w.custom.push(parsed.data)
      ids.add(parsed.data.id)
    }
  }
  const favorites = workspaceSchema.shape.favorites.parse(data.favorites)
  if (favorites) w.favorites = [...new Set(favorites.filter((id) => ids.has(id)))]
  const draft = configSchema.safeParse(data.draft)
  if (draft.success) {
    w.draft = {
      ...draft.data,
      pool: draft.data.pool.filter((id) => ids.has(id)),
    }
    w.draftStarted = data.draftStarted === true
    w.separateDraft = data.separateDraft === true
    w.draftDate = z.iso.datetime().safeParse(data.draftDate).data
  }
  for (const item of Array.isArray(data.pools) ? data.pools : []) {
    const p = workspaceSchema.shape.pools.element.safeParse(item)
    if (p.success && p.data.ids.every((id) => ids.has(id))) w.pools.push(p.data)
  }
  for (const item of Array.isArray(data.profiles) ? data.profiles : []) {
    const p = teamSchema.safeParse(item)
    if (p.success) (w.profiles ??= []).push(p.data)
  }
  if (data.version === 3 && Array.isArray(data.archive)) {
    for (const item of data.archive) {
      const r = workspaceSchema.shape.archive.element.safeParse(item)
      if (
        !r.success ||
        w.archive.length === 32 ||
        w.archive.some((a) => a.id === r.data.id)
      )
        continue
      try {
        validateMatch(r.data.match, [])
        if (r.data.match.snapshot && isComplete(r.data.match))
          w.archive.push(r.data)
      } catch {
        /* The untouched backup retains invalid records. */
      }
    }
  }
  try {
    return restore(JSON.stringify({ ...w, match: data.match }))
  } catch {
    return w
  }
}

export function directToss(c: Config) {
  return c.method === 'coin' && c.preset === 'custom' && c.coinRule === 'direct'
}
export function teamEmblem(team: TeamInfo, slot: Slot) {
  return team.emblem ?? (slot === 'A' ? 'falcon' : 'spire')
}
