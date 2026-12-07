import { allMaps, type CustomMap } from './cs2'
import {
  choosePosition,
  createMatch,
  defaults,
  type Config,
} from '../cs2/match'

export function quickMode(pool: string[], custom: CustomMap[]): Config['mode'] {
  const maps = allMaps(custom)
  const modes = pool.map((id) => maps.find((map) => map.id === id)?.mode)
  return modes.every((m) => m === 'wingman')
    ? 'wingman'
    : modes.every((m) => m === 'defusal' || m === 'hostage')
      ? 'standard'
      : 'mapOnly'
}

export function quickMatch(
  entrants: [string, string] | Config['teams'],
  format: Config['format'],
  pool: string[],
  order: 'A' | 'B' | 'coin',
  custom: CustomMap[],
) {
  const mode = quickMode(pool, custom)
  const teams = Array.isArray(entrants)
    ? {
        A: { ...defaults.teams.A, name: entrants[0], seed: null },
        B: { ...defaults.teams.B, name: entrants[1], seed: null },
      }
    : entrants
  const match = createMatch(
    {
      ...defaults,
      format,
      pool,
      mode,
      preset: 'custom',
      coinRule: 'direct',
      method: order === 'coin' ? 'coin' : 'manual',
      teams: {
        A: { ...teams.A, name: teams.A.name.trim() || defaults.teams.A.name },
        B: { ...teams.B, name: teams.B.name.trim() || defaults.teams.B.name },
      },
    },
    custom,
  )
  return order === 'coin' ? match : choosePosition(match, order)
}
