import { teamFor, type Match } from './match'
import { other, replay } from '../veto/series'
import { catalog, type CatalogMap } from '../games/cs2'
import { prefetchPoster, renderSeriesPoster, type Poster } from '../broadcast/poster'

export function posterImages(m: Match, maps: CatalogMap[]) {
  return prefetchPoster(m.config, m.config.teams, maps,
    (source) => catalog.some((map) => map.image === source || map.thumbnail === source),
  )
}
export function renderPoster(
  m: Match,
  lookup: (id: string) => CatalogMap,
  t: (key: string) => string,
  images: ReturnType<typeof posterImages>,
) {
  const cards = replay(m.config, m.config.pool, m.decisions).maps.map((entry): Poster['cards'][number] => ({
    artwork: lookup(entry.mapId),
    selection: entry.owner ? t('pick') + ' · ' + teamFor(m, entry.owner).name : t('decider'),
    sides: entry.ct ? ['CT  ' + teamFor(m, entry.ct).name, 'T  ' + teamFor(m, other(entry.ct)).name] : undefined,
    note: t(entry.knife ? 'knife' : 'mapOnly'),
  }))
  return renderSeriesPoster({ game: 'cs2', brand: m.config, teams: m.config.teams, format: m.config.format, cards }, t, images)
}
