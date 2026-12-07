import { PresentationControls, usePresentationRecord } from '../broadcast/Presentation'
import { RiotNotice } from '../../components/RiotNotice'
import { MatchBrand } from '../cs2/UI'
import { TurnTimer } from '../cs2/Timing'
import { review, teamFor } from '../games/valorant/match'
import { role, slots } from '../games/valorant/series'
import { restoreValorant, valorantKey } from './store'
import { MapPhoto, root, SeriesMaps, TeamName, Title, useValText } from './ui'

export function Broadcast() {
  const { t } = useValText()
  const match = usePresentationRecord(valorantKey, restoreValorant)?.active
  const snapshot = match ? review(match) : null
  const next = match?.roleA && snapshot?.next
  return <section className="val-broadcast">
    <Title title={t('broadcast')} branded><PresentationControls exit={root + '/matches'} /></Title>
    {match && snapshot ? <>
      <MatchBrand config={match.config} />
      <div className="val-lineup">
        {slots.map((slot) => <div key={slot} data-acting={!!next && role(next.team, match.roleA!) === slot}>
          <TeamName teams={match.config.teams} slot={slot} />
        </div>)}
      </div>
      <div className="val-turn">
        <div aria-live="polite">
          <p className="kicker">{match.config.rules.format} {next && '· ' + t(next.kind)}</p>
          <h2>{next ? teamFor(match, next.team).name : t(match.roleA ? 'result' : 'awaitingOrder')}</h2>
        </div>
        {next && match.clock && <TurnTimer key={match.clock.turn} clock={match.clock} />}
      </div>
      {snapshot.maps.length > 0 && <SeriesMaps match={match} maps={snapshot.maps} />}
      <ul className="val-broadcast-grid">
        {match.config.rules.pool.map((map) => {
          const decision = snapshot.history.find((row) => row.mapId === map.id)
          return <li key={map.id} data-map-state={decision?.kind}>
            <div className="val-map-art"><MapPhoto map={map} small /></div>
            <div><strong>{map.name}</strong>{decision && <small>{t(decision.kind)}</small>}</div>
          </li>
        })}
      </ul>
    </> : <p>{t('noMatch')}</p>}
    <RiotNotice />
  </section>
}
