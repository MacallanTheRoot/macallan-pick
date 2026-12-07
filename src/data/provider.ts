import { z } from 'zod'
import { games, type Game } from '../features/games/rules'
export const poolTypes = [
  'active-duty',
  'competitive',
  'premier',
  'tournament',
  'standard',
] as const
const metadata = z.object({
  schemaVersion: z.literal(1),
  tournamentId: z.string().trim().min(1).optional(),
  game: z.enum(games),
  poolType: z.enum(poolTypes),
  patchVersion: z.string().trim().min(1).nullable(),
  effectiveDate: z.iso.date(),
  lastVerifiedAt: z.iso.date(),
  sourceUrls: z.array(z.url({ protocol: /^https$/ })).min(1),
})
const map = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
})
export const snapshotSchema = metadata
  .extend({ maps: z.array(map).min(1) })
  .refine(
    (s) =>
      new Set(s.maps.map((m) => m.id)).size === s.maps.length &&
      s.effectiveDate <= s.lastVerifiedAt &&
      (s.poolType === 'tournament') === Boolean(s.tournamentId),
  )
export type GameMap = z.infer<typeof map>
export type DataSourceMetadata = z.infer<typeof metadata>
export type MapPool = z.infer<typeof snapshotSchema>
export interface DataProvider {
  load(
    game: Game,
    type: MapPool['poolType'],
    tournamentId?: string,
  ): Promise<MapPool | undefined>
}
// Call only after editorial verification. Shape validation cannot establish provenance.
export function validateSnapshot(
  input: unknown,
  game: Game,
  type: MapPool['poolType'],
  tournamentId?: string,
) {
  const snapshot = snapshotSchema.parse(input)
  if (
    snapshot.game !== game ||
    snapshot.poolType !== type ||
    snapshot.tournamentId !== tournamentId
  )
    throw new Error('snapshot-identity')
  return snapshot
}
