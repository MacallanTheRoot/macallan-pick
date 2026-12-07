import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { PresentationControls, usePresentationRecord } from '../broadcast/Presentation'
import { Emblem, MatchBrand } from '../cs2/UI'
import { opposite, replay, slots } from '../games/league/series'
import { leagueWorkspaceKey, restoreLeague } from './store'
import rift from '../../../artifacts/publisher-art/map11.png'
import { RiotNotice } from '../../components/RiotNotice'

const DraftBroadcast = lazy(() => import('./DraftBroadcast'))

export default function LeagueBroadcast() {
  const { t } = useTranslation()
  const series = usePresentationRecord(leagueWorkspaceKey, restoreLeague)?.active
  const review = series && replay(series.config, series.events)
  const teams = series?.config.teams
  const current = review?.current
  const choosing = current?.entitled
    ? current.blue || current.first ? opposite(current.entitled) : current.entitled
    : null
  return (
    <section className="studio broadcast league-broadcast">
      <div className="page-title">
        <div>
          <p className="kicker">{t('brand')} · {t('titles.lol')}{series && ' · ' + series.config.format}</p>
          <h1>{t('cs.broadcast')}</h1>
        </div>
        <PresentationControls exit={series?.config.drafting ? "#/league/matches" : "#/"} />
      </div>
      {review && teams ? <>
        <MatchBrand config={series.config} />
        <div className="lineup">
          {slots.map((slot) => (
            <div key={slot} className="squad" style={{ borderTopColor: teams[slot].color }}>
              <Emblem slot={slot} team={teams[slot]} />
              <h2>{teams[slot].name}</h2>
              {(!series.config.drafting || review.score.A + review.score.B > 0) && <strong className="broadcast-score">{review.score[slot]}</strong>}
            </div>
          ))}
        </div>
        <div className="rift-strip">
          <img src={rift} alt="" />
          <div>
            <h2>{t('league.map')}</h2>
            <p>{review.champion ? t('league.seriesWinner') + ' · ' + teams[review.champion].name :
              current?.blue && current.first ? t('league.ready') :
              choosing ? t('league.turn', { name: teams[choosing].name }) : t('league.who')}</p>
          </div>
        </div>
        {series.config.drafting && <Suspense fallback={<p role="status">{t('champ.loading')}</p>}><DraftBroadcast series={series} /></Suspense>}
        <ol>
          {review.games.map((game) => <li key={game.number}>
            <strong>{t('league.game')} {game.number}</strong>
            {game.blue && <><p>{t('league.blue')} · {teams[game.blue].name}</p>
              <p>{t('league.red')} · {teams[opposite(game.blue)].name}</p></>}
            {game.first && <p>{t('league.first')} · {teams[game.first].name}</p>}
            {game.winner ? <p>{t('league.gameWinner')} · {teams[game.winner].name}</p> :
              game.entitled && <p>{t('league.entitled')} · {teams[game.entitled].name}</p>}
          </li>)}
        </ol>
      </> : <p>{t('cs.awaitMatch')}</p>}
      <small>{t('cs.sameOrigin')}</small>
      <RiotNotice />
    </section>
  )
}
