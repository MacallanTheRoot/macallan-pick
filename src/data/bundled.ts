import { validateSnapshot, type DataProvider } from './provider'
import type { Game } from '../features/games/rules'

import { queueMaps, type Queue } from '../features/games/cs2'
const memberships: Record<string, Queue> = {
  'active-duty': 'active',
  competitive: 'competitive',
  premier: 'premier',
}
interface SnapshotHeader {
  game: string
  poolType: string
  tournamentId?: string
}

// Only reviewed files belong in this directory. Validate the full payload on read.
export const candidates = Object.values(
  import.meta.glob<SnapshotHeader>('./snapshots/*.json', {
    eager: true,
    import: 'default',
  }),
).map((snapshot) => {
  const queue = memberships[snapshot.poolType]
  if (snapshot.game !== 'cs2' || !queue) return snapshot
  return {
    ...snapshot,
    maps: queueMaps(queue).map(({ id, name }) => ({ id, name })),
  }
})

export function tournamentIds(game: Game) {
  return candidates.flatMap((snapshot) =>
    snapshot.game === game &&
    snapshot.poolType === 'tournament' &&
    snapshot.tournamentId
      ? [snapshot.tournamentId]
      : [],
  )
}

export const bundled: DataProvider = {
  async load(game, type, tournamentId) {
    const raw = candidates.find(
      (snapshot) =>
        snapshot.game === game &&
        snapshot.poolType === type &&
        snapshot.tournamentId === tournamentId,
    )
    return raw && validateSnapshot(raw, game, type, tournamentId)
  },
}
