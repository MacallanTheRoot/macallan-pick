// Old bookmarks refer to the original CS2 desk. An empty fragment is the game selector.
const legacy: Record<string, string> = {
  library: '/cs2',
  pools: '/cs2/maps',
  center: '/cs2/matches',
  'setup/cs2': '/cs2/setup',
  'setup/pool': '/cs2/setup/pool',
  match: '/cs2/match',
  sheet: '/cs2/sheet',
  'legacy-sheet': '/cs2/legacy-sheet',
  broadcast: '/cs2/broadcast',
  credits: '/legal',
  league: '/league/match',
}
export function routePath(fragment: string) {
  const raw = fragment.replace(/^#/, '')
  if (!raw) return '/'
  if (raw.startsWith('/')) return raw
  if (Object.hasOwn(legacy, raw)) return legacy[raw]
  for (const [prefix, target] of [
    ['pools/', '/cs2/maps/'],
    ['result/', '/cs2/result/'],
    ['league/result/', '/league/result/'],
    ['tools/', '/cs2/tools/'],
    ['shared/', '/cs2/shared/'],
  ])
    if (raw.startsWith(prefix)) return target + raw.slice(prefix.length)
  return '/' + raw
}
export const games = ['cs2', 'valorant', 'league'] as const
export type Game = (typeof games)[number]
export function routeGame(path: string) {
  return games.find((game) => game === path.split('/')[1])
}
