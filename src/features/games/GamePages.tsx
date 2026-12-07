import { ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { RiotNotice } from '../../components/RiotNotice'
import { games } from '../../routes'
import cs2 from '../../assets/cs2.webp'
import lol from '../../../artifacts/publisher-art/Ashe_0.jpg'
import haven from '../../../artifacts/publisher-art/haven.png'
import rift from '../../../artifacts/publisher-art/map11.png'
import standard from '../../data/snapshots/lol.json'

export const covers = { cs2, valorant: haven, lol }
export function GameSelection() {
  const { t } = useTranslation()
  return (
    <section className="studio game-selection">
      <h1>{t('platform.choose')}</h1>
      <div className="game-grid">
        {games.map((game) => {
          const key = game === 'league' ? 'lol' : game
          return (
            <a className="game-entry" key={game} href={'#/' + game}>
              <img src={covers[key]} alt="" />
              <span className="entry-caption">
                <small>{t('platform.available')}</small>
                <strong>{t('titles.' + key)}</strong>
                <ArrowUpRight size={22} aria-hidden="true" />
              </span>
            </a>
          )
        })}
      </div>
      <RiotNotice />
    </section>
  )
}

export function GameReference() {
  const { t } = useTranslation()
  return (
    <section className="studio game-feature">
      <div className="feature-frame">
        <div>
          <p className="kicker">{t('titles.lol')}</p>
          <h1>{t('league.map')}</h1>
          <p>{t('platform.riftHelp')}</p>
          <a className="back" href={standard.sourceUrls[1]}>{t('sources')}</a>
          <a className="back" href="#/league/champions">{t('champ.library')}</a>
        </div>
        <img className="rift-map" src={rift} alt={t('league.map')} />
      </div>
      <RiotNotice />
    </section>
  )
}
