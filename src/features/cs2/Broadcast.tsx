import { Check, CircleMinus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { restore, teamFor, resolveSnapshot } from './match'
import { workspaceKey } from './state'
import { allMaps } from '../games/cs2'
import { replay, other } from '../veto/series'
import { Photo, Emblem, MapName, MatchBrand, useText } from './UI'
import { TurnTimer } from './Timing'
import { PresentationControls, usePresentationRecord } from '../broadcast/Presentation'

export default function Broadcast() {
  const { t } = useText()
  const { t: common } = useTranslation()
  const heading = common('brand') + ' · ' + common('titles.cs2')
  const w = usePresentationRecord(workspaceKey, restore)
  const m = w?.match
  const controls = <PresentationControls exit="#/" />
  if (!m)
    return (
      <section className="studio broadcast">
        <p className="kicker">{heading}</p>
        <h1>{t('broadcast')}</h1>
        <p>{t('awaitMatch')}</p>
        {controls}
      </section>
    )
  const board = m.snapshot ? resolveSnapshot(m.snapshot) : allMaps(w.custom)
  const review = replay(m.config, m.config.pool, m.decisions)
  const next = m.first ? review.next : undefined
  return (
    <section className="studio broadcast">
      <div className="page-title">
        <div>
          <p className="kicker">{heading} · {m.config.format}</p>
          <h1>{t('broadcast')}</h1>
          <MatchBrand config={m.config} />
        </div>
        {controls}
      </div>
      <div className="lineup">
        {(['A', 'B'] as const).map((s) => (
          <div className={'squad' + (next && (next.team === 'A' ? m.first : other(m.first!)) === s ? ' acting' : '')} key={s} style={{ borderTopColor: m.config.teams[s].color }}>
            <Emblem team={m.config.teams[s]} slot={s} />
            <h2>{m.config.teams[s].name}</h2>
          </div>
        ))}
      </div>
      <div className="broadcast-turn">
        <div aria-live="polite">
          <h2>{!m.first ? t('startOrder') : next ? t('turn_' + next.kind, { name: teamFor(m, next.team).name }) : t('summary')}</h2>
          {next && <small>{t('turn', { n: review.history.length + 1, total: review.plan.length })}</small>}
        </div>
        {next && m.clock && <TurnTimer key={m.clock.turn} clock={m.clock} />}
      </div>
      <div className="broadcast-grid">
        {m.config.pool.map((id) => {
          const map = board.find((m) => m.id === id)!,
            event = review.history.find(
              (e) => e.mapId === id && e.kind !== 'side',
            )
          return (
            <article key={id} className={event?.kind}>
              <Photo map={map} />
              <MapName map={map} />
              {event && (
                <small>
                  {event.kind === 'ban' ? <CircleMinus size={14} /> : <Check size={14} />}
                  {t(event.kind)}{' '}
                  {'team' in event && teamFor(m, event.team).name}
                </small>
              )}
            </article>
          )
        })}
      </div>
      {review.maps.length > 0 && <h2 className="subhead">{t('mapOrder')}</h2>}
      <ol aria-label={t('mapOrder')}>
        {review.maps.map((map) => (
          <li key={map.mapId}>
            <strong>{board.find((m) => m.id === map.mapId)?.name}</strong>
            <p>{map.owner ? teamFor(m, map.owner).name : t('decider')}</p>
            {map.ct ? (
              <>
                <p className="ct">CT · {teamFor(m, map.ct).name}</p>
                <p className="terror">T · {teamFor(m, other(map.ct)).name}</p>
              </>
            ) : (
              <p>
                {t(
                  map.knife
                    ? 'knife'
                    : m.config.mode === 'mapOnly'
                      ? 'mapOnly'
                      : 'sidePending',
                )}
              </p>
            )}
          </li>
        ))}
      </ol>
      <small>{t('sameOrigin')}</small>
    </section>
  )
}
