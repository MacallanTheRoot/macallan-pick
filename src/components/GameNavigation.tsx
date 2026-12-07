import { useTranslation } from 'react-i18next'
import { games, type Game } from '../routes'

export function GameNavigation({ game }: { game?: Game }) {
  const { t } = useTranslation()
  return (
    <nav className="game-nav" aria-label={t('platform.games')}>
      {games.map((id) => (
        <a
          key={id}
          href={'#/' + id}
          aria-current={id === game ? 'true' : undefined}
        >
          {id === 'cs2' ? 'CS2' : t('titles.' + (id === 'league' ? 'lol' : id))}
        </a>
      ))}
    </nav>
  )
}
export function PageNavigation({ game, path }: { game: Game; path: string }) {
  const { t } = useTranslation()
  const section = path.split('/')[2]
  const current =
    section === 'maps'
      ? 'maps'
      : ['matches', 'result', 'match', 'sheet', 'shared', 'coin', 'veto', 'side', 'draft'].includes(section)
        ? 'matches'
        : 'home'
  return (
    <nav className="page-nav wrap" aria-label={t('platform.pages')}>
      {(['home', 'maps', 'matches'] as const).map((id) => (
        <a
          key={id}
          href={'#/' + game + (id === 'home' ? '' : '/' + id)}
          aria-current={id === current ? 'page' : undefined}
        >
          {t('platform.' + id)}
        </a>
      ))}
    </nav>
  )
}
