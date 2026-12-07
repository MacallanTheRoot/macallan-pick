import { playSound } from '../preferences/audio'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CoinArena } from '../coin/CoinArena'
import { drawCoinFace } from '../coin/random'
import { useCoinMotion } from '../coin/useCoinMotion'
import { Emblem, MatchBrand } from '../cs2/UI'
import {
  advance,
  blank,
  choices,
  opposite,
  replay,
  sideChoice,
  slots,
  undo,
  type Event,
  type Series,
} from '../games/league/series'
import { archive, useLeague } from './store'
import { LeagueSetup } from './Setup'
import { useSheet } from '../setup/session'
import { LeagueSheet } from './Sheet'
import rift from '../../../artifacts/publisher-art/map11.png'
import { draftComplete } from '../games/league/draft'
import { RiotNotice } from '../../components/RiotNotice'
import './league.css'

const ChampionDraft = lazy(() => import('./ChampionDraft'))
const ImportSeries = lazy(() => import('./ImportSeries'))

function Arena({ s, archived, draftArena }: { s: Series; archived: boolean; draftArena: boolean }) {
  const { t } = useTranslation(),
    text = (k: string) => t('league.' + k)
  const change = useLeague((state) => state.change)
  const { current: g, champion, score } = replay(s.config, s.events)
  const c = s.config,
    name = (id: 'A' | 'B') => c.teams[id].name
  const { moving, flight, tossId, start } = useCoinMotion('league', c.muted)
  const [showToss, setShowToss] = useState(false)
  const method = g.number === 1 ? c.opening : c.next
  const coin = s.events.find((e) => e.kind === 'coin')
  const coinPanel = method === 'coin' && (!g.entitled || moving || showToss) && !archived
  const actor =
    g.entitled && (g.blue || g.first ? opposite(g.entitled) : g.entitled)
  function act(event: Event) {
    const ok = change((w) => {
      if (w.active !== s || archived) throw Error('wrongTurn')
      return { ...w, active: advance(s, event, Date.now()) }
    })
    if (ok && event.kind !== 'coin') {
      const active = useLeague.getState().w.active!
      const review = replay(active.config, active.events)
      playSound('league', review.champion ? 'complete' : event.kind === 'choose' ? 'side' : 'turn', { gesture: true, muted: c.muted })
      if (event.kind === 'choose' && review.current.draft) location.hash = '/league/draft'
    }
    return ok
  }
  function flip() {
    if (coin || moving || useLeague.getState().w.active?.events.some((e) => e.kind === 'coin')) return
    if (!change((w) => {
      if (w.active !== s || archived || method !== 'coin' || g.entitled) throw Error('wrongTurn')
      return { ...w, active: advance(s, { kind: 'coin', face: drawCoinFace() }, Date.now()) }
    })) return
    setShowToss(true)
    start()
  }
  if (draftArena && g.draft && !champion && !archived)
    return <Suspense fallback={<p role="status">{t('champ.loading')}</p>}><ChampionDraft key={g.number} s={s} /></Suspense>
  return (
    <>
      <div className="league-heading">
        <div>
          <small>
            {t('titles.lol')} · {c.format}
          </small>
          <h1>{text(champion ? 'completed' : 'selection')}</h1>
        </div>
        <div className="tools">
          <a href="#/league/matches">{t('cs.center')}</a>
          {!archived && <a href="#/league/broadcast" target="_blank" rel="noreferrer">{t('cs.broadcast')} ↗</a>}
        </div>
      </div>
      <MatchBrand config={c} />
      <div className="league-score">
        {slots.map((slot) => (
          <div key={slot} style={{ borderLeftColor: c.teams[slot].color }}>
            <Emblem team={c.teams[slot]} slot={slot} />
            <span>
              {c.teams[slot].name}
              <small>{c.teams[slot].tag}</small>
            </span>
            {(score.A + score.B > 0 || !c.drafting) && <b>{score[slot]}</b>}
          </div>
        ))}
      </div>
      {champion ? (
        <p className="league-winner">
          {text('seriesWinner')} · {name(champion)}
        </p>
      ) : (
        <section className={'league-arena' + (coinPanel ? ' league-coin-arena' : '')}>
          {!coinPanel && <figure>
            <img src={rift} alt="" />
            <figcaption>{text('map')}</figcaption>
          </figure>}
          <div className="league-action">
            <small>
              {text('game')} {g.number} · {c.format}
            </small>
            <div aria-live="polite">
              <h2>
                {moving
                  ? t('cs.spinning')
                  : coinPanel && g.entitled
                    ? t('league.turn', { name: name(g.entitled) })
                    : !g.entitled
                    ? text('who')
                    : g.blue && g.first
                      ? text('ready')
                      : t('league.turn', { name: actor && name(actor) })}
              </h2>
            </div>
            {!g.entitled || coinPanel ? (
              <>
                {method === 'coin' ? (
                  <>
                    <CoinArena game="league" design={c.coinDesign} face={coin?.face ?? null}
                      flight={flight} tossId={tossId} teams={c.teams} />
                    {coin && !moving ? (
                      <>
                        <div className="coin-actions">
                          <p className="face-result">{t('cs.' + coin.face)} · {t('coin.firstSelection')}</p>
                          <button className="action" onClick={() => setShowToss(false)}>{text('coinContinue')}</button>
                        </div>
                      </>
                    ) : (
                      <div className="coin-actions">
                        <button className="action" disabled={moving} onClick={flip}>{t(moving ? 'cs.spinning' : 'cs.flip')}</button>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      {text(
                        c.preset === 'lec-2026-regular-v3.1'
                          ? 'leagueAssigned'
                          : 'chooseEntitlement',
                      )}
                    </p>
                    <div className="tools">
                      {slots.map((team) => (
                        <button
                          key={team}
                          onClick={() => act({ kind: 'entitle', team })}
                        >
                          {name(team)}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <>
                <p>
                  {text('entitled')} · {name(g.entitled)}
                  {g.number === 1 && coin && ' / ' + t('cs.' + coin.face)}
                </p>
                {(!g.blue || !g.first) && actor ? (
                  <>
                    <p>
                      {text(
                        c.preset !== 'custom'
                          ? 'resolvedHelp'
                          : c.priority === 'coupled'
                            ? 'coupledHelp'
                            : 'choiceHelp',
                      )}
                    </p>
                    <div className="league-options">
                      {choices
                        .filter((v) =>
                          sideChoice(v)
                            ? !g.blue
                            : !g.first && c.priority === 'independent',
                        )
                        .map((value) => (
                          <button
                            key={value}
                            aria-label={text(value)}
                            aria-describedby={'assignment-' + value}
                            className={'side-' + value}
                            onClick={() =>
                              act({ kind: 'choose', team: actor, value })
                            }
                          >
                            <strong>{text(value)}</strong>
                            <small id={'assignment-' + value}>
                              {name(opposite(actor))} ·{' '}
                              {text(
                                (
                                  {
                                    blue: 'red',
                                    red: 'blue',
                                    first: 'second',
                                    second: 'first',
                                  } as const
                                )[value],
                              )}
                            </small>
                          </button>
                        ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="league-assigned">
                      {slots.map((team) => (
                        <div key={team}>
                          <b>{name(team)}</b>
                          <span>
                            {text(g.blue === team ? 'blue' : 'red')} ·{' '}
                            {text(g.first === team ? 'first' : 'second')}
                          </span>
                        </div>
                      ))}
                    </div>
                    {g.draft && <p><a className="action" href="#/league/draft">
                      {t(draftComplete(g.draft) ? 'champ.reviewDraft' : 'champ.openDraft')}
                    </a></p>}
                    {(!g.draft || draftComplete(g.draft)) && <>
                    <p>{text('manualResult')}</p>
                    <div className="tools">
                      {slots.map((team) => (
                        <button
                          key={team}
                          onClick={() => {
                            if (
                              window.confirm(
                                t('league.confirmWin', {
                                  name: name(team),
                                  n: g.number,
                                }),
                              )
                            )
                              act({ kind: 'win', team })
                          }}
                        >
                          {t('league.won', { name: name(team) })}
                        </button>
                      ))}
                    </div></>}
                  </>
                )}
              </>
            )}
          </div>
        </section>
      )}
      {!archived && (
        <div className="tools no-print">
          <button
            disabled={
              !s.events.length || s.events.at(-1)?.kind === 'coin' || moving
            }
            onClick={() => {
              if (!champion || window.confirm(text('correct')))
                change((w) => ({ ...w, active: undo(s, Date.now()) }))
            }}
          >
            {t('cs.undo')}
          </button>
          {champion ? (
            <button
              className="action"
              onClick={() => {
                if (
                  change((w) => ({
                    ...archive(w, s),
                    draft: structuredClone(c),
                  }))
                )
                  location.hash = '/league/matches'
              }}
            >
              {text('archive')}
            </button>
          ) : (
            <button
              onClick={() => {
                if (window.confirm(text('cancelSeries')))
                  change((w) => ({
                    ...w,
                    active: null,
                    draft: structuredClone(c),
                  }))
              }}
            >
              {text('returnSetup')}
            </button>
          )}
        </div>
      )}
      {!moving && <LeagueSheet s={s} archived={archived} />}
      {archived && (
        <button
          className="no-print"
          onClick={() => {
            if (
              window.confirm(t('cs.deleteConfirm')) &&
              change((w) => ({
                ...w,
                archive: w.archive.filter((a) => a.id !== s.id),
              }))
            )
              location.hash = '/league/matches'
          }}
        >
          {t('cs.deleteRecord')}
        </button>
      )}
    </>
  )
}
export default function LeagueDesk({
  id,
  home,
  center,
  quick,
  tournament,
  draftArena,
}: {
  id?: string
  home: boolean
  center: boolean
  quick: boolean
  tournament: boolean
  draftArena: boolean
}) {
  const { t } = useTranslation(),
    { w, issue } = useLeague()
  const s = id ? w.archive.find((a) => a.id === id) : w.active
  return (
    <div className="studio league">
      {issue && (
        <p role="alert">
          {t('league.' + issue, { defaultValue: t('champ.' + issue, { defaultValue: t('champ.storageIssue') }) })}{' '}
          <button onClick={() => location.reload()}>{t('cs.reload')}</button>
        </p>
      )}
      {center ? (
        <>
          <h1>{t('platform.matches')}</h1>
          <LeagueRecords />
        </>
      ) : home ? (
        <>
          <section className="league-hero league-entrance" style={{ backgroundImage: `url(${rift})` }}>
            <div>
              <small>{t('titles.lol')}</small>
              <h1>{t('champ.home')}</h1>
              <p>{t('champ.homeIntro')}</p>
              <div className="tools">
                {s ? <a className="action" href="#/league/match">{t('platform.resume')}</a>
                  : <a className="action" href="#/league/quick">{t('champ.quick')}</a>}
                <a href="#/league/tournament">{t('champ.tournament')}</a>
                <a href="#/league/champions">{t('champ.library')}</a>
              </div>
            </div>
          </section>
          {!s && <LeagueSetup compact />}
        </>
      ) : (quick || tournament) && s ? (
        <div className="league-panel"><h1>{t(tournament ? 'champ.tournament' : 'champ.quick')}</h1>
          <p>{t('champ.activeSeries')}</p><a className="action" href="#/league/match">{t('platform.resume')}</a></div>
      ) : s ? (
        <Arena key={s.id} s={s} archived={!!id} draftArena={draftArena} />
      ) : id ? (
        <a href="#/league/matches">{t('cs.center')}</a>
      ) : (
        <LeagueSetup full={tournament} />
      )}
      <RiotNotice />
    </div>
  )
}
export function LeagueRecords() {
  const { t } = useTranslation(),
    { w } = useLeague()
  const legacy = useSheet((state) => state.sheet?.game === 'lol')
  return (
    <section className="league-records">
      <h2>{t('titles.lol')}</h2>
      <a href={w.active ? '#/league/match' : '#/league/quick'}>
        {t('league.' + (w.active ? 'openSeries' : 'setup'))}
      </a>
      {!w.active && !w.archive.length && <p>{t('platform.archiveEmpty')}</p>}
      {!w.active &&
        JSON.stringify(w.draft) !== JSON.stringify(blank()) &&
        (w.draft.teams.A.name || w.draft.teams.B.name) && (
          <p>
            {t('cs.draftState')} · {w.draft.teams.A.name || t('cs.teamA')} /{' '}
            {w.draft.teams.B.name || t('cs.teamB')} · {w.draft.format}
          </p>
        )}
      {legacy && (
        <p>
          <a href="#/league/legacy-sheet">{t('cs.legacyLink')}</a>
        </p>
      )}
      <Suspense fallback={null}><ImportSeries /></Suspense>
      {[...(w.active ? [w.active] : []), ...w.archive].map((s) => {
        const r = replay(s.config, s.events),
          archived = s !== w.active
        return (
          <article key={s.id}>
            <a href={archived ? '#/league/result/' + s.id : '#/league/match'}>
              {s.config.teams.A.name} / {s.config.teams.B.name}
            </a>
            <p>
              {s.config.format} · {t('league.' + s.config.opening)} ·{' '}
              {t('league.' + (r.champion ? 'completed' : 'progress'))}
              {r.score.A + r.score.B > 0 && ' · ' + r.score.A + ' – ' + r.score.B}
            </p>
          </article>
        )
      })}
    </section>
  )
}
