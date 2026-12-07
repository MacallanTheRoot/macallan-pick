import { posterImages, renderPoster } from './poster'
import { blocksShortcut, KeyboardHelp } from '../../components/KeyboardHelp'
import { playSound } from '../preferences/audio'
import { OperatorTimer } from './Timing'
import { downloadBlob, downloadJSON } from './exchange'
import { resolveSnapshot } from './match'
import { shareFragment } from './share'
import { CoinArena } from '../coin/CoinArena'
import { drawCoinFace } from '../coin/random'
import { useCoinMotion } from '../coin/useCoinMotion'
import { Journey } from './Journey'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  CircleMinus,
  Flag,
  RotateCcw,
  Printer,
  Copy,
  Download,
} from 'lucide-react'
import { activeDuty, allMaps, type CatalogMap } from '../games/cs2'
import { other, replay, type Decision, type Slot } from '../veto/series'
import { useWorkspace } from './state'
import {
  choosePosition,
  directToss,
  chooser,
  decide,
  recordFlip,
  teamFor,
  undo,
  type Match,
} from './match'
import { Emblem, MapName, MatchBrand, Photo, Reset, Sequence, useText } from './UI'
type Review = ReturnType<typeof replay>
function useMatchChange() {
  const change = useWorkspace((s) => s.change)
  return (fn: (m: Match) => Match) =>
    change((w) => {
      if (!w.match) throw new Error('orderLocked')
      return { ...w, match: fn(w.match) }
    })
}
function BroadcastLink() {
  const { t } = useText()
  return (
    <a
      className="broadcast-link"
      href="#/cs2/broadcast"
      target="_blank"
      rel="noreferrer"
    >
      {t('broadcast')} ↗
    </a>
  )
}
function Lineup({ match: m, acting }: { match: Match; acting?: Slot }) {
  const { t } = useText()
  return (
    <div className="lineup">
      {(['A', 'B'] as const).map((role) => {
        const slot = m.first ? (role === 'A' ? m.first : other(m.first)) : role
        const team = m.config.teams[slot]
        return (
          <div
            className={'squad ' + (acting === role ? 'acting' : '')}
            key={role}
            style={{ borderTopColor: team.color }}
          >
            <Emblem team={team} slot={slot} />
            <div>
              <small>
                {t(m.first ? 'role' + role : 'team' + slot)}
                {team.seed ? ' · ' + t('seed') + ' ' + team.seed : ''}
              </small>
              <h2>{team.name}</h2>
              {team.tag && <b className="squad-tag">{team.tag}</b>}
            </div>
            {acting === role && <Flag size={15} aria-label={t('acting')} />}
          </div>
        )
      })}
    </div>
  )
}
function Order({ m, review }: { m: Match; review: Review }) {
  const { t } = useText(),
    change = useMatchChange()
  const { moving, flight, tossId, start } = useCoinMotion('cs2', m.config.muted)
  const winner = moving ? null : chooser(m)
  const direct = directToss(m.config)
  function flip() {
    if (m.coin || moving || useWorkspace.getState().w.match?.coin) return
    const ok = change((match) => {
      if (match !== m || match.coin || match.first || match.config.method !== 'coin') throw Error('orderLocked')
      return recordFlip(match, drawCoinFace())
    })
    if (ok) start()
  }
  function choose(slot: Slot) {
    if (change((match) => choosePosition(match, slot)))
      playSound('cs2', review.next ? 'turn' : 'complete', { gesture: true, muted: m.config.muted })
  }
  return (
    <>
      <div className="page-title">
        <div>
          <p className="kicker">
            {t('cs2')} / {m.config.format}
          </p>
          <h1>{t('startOrder')}</h1>
          <MatchBrand config={m.config} />
        </div>
        <Reset disabled={moving} />
      </div>
      {m.config.method !== 'coin' && <Lineup match={m} />}
      <section
        className={
          'order-board toss-arena surface ' +
          (m.config.method === 'coin' ? 'with-coin' : '')
        }
      >
        {m.config.method === 'coin' && (
          <div className="toss-display">
            <CoinArena face={m.coin} flight={flight} tossId={tossId} design={m.config.coinDesign} teams={m.config.teams} />
          </div>
        )}
        <div className="order-choice coin-actions">
          <p className="kicker">{t('method_' + m.config.method)}</p>
          <h2 aria-live="polite">
            {moving
              ? t('spinning')
              : winner
                ? m.config.teams[winner].name +
                  ' · ' +
                  t(direct ? 'wonToss' : 'choosesOrder')
                : t(
                    m.config.method === 'coin'
                      ? 'ready'
                      : review.next
                        ? 'chooseFirst'
                        : 'automaticMap',
                  )}
          </h2>
          {winner && m.coin && (
            <p className="face-result">
              {t(m.coin)} ·{' '}
              {direct && review.next
                ? t('actsFirst', { name: m.config.teams[winner].name })
                : m.config.teams[winner].name}
            </p>
          )}
          {m.config.method === 'coin' && (!m.coin || moving) ? (
            <button disabled={moving} className="action" onClick={flip}>
              {t(moving ? 'spinning' : 'flip')}
            </button>
          ) : direct && winner ? (
            <button
              className="action"
              onClick={() => choose(winner)}
            >
              {review.next ? t('continueVeto') : t('viewSeries')}
            </button>
          ) : (
            <>
              <p>
                {t(
                  winner
                    ? 'chooseRole'
                    : review.next
                      ? 'chooseFirst'
                      : 'chooseA',
                )}
              </p>
              <div className="tools">
                {(['A', 'B'] as const).map((role) => (
                  <button
                    key={role}
                    aria-label={
                      winner ? t('role' + role) : m.config.teams[role].name
                    }
                    onClick={() => choose(role)}
                  >
                    <span>
                      {winner ? t('role' + role) : m.config.teams[role].name}
                      {winner && review.next && (
                        <small>
                          {t('actsFirst', {
                            name: m.config.teams[
                              review.next.team === role ? winner : other(winner)
                            ].name,
                          })}
                        </small>
                      )}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
      {!m.coin && (
        <button
          className="text-control"
          onClick={() => {
            if (
              useWorkspace.getState().w.separateDraft &&
              !window.confirm(t('replaceDraft'))
            )
              return
            const ok = useWorkspace.getState().change((w) => {
              if (w.match?.first || w.match?.coin)
                throw new Error('orderLocked')
              return {
                ...w,
                match: null,
                draft: m.config,
                draftStarted: true,
                separateDraft: false,
              }
            })
            if (ok) location.hash = '/cs2/setup'
          }}
        >
          {t('returnSetup')}
        </button>
      )}
      <details className="order-rules">
        <summary>{t('rules')}</summary>
        <p>{t('roleHelp')}</p>
        {m.config.preset === 'major' &&
          (m.config.method !== 'seed' ||
            !m.config.pool.every((id) => activeDuty.includes(id))) && (
            <p>{t('localOrder')}</p>
          )}
        <p>
          {review.next
            ? t('openingAction', {
                role: t('role' + review.next.team),
                action: t(review.next.kind),
              })
            : t('automaticMap')}
        </p>
        <Sequence
          plan={review.plan}
          knife={
            m.config.preset === 'custom' &&
            m.config.mode !== 'mapOnly' &&
            m.config.deciderSide === 'knife'
          }
        />
      </details>
    </>
  )
}
function History({ lines }: { lines: string[] }) {
  const { t } = useText()
  return (
    <section className="history">
      <h2>{t('history')}</h2>
      <ol>
        {lines.map((line, i) => (
          <li key={i}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            {line}
          </li>
        ))}
      </ol>
    </section>
  )
}
function useLines(
  m: Match,
  review: Review,
  lookup: (id: string) => CatalogMap,
) {
  const { t } = useText()
  const lines: string[] = []
  if (m.coin)
    lines.push(
      t('coin') + ' · ' + t(m.coin) + ' · ' + m.config.teams[chooser(m)!].name,
    )
  if (m.first)
    lines.push(
      t('method_' + m.config.method) +
        ' · ' +
        t('roleA') +
        ' — ' +
        teamFor(m, 'A').name +
        ' / ' +
        t('roleB') +
        ' — ' +
        teamFor(m, 'B').name,
    )
  for (const e of review.history) {
    const actor = 'team' in e ? teamFor(m, e.team).name + ' · ' : ''
    lines.push(
      actor +
        t(e.kind) +
        ' · ' +
        lookup(e.mapId).name +
        (e.kind === 'side'
          ? ' · ' + t(e.side)
          : e.kind === 'decider' && review.maps.at(-1)?.knife
            ? ' · ' + t('knife')
            : ''),
    )
  }
  return lines
}
function Result({
  m,
  review,
  lookup,
  lines,
  archived,
}: {
  m: Match
  review: Review
  lookup: (id: string) => CatalogMap
  lines: string[]
  archived: boolean
}) {
  const { t } = useText(),
    [feedback, setFeedback] = useState(''),
    [exporting, setExporting] = useState(false),
    change = useMatchChange()
  const mapAssets = useMemo(() => review.maps.map((entry) => lookup(entry.mapId)), [review.maps, lookup])
  const images = useRef<ReturnType<typeof posterImages>>(new Map())
  useEffect(() => {
    images.current = posterImages(m, mapAssets)
  }, [m, mapAssets])
  const assignments = review.maps.map((map, i) => ({
    number: i + 1,
    id: map.mapId,
    name: lookup(map.mapId).name,
    selectedBy: map.owner ? teamFor(m, map.owner).name : null,
    ct: map.ct ? teamFor(m, map.ct).name : null,
    t: map.ct ? teamFor(m, other(map.ct)).name : null,
    knife: !!map.knife,
  }))
  const pool = m.config.pool.map((id) => {
    const map = lookup(id)
    return { id, name: map.name, mode: map.mode, workshop: map.workshop }
  })
  const result = {
    schemaVersion: 2,
    kind: 'result',
    game: 'cs2',
    format: m.config.format,
    preset: m.config.preset,
    mode: m.config.mode,
    teams: { A: teamFor(m, 'A'), B: teamFor(m, 'B') },
    startOrder: {
      method: m.config.method,
      face: m.coin,
      chooser: chooser(m) ? m.config.teams[chooser(m)!].name : null,
      first: m.first,
    },
    pool,
    maps: assignments,
    history: [...lines],
    events: review.history,
    session: m,
  }
  const summary = assignments.map(
    (a) =>
      a.number +
      '. ' +
      a.name +
      ' · ' +
      (a.ct
        ? t('ct') + ' ' + a.ct + ' / ' + t('t') + ' ' + a.t
        : t(a.knife ? 'knife' : 'mapOnly')),
  )
  const plaintext = [
    ...[m.config.tournamentName, m.config.stage, m.config.matchName, m.config.organizer].filter(Boolean),
    t('plannedSeries'),
    teamFor(m, 'A').name + ' / ' + teamFor(m, 'B').name,
    m.config.format + ' · ' + t(m.config.preset),
    t('selectedPool') + ' · ' + pool.map((p) => p.name).join(', '),
    ...summary,
    t('history'),
    ...lines,
  ].join('\n')
  async function copy() {
    try {
      await navigator.clipboard.writeText(plaintext)
      setFeedback('copied')
    } catch {
      setFeedback('copyFailed')
    }
  }
  async function png() {
    setExporting(true)
    try {
      downloadBlob(await renderPoster(m, lookup, t, images.current), 'macallan-pick-veto.png')
      setFeedback('pngSaved')
    } catch {
      setFeedback('pngFailed')
    } finally {
      setExporting(false)
    }
  }
  return (
    <>
      <div className="page-title">
        <div>
          <p className="kicker">
            {t('cs2')} / {m.config.format}
          </p>
          <h1>{t('summary')}</h1>
          <MatchBrand config={m.config} />
          <p>{t('plannedSeries')}</p>
        </div>
        <button
          className="action no-print"
          onClick={async () => {
            try {
              const url = new URL(location.href)
              url.hash = shareFragment(m, (id) => lookup(id).name)
              if (url.href.length > 4000) throw new Error()
              await navigator.clipboard.writeText(url.href)
              setFeedback('shareCopied')
            } catch {
              setFeedback('shareFallback')
            }
          }}
        >
          {t('share')}
        </button>
      </div>
      {feedback && (
        <p className="no-print" role="status">
          {t(feedback)}
        </p>
      )}
      <Lineup match={m} />
      <h2 className="subhead">{t('mapOrder')}</h2>
      <div className="result-grid">
        {assignments.map((a) => (
          <article className="result-card" key={a.id}>
            <Photo map={lookup(a.id)} />
            <span className="series-number" aria-hidden="true">
              {String(a.number).padStart(2, '0')}
            </span>
            <div>
              <small>
                {t('mapNumber', { n: a.number })} ·{' '}
                {a.selectedBy ?? t('decider')}
              </small>
              <h2>{a.name}</h2>
              {a.ct ? (
                <>
                  <p>
                    <b className="ct">{t('ct')}</b> {a.ct}
                  </p>
                  <p>
                    <b className="terror">{t('t')}</b> {a.t}
                  </p>
                </>
              ) : (
                <p>{t(a.knife ? 'knife' : 'mapOnly')}</p>
              )}
            </div>
          </article>
        ))}
      </div>
      <div
        className="tools no-print result-exports"
        role="group"
        aria-label={t('exportActions')}
      >
        <button disabled={exporting} onClick={png}>
          <Download size={16} />
          {t(exporting ? 'rendering' : 'png')}
        </button>
        <button onClick={copy}>
          <Copy size={15} />
          {t('copy')}
        </button>
        <button onClick={() => downloadJSON(result, 'macallan-pick-cs2.json')}>
          <Download size={15} />
          {t('json')}
        </button>

        <button onClick={() => window.print()}>
          <Printer size={15} />
          {t('print')}
        </button>
      </div>
      <details className="result-details">
        <summary>{t('expanded')}</summary>
        <dl className="result-meta">
          <div>
            <dt>{t('startOrder')}</dt>
            <dd>
              {t('method_' + m.config.method)}
              {chooser(m) ? ' · ' + m.config.teams[chooser(m)!].name : ''}
              {m.coin ? ' (' + t(m.coin) + ')' : ''}
              {m.coin && (
                <p>
                  {t('tossWinner', { name: m.config.teams[chooser(m)!].name })}
                </p>
              )}
            </dd>
          </div>
          <div>
            <dt>{t('preset')}</dt>
            <dd>
              {t(m.config.preset)} · {t(m.config.mode)}
            </dd>
          </div>
        </dl>
        <section className="summary-pool">
          <h3>{t('selectedPool')}</h3>
          <p>{pool.map((p) => p.name).join(' · ')}</p>
        </section>
        <History lines={lines} />
      </details>
      <div className="tools no-print">
        <a href="#/cs2/matches">{t('center')}</a>
        {!archived && (
          <>
            <button
              disabled={!m.decisions.length}
              onClick={() => {
                if (window.confirm(t('reopen'))) change(undo)
              }}
            >
              {t('undo')}
            </button>
            <Reset label="returnSetup" />
            <Reset label="newMatch" fresh />
          </>
        )}
      </div>
    </>
  )
}
export default function MatchDesk({
  m,
  archived = false,
}: {
  m: Match
  archived?: boolean
}) {
  const { t } = useText(),
    change = useMatchChange(),
    custom = useWorkspace((s) => s.w.custom)
  const maps = useMemo(() => m.snapshot ? resolveSnapshot(m.snapshot) : allMaps(custom), [m.snapshot, custom])
  const lookup = useCallback((id: string) => maps.find((map) => map.id === id)!, [maps])
  const review = useMemo(() => replay(m.config, m.config.pool, m.decisions), [m.config, m.decisions])
  const step = review.next
  const lines = useLines(m, review, lookup)
  const stage = !m.first
    ? 'order'
    : !step
      ? 'summary'
      : step.kind === 'side'
        ? 'side'
        : 'board'
  const [pending, selectMap] = useState<string | null>(null)
  const confirmRef = useRef<HTMLButtonElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const shortcutDialog = useRef<HTMLDialogElement>(null)
  const [compact, setCompact] = useState(
    () => window.matchMedia('(max-width: 700px)').matches,
  )
  useEffect(() => {
    const query = window.matchMedia('(max-width: 700px)')
    const resize = () => setCompact(query.matches)
    query.addEventListener('change', resize)
    return () => query.removeEventListener('change', resize)
  }, [])
  const previous = useRef(stage)
  useEffect(() => {
    if (previous.current === stage) return
    previous.current = stage
    if (stage === 'side') {
      const choice =
        document.querySelector<HTMLButtonElement>('.side-board button')
      choice?.focus({ preventScroll: true })
      const rect = choice?.getBoundingClientRect()
      if (rect && (rect.bottom > innerHeight || rect.top < 80))
        choice?.scrollIntoView({ block: 'center' })
    } else {
      document.getElementById('main')?.focus({ preventScroll: true })
      if (stage === 'summary' || stage === 'order') window.scrollTo(0, 0)
      else
        boardRef.current
          ?.querySelector<HTMLButtonElement>('button:enabled')
          ?.focus({ preventScroll: true })
    }
  }, [stage])
  if (!m.first)
    return (
      <div className="studio">
        <Journey stage="order">
          <BroadcastLink />
        </Journey>
        <Order m={m} review={review} />
      </div>
    )
  if (!step)
    return (
      <div className="studio">
        <Journey stage="results">{!archived && <BroadcastLink />}</Journey>
        <Result
          archived={archived}
          m={m}
          review={review}
          lookup={lookup}
          lines={lines}
        />
      </div>
    )
  const team = teamFor(m, step.team),
    current = review.maps.at(-1),
    upcoming = review.plan[review.history.length + 1]
  const PoolSection = step.kind === 'side' ? 'details' : 'section'
  function play(action: Decision) {
    const ok = change((match) => {
      if (match.config !== m.config || match.first !== m.first || match.decisions !== m.decisions)
        throw new Error('wrongTurn')
      return decide(match, action)
    })
    if (ok) {
      selectMap(null)
      playSound('cs2', action.kind, { gesture: true, muted: m.config.muted })
      const next = useWorkspace.getState().w.match!
      playSound('cs2', replay(next.config, next.config.pool, next.decisions).next ? 'turn' : 'complete', { gesture: true, muted: m.config.muted })
      if (action.kind !== 'side')
        requestAnimationFrame(() =>
          boardRef.current
            ?.querySelector<HTMLButtonElement>('button:enabled')
            ?.focus({ preventScroll: true }),
        )
    }
  }
  function cancelPending() {
    boardRef.current
      ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
      ?.focus({ preventScroll: true })
    selectMap(null)
  }
  function undoTurn() {
    selectMap(null)
    change(undo)
  }
  const selectedIndex = pending ? m.config.pool.indexOf(pending) : -1
  const rowEnd = Math.min(
    m.config.pool.length - 1,
    selectedIndex + (selectedIndex % 2 === 0 ? 1 : 0),
  )
  const confirmation = (
    <div className="arena-confirm">
      <div aria-live="polite">
        <small>
          {team.name} · {t(step.kind)}
        </small>
        <strong>{pending ? lookup(pending).name : t('selectMap')}</strong>
      </div>
      {pending && (
        <button className="quiet" onClick={cancelPending}>
          {t('cancel')}
        </button>
      )}
      <button
        ref={confirmRef}
        className="action"
        disabled={!pending}
        onClick={() => {
          if (pending)
            play({
              kind: step.kind as 'ban' | 'pick',
              team: step.team,
              mapId: pending,
            })
        }}
      >
        {t(step.kind === 'ban' ? 'confirmBan' : 'confirmPick')}
      </button>
    </div>
  )
  return (
    <div
      className="studio arena"
      onKeyDown={(e) => {
        const event = e.nativeEvent
        if (blocksShortcut(event) || e.altKey || e.shiftKey && e.key !== '?') return
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.repeat && m.decisions.length) {
          e.preventDefault()
          undoTurn()
          return
        }
        if (e.ctrlKey || e.metaKey) return
        if (e.key === 'Escape' && pending) {
          e.preventDefault()
          cancelPending()
        } else if (e.key === '?') {
          e.preventDefault()
          shortcutDialog.current?.showModal()
        }
      }}
    >
      <Journey stage="play">
        <BroadcastLink />
      </Journey>
      <div className="page-title">
        <div>
          <p className="kicker">
            {t('cs2')} / {m.config.format}
          </p>
          <h1>{t(step.kind === 'side' ? 'side' : 'liveVeto')}</h1>
          <MatchBrand config={m.config} />
        </div>
        <div className="tools">
          <button disabled={!m.decisions.length} onClick={undoTurn}>
            <RotateCcw size={14} />
            {t('undo')}
          </button>
          <button className="quiet" onClick={() => shortcutDialog.current?.showModal()}>
            <kbd>?</kbd> <span>{t('keyboardControls')}</span>
          </button>
          <Reset />
          <KeyboardHelp dialogRef={shortcutDialog} />
        </div>
      </div>
      <Lineup match={m} acting={step.team} />
      <div className="turn-bar">
        <div aria-live="polite">
          <small>
            {t('turn', {
              n: review.history.length + 1,
              total: review.plan.length,
            })}
          </small>
          <h2>{t('turn_' + step.kind, { name: team.name })}</h2>
        </div>
        {upcoming && (
          <small>
            {t('next')} ·{' '}
            {'team' in upcoming ? teamFor(m, upcoming.team).name + ' / ' : ''}
            {t(upcoming.kind)}
          </small>
        )}
        <OperatorTimer />
      </div>
      <progress
        aria-label={t('progress')}
        value={review.history.length}
        max={review.plan.length}
      />
      {step.kind === 'side' && current && (
        <section className="side-board">
          <div>
            <Photo map={lookup(current.mapId)} />
          </div>
          <div>
            <div className="kicker">
              {t('mapNumber', { n: review.maps.length })}
            </div>
            <h2>{lookup(current.mapId).name}</h2>
            <p>
              {t('sideHelp', {
                team: team.name,
                opponent: teamFor(m, other(step.team)).name,
              })}
            </p>
            <div className="tools">
              {(m.config.preset === 'custom'
                ? (['ct', 't', 'knife'] as const)
                : (['ct', 't'] as const)
              ).map((side) => (
                <button
                  aria-describedby={
                    side !== 'knife' ? 'assignment-' + side : undefined
                  }
                  aria-label={t(side)}
                  key={side}
                  className={
                    side === 'ct' ? 'ct' : side === 't' ? 'terror' : ''
                  }
                  onClick={() =>
                    play({
                      kind: 'side',
                      side,
                      team: step.team,
                      mapId: current.mapId,
                    })
                  }
                >
                  <strong>{t(side)}</strong>
                  {side !== 'knife' && (
                    <small id={'assignment-' + side}>
                      {team.name} · {side.toUpperCase()}
                      <br />
                      {teamFor(m, other(step.team)).name} ·{' '}
                      {side === 'ct' ? 'T' : 'CT'}
                    </small>
                  )}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
      <div className="pool-layout">
        <PoolSection className="live-pool">
          {step.kind === 'side' ? (
            <summary>{t('selectedPool')}</summary>
          ) : (
            <h2 className="subhead">{t('selectedPool')}</h2>
          )}
          <div className="map-grid" ref={boardRef} onKeyDown={(e) => {
            if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !e.key.startsWith('Arrow')) return
            const focused = (e.target as HTMLElement).closest<HTMLButtonElement>('.map-tile')
            if (!focused) return
            const maps = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('.map-tile:enabled'))
            const index = maps.indexOf(focused)
            let next
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              next = maps[index + (e.key === 'ArrowLeft' ? -1 : 1)]
            } else {
              const direction = e.key === 'ArrowUp' ? -1 : 1
              const origin = focused.getBoundingClientRect()
              next = maps.map((button) => ({ button, rect: button.getBoundingClientRect() }))
                .filter(({ rect }) => (rect.top - origin.top) * direction > 1)
                .sort((a, b) =>
                  (a.rect.top - b.rect.top) * direction ||
                  Math.abs(a.rect.left - origin.left) - Math.abs(b.rect.left - origin.left),
                )[0]?.button
            }
            e.preventDefault()
            next?.focus()
          }}>
            {m.config.pool.map((id, index) => {
              const used = review.history.find(
                  (e) => e.mapId === id && e.kind !== 'side',
                ),
                map = lookup(id),
                number = review.maps.findIndex((s) => s.mapId === id) + 1
              return (
                <Fragment key={id}>
                  <button
                    className={
                      'map-tile ' +
                      (used?.kind ?? (pending === id ? 'pending' : 'available'))
                    }
                    aria-pressed={pending === id}
                    disabled={!!used || step.kind === 'side'}
                    onClick={() => {
                      selectMap(id)
                      if (pending !== id) playSound('cs2', 'select', { gesture: true, muted: m.config.muted })
                      requestAnimationFrame(() =>
                        confirmRef.current?.focus({ preventScroll: true }),
                      )
                    }}
                    aria-label={map.name + ' · ' + t(used?.kind ?? step.kind)}
                  >
                    <Photo map={map} />
                    {number > 0 && (
                      <span className="map-slot">
                        {t('mapNumber', { n: number })}
                      </span>
                    )}
                    <span className="tile-text">
                      <MapName map={map} />
                      <small>
                        {used ? (
                          <>
                            {used.kind === 'ban' ? (
                              <CircleMinus size={12} />
                            ) : (
                              <Check size={12} />
                            )}{' '}
                            {t(used.kind)}
                            {'team' in used
                              ? ' · ' + teamFor(m, used.team).name
                              : ''}
                            {number > 0 &&
                              step.kind === 'side' &&
                              current?.mapId === id &&
                              ' · ' + t('sidePending')}
                          </>
                        ) : (
                          t(pending === id ? 'pending' : 'available')
                        )}
                      </small>
                    </span>
                  </button>
                  {compact && pending && index === rowEnd && confirmation}
                </Fragment>
              )
            })}
          </div>
        </PoolSection>
        <aside className="rail">
          {!compact && step.kind !== 'side' && confirmation}
          <section className="series-list">
            <h2>{t('mapOrder')}</h2>
            <ol>
              {Array.from(
                { length: Number(m.config.format.slice(-1)) },
                (_, i) => {
                  const map = review.maps[i]
                  return (
                    <li key={i}>
                      <b>{String(i + 1).padStart(2, '0')}</b>
                      <div>
                        {map ? (
                          <>
                            <strong>{lookup(map.mapId).name}</strong>
                            <small>
                              {map.owner
                                ? teamFor(m, map.owner).name
                                : t('decider')}
                              {map.ct
                                ? ' · ' +
                                  t('ct') +
                                  ' ' +
                                  teamFor(m, map.ct).name
                                : map.knife
                                  ? ' · ' + t('knife')
                                  : step.kind === 'side' && current === map
                                    ? ' · ' + t('sidePending')
                                    : ''}
                            </small>
                          </>
                        ) : (
                          t('awaitingMap')
                        )}
                      </div>
                    </li>
                  )
                },
              )}
            </ol>
          </section>
          <details>
            <summary>
              {t('history')} ({lines.length})
            </summary>
            <History lines={lines} />
          </details>
          <details>
            <summary>{t('sequence')}</summary>
            <Sequence
              plan={review.plan}
              names={{ A: teamFor(m, 'A').name, B: teamFor(m, 'B').name }}
              knife={
                m.config.preset === 'custom' &&
                m.config.mode !== 'mapOnly' &&
                m.config.deciderSide === 'knife'
              }
            />
          </details>
        </aside>
      </div>
    </div>
  )
}
