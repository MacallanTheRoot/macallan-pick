import { validateExchangeImages } from '../broadcast/exchangeFiles'
import { z } from 'zod'
import { catalog, customMapSchema } from '../games/cs2'
import {
  configSchema,
  createMatch,
  isComplete,
  localDefinitions,
  matchSchema,
  snapshotMaps,
  snapshotSchema,
  validateMatch,
  validateSnapshot,
  type Config,
  type MapSnapshot,
  type Match,
  type Workspace,
} from './match'

export { downloadBlob, downloadJSON } from '../broadcast/exchangeFiles'
export type Imported = {
  kind: 'result' | 'configuration'
  config: Config
  snapshot: MapSnapshot
  match?: Match
}
const header = z.object({
  game: z.literal('cs2'),
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
})
const poolLimit = 2048
const decisionLimit = 2060
const exceeds = (value: unknown, limit: number) => Array.isArray(value) && value.length > limit

export async function importMatch(file: File): Promise<Imported> {
  if (file.size > 8_000_000) throw new Error('invalidImport')
  const data = JSON.parse(await file.text())
  const { schemaVersion } = header.parse(data)
  const kind =
    schemaVersion === 1
      ? 'result'
      : z.enum(['result', 'configuration']).parse(data.kind)
  const session = kind === 'result' ? data.session : undefined
  const rawConfig = kind === 'result' ? session?.config : data.config
  const rawSnapshot = kind === 'result' ? session?.snapshot : data.snapshot
  // Reject oversized collections before validating each entry and building errors.
  if (exceeds(rawConfig?.pool, poolLimit) || exceeds(rawSnapshot, poolLimit) ||
      exceeds(session?.decisions, decisionLimit) || (schemaVersion === 1 && exceeds(data.pool, poolLimit)))
    throw new Error('invalidImport')
  const match = kind === 'result' ? matchSchema.parse(session) : undefined
  const config = match?.config ?? configSchema.parse(data.config)
  let snapshot: MapSnapshot
  if (schemaVersion === 1) {
    const pool = z
      .array(z.object({ id: z.string() }).passthrough())
      .max(poolLimit)
      .parse(data.pool)
    if (
      pool.length !== config.pool.length ||
      pool.some((map, i) => map.id !== config.pool[i])
    )
      throw new Error('invalidImport')
    snapshot = snapshotMaps(
      config,
      pool
        .filter((m) => !catalog.some((c) => c.id === m.id))
        .map((m) => customMapSchema.parse(m)),
    )
  } else snapshot = snapshotSchema.parse(match ? match.snapshot : data.snapshot)
  validateSnapshot(config, snapshot)
  if (match) {
    match.snapshot = snapshot
    validateMatch(match, localDefinitions(snapshot))
    if (!isComplete(match)) throw new Error('invalidImport')
  }
  const teams = Object.values(config.teams)
  if (
    [
      ...teams.flatMap((t) => [t.name, t.tag ?? '']),
      ...snapshot.map((m) => m.name),
    ].some((s) => /[<>\p{Cc}]/u.test(s))
  )
    throw new Error('invalidImport')
  const images = new Set([
    config.tournamentLogo,
    ...teams.map((t) => t.logo),
    ...localDefinitions(snapshot).map((m) => m.image),
  ])
  await validateExchangeImages(images)
  return { kind, config, snapshot, match }
}
export function startFrom(
  w: Workspace,
  config: Config,
  snapshot: MapSnapshot,
  rematch: boolean,
): Workspace {
  const custom = [...w.custom]
  const pool = [...config.pool]
  for (const m of localDefinitions(snapshot)) {
    const existing = custom.find((x) => x.id === m.id)
    if (!existing) custom.push(m)
    else if (
      JSON.stringify(customMapSchema.parse(existing)) !== JSON.stringify(m)
    ) {
      const id = 'local-' + crypto.randomUUID()
      custom.push({ ...m, id })
      pool[pool.indexOf(m.id)] = id
    }
  }
  const draft = { ...structuredClone(config), pool }
  return {
    ...w,
    draft,
    draftStarted: true,
    draftDate: new Date().toISOString(),
    custom,
    match: rematch ? createMatch(draft, custom) : null,
  }
}
