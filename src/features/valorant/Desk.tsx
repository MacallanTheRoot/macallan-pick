import { useEffect, useRef, useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { blocksShortcut, KeyboardHelp } from '../../components/KeyboardHelp'
import { CoinArena } from '../coin/CoinArena'
import { drawCoinFace } from '../coin/random'
import { useCoinMotion } from '../coin/useCoinMotion'
import { TurnTimer } from '../cs2/Timing'
import { MatchBrand } from '../cs2/UI'
import { playSound } from '../preferences/audio'
import { commandClock, type ClockCommand } from '../games/turnClock'
import { chooseRole, decide, needsRoleChoice, priorityTeam, recordCoin, review, teamFor, undo, type Match } from '../games/valorant/match'
import { sides, slots, type Decision } from '../games/valorant/series'
import { other } from '../veto/series'
import { go, MapPhoto, root, Sequence, SeriesMaps, SideIcon, TeamName, Title, useValText } from './ui'
import { useValorant } from './store'
import { matchPath } from './paths'

export function randomIndex(length: number) {
  const space = 2 ** 32
  const limit = space - space % length
  const sample = new Uint32Array(1)
  do { crypto.getRandomValues(sample) } while (sample[0] >= limit)
  return sample[0] % length
}
export function Order({ match }: { match: Match }) {
  const { t } = useValText()
  const { t: common } = useTranslation()
  const { change, editable } = useValorant()
  const { moving, flight, tossId, start, busy } = useCoinMotion('valorant', match.config.muted)
  const priority = priorityTeam(match.config, match.coin)
  const { teams } = match.config
  const isCoin = match.config.method === 'coin'
  function update(build: (m: Match) => Match) {
    const written = change((w) => {
      if (w.active !== match) throw Error('wrongTurn')
      return { ...w, active: build(match) }
    })
    if (written && !isCoin) {
      const active = useValorant.getState().w.active
      if (active?.roleA) go(matchPath(active))
    }
    return written
  }
  function flip() {
    if (busy() || !editable || match.coin) return
    if (update((active) => {
      if (active.roleA || active.coin || active.config.method !== 'coin') throw Error('wrongTurn')
      return recordCoin(active, drawCoinFace(), Date.now())
    })) start()
  }
  return <section className="val-order">
    <Title title={t(isCoin ? 'coin' : 'priority')} />
    <MatchBrand config={match.config} />
    <div className={'val-coin-desk' + (isCoin ? ' has-coin' : '')}>
      {isCoin ? <CoinArena face={match.coin} flight={flight} tossId={tossId} game="valorant"
        teams={teams} design={match.config.coinDesign} />
        : slots.map((slot) => <div key={slot} className={'val-coin-team val-coin-' + slot}>
          <TeamName teams={teams} slot={slot} />
        </div>)}
      <div className="val-coin-middle coin-actions">
        <p role="status">{moving ? t('flipping') : match.coin && priority
          ? t('coinWinner', { team: teams[priority].name })
          : priority ? t('priorityTeam', { team: teams[priority].name }) : t('coinReady')}</p>
        {!moving && isCoin && match.coin && <p className="face-result">
          {common('cs.' + match.coin)} · {common(needsRoleChoice(match.config) ? 'coin.chooseVetoRole' : matchPath(match) === '/veto' ? 'coin.firstVeto' : 'coin.vetoPriority')}
        </p>}
        {isCoin && (!match.coin || moving) && <button className="val-primary" disabled={moving || !editable}
          onClick={flip}>{t(moving ? 'flipping' : 'flip')}</button>}
        {!moving && priority && !match.roleA && needsRoleChoice(match.config) && <div className="val-actions">
          <button disabled={!editable} onClick={() => update((match) => chooseRole(match, priority, Date.now()))}>{t('takeA')}</button>
          <button disabled={!editable} onClick={() => update((match) => chooseRole(match, other(priority), Date.now()))}>{t('takeB')}</button>
        </div>}
        {!moving && match.roleA && <a className="val-primary" href={root + matchPath(match)}>{t(matchPath(match) === '/side' ? 'chooseSides' : 'continue')} <ArrowRight size={16} /></a>}
      </div>
    </div>
    <DeskControls match={match} locked={moving} />
  </section>
}

export function DeskControls({ match, locked = false }: { match: Match; locked?: boolean }) {
  const { t } = useValText()
  const { change, editable } = useValorant()
  const reset = useRef<HTMLDialogElement>(null)
  return <div className="val-actions val-desk-controls no-print">
    <a className="val-button" href={root + '/broadcast'} target="_blank" rel="noopener">{t('broadcast')}</a>
    <button type="button" className="val-button" disabled={!editable || !match.decisions.length} onClick={() => {
      if (change((w) => w.active === match ? { ...w, active: undo(match, Date.now()) } : w)) {
        const active = useValorant.getState().w.active
        if (active) go(matchPath(active))
      }
    }}><RotateCcw size={15} />{t('undo')}</button>
    <button type="button" className="val-button" disabled={!editable || locked} onClick={() => reset.current?.showModal()}>{t('reset')}</button>
    <dialog ref={reset} className="val-reset" aria-label={t('reset')}>
      <h2>{t('reset')}</h2><p>{t('resetHelp')}</p>
      <div className="val-actions">
        <button type="button" autoFocus onClick={() => reset.current?.close()}>{t('cancel')}</button>
        <button type="button" onClick={() => {
          if (change((w) => {
            if (w.active !== match) return w
            return { ...w, active: null }
          })) { reset.current?.close(); go('/setup') }
        }}>{t('confirmReset')}</button>
      </div>
    </dialog>
  </div>
}

export function Clock({ match }: { match: Match }) {
  const { clock } = match
  const { change, editable } = useValorant()
  if (!clock) return null
  function command(value: ClockCommand) {
    if (!clock || !change((w) => {
      if (!w.active || w.active.id !== match.id || w.active.clock !== clock) return w
      const updated = commandClock(clock, value, Date.now())
      return updated === clock ? w : { ...w, active: { ...w.active, clock: updated } }
    })) return
    if (value === 'expire' && clock.phase === 'running') playSound('valorant', 'expired', { muted: match.config.muted, once: match.id + '/expired/' + clock.deadline })
  }
  return <TurnTimer key={clock.turn} clock={clock} command={editable ? command : undefined} onWarning={() => {
    if (editable && clock.phase === 'running') playSound('valorant', 'warning', { muted: match.config.muted, once: match.id + '/warning/' + clock.deadline })
  }} />
}

export function Veto({ match }: { match: Match }) {
  const { t } = useValText()
  const { change, editable } = useValorant()
  const snapshot = review(match)
  const { next } = snapshot
  const maps = match.config.rules.pool
  const [pending, setPending] = useState<Decision>()
  const options = useRef<HTMLDivElement>(null)
  const keys = useRef<HTMLDialogElement>(null)
  const current = next && teamFor(match, next.team)
  const selected = maps.find((map) => map.id === snapshot.maps.at(-1)?.mapId)
  const assigned = snapshot.maps.filter((map) => map.attack)
  const selection = pending && maps.find((map) => map.id === pending.mapId)
  function commit() {
    if (!pending || !editable) return
    if (change((w) => w.active === match ? { ...w, active: decide(match, pending, Date.now()) } : w)) {
      const active = useValorant.getState().w.active
      if (active && active !== match) {
        playSound('valorant', pending.kind, { gesture: true, muted: match.config.muted })
        playSound('valorant', review(active).next ? 'turn' : 'complete', { gesture: true, muted: match.config.muted })
        go(matchPath(active))
      }
    }
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.repeat || blocksShortcut(event) || event.altKey) return
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z' && editable && match.decisions.length) {
        event.preventDefault()
        if (change((w) => w.active === match ? { ...w, active: undo(match, Date.now()) } : w)) {
          const active = useValorant.getState().w.active
          if (active) go(matchPath(active))
        }
        return
      }
      if (event.ctrlKey || event.metaKey) return
      if (event.key === '?') keys.current?.showModal()
      if (event.key === 'Escape') setPending(undefined)
      if (event.key === 'Enter' && pending) {
        const control = event.target instanceof HTMLElement ? event.target.closest('button, a, summary') : null
        if (!control || options.current?.contains(control) && control.getAttribute('aria-pressed') === 'true') {
          event.preventDefault()
          commit()
        }
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) &&
          (options.current?.contains(document.activeElement) || document.activeElement?.id === 'main' || document.activeElement === document.body)) {
        const buttons = Array.from(options.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
        if (!buttons.length) return
        event.preventDefault()
        const offset = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1
        buttons[index < 0 ? 0 : (index + offset + buttons.length) % buttons.length].focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  if (!next || !current) return null
  const sideTurn = next.kind === 'side' && selected
  return <section className="val-veto">
    <Title title={t(sideTurn ? 'startingSide' : 'veto')}><span className="val-format">{match.config.rules.format}</span></Title>
    <MatchBrand config={match.config} />
    <div className="val-turn">
      <div><p className="kicker">{t(next.kind)}</p><h2>{current.name}</h2></div>
      <Clock match={match} />
    </div>
    {sideTurn ? <div className="val-side-stage">
      <div className="val-map-art"><MapPhoto map={selected} /><span className="val-map-number">{t('mapNumber', { number: snapshot.maps.length })}</span></div>
      <div className="val-panel">
        <h2>{selected.name}</h2>
        <p>{t('sidePrompt', { team: current.name })}</p>
        <div className="val-side-options" ref={options}>
          {sides.map((side) => <button key={side} disabled={!editable} aria-pressed={pending?.kind === 'side' && pending.side === side}
            onClick={() => setPending({ kind: 'side', team: next.team, mapId: selected.id, side })}>
            <SideIcon side={side} /><span><strong>{t(side)} · {current.name}</strong>
              <small>{t(side === 'attack' ? 'defense' : 'attack')} · {teamFor(match, other(next.team)).name}</small></span>
          </button>)}
        </div>
      </div>
    </div> : <div className="val-veto-grid" ref={options}>
      {maps.map((map) => {
        const decision = snapshot.history.find((row) => row.mapId === map.id)
        return <button type="button" key={map.id} className="val-veto-map" data-map-state={decision?.kind}
          disabled={!editable || !!decision} aria-pressed={pending?.mapId === map.id}
          onClick={() => {
            if (next.kind === 'side') return
            setPending({ kind: next.kind, team: next.team, mapId: map.id })
            playSound('valorant', 'select', { gesture: true, muted: match.config.muted })
          }}>
          <span className="val-map-art"><MapPhoto map={map} small /></span>
          <span><strong>{map.name}</strong>{decision && <small>{t(decision.kind)}</small>}</span>
        </button>
      })}
    </div>}
    <div className="val-confirm">
      <p role="status">{pending && selection ? t('pending', { map: selection.name, action: t(pending.kind === 'side' ? pending.side : pending.kind) }) : t('chooseOption')}</p>
      <button className="val-primary" disabled={!pending || !editable} onClick={commit}>{t('confirm')}</button>
    </div>
    <Sequence steps={snapshot.plan} match={match} cursor={snapshot.history.length} />
    {assigned.length > 0 && <SeriesMaps match={match} maps={assigned} />}
    <DeskControls match={match} />
    <KeyboardHelp dialogRef={keys} />
  </section>
}
