import { validateSnapshot } from '../../../data/provider'
import standard from '../../../data/snapshots/valorant-standard.json'
import rotation from '../../../data/snapshots/valorant.json'
import premier from '../../../data/snapshots/valorant-premier.json'
import shanghai from '../../../data/snapshots/valorant-shanghai-2026.json'
import gameChangers from '../../../data/snapshots/valorant-game-changers-2026.json'
import naQualifier from '../../../data/snapshots/valorant-na-qualifier-2027.json'

export const standardPool = validateSnapshot(standard, 'valorant', 'standard')
export const competitivePool = validateSnapshot(rotation, 'valorant', 'competitive')
export const premierStage = validateSnapshot(premier, 'valorant', 'premier')
export const eventPools = {
  shanghai: validateSnapshot(shanghai, 'valorant', 'tournament', 'champions-shanghai-2026'),
  gameChangers: validateSnapshot(gameChangers, 'valorant', 'tournament', 'game-changers-championship-2026'),
  naQualifier: validateSnapshot(naQualifier, 'valorant', 'tournament', 'vct-americas-kickoff-na-qualifier-2027'),
}
export const standardById = new Map(standardPool.maps.map((map) => [map.id, map]))
