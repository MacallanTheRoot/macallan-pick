import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { Emblem, MatchBrand } from '../cs2/UI'
import { TurnTimer } from '../cs2/Timing'
import { blocksShortcut, KeyboardHelp } from '../../components/KeyboardHelp'
import { availability, draftTurn, positionNames, type Draft, type Lock } from '../games/league/draft'
import { advance, replay, slots, undo, updateClock, type Game, type Series, type Slot } from '../games/league/series'
import { playSound } from '../preferences/audio'
import { useLeague } from './store'
import { ChampionGrid, Portrait, useChampionText } from './ChampionGrid'
import { useCatalog, type Catalog } from './champions'
import './draft.css'

export function TeamDraft({ draft, s, game, slot, catalog, readOnly = true }: {
  draft: Draft; s: Series; game: Game; slot: Slot; catalog: Catalog; readOnly?: boolean
}) {
  const { t, locale } = useChampionText()
  const { t: common } = useTranslation()
  const change = useLeague((state) => state.change)
  const turn = draftTurn(draft)
  const entrant = s.config.teams[slot]
  const display = (action: Lock['action']) => {
    const locked = draft.locks.filter((entry) => entry.team === slot && entry.action === action)
    return <ol className={'champ-slots champ-' + action + 's'} aria-label={t(action === 'pick' ? 'picks' : 'bans')}>
      {Array.from({ length: 5 }, (_, i) => {
        const entry = locked[i]
        const champion = catalog.champions.find(({ id }) => id === entry?.id)
        const role = draft.roles.find(({ id }) => id === entry?.id)
        return <li key={i}>
          {champion ? <><Portrait champion={champion} version={catalog.version} eager={!readOnly} /><span className="champ-locked-name">{champion.names[locale]}</span></>
            : <span className="champ-empty" aria-label={t('emptySlot')}>{i + 1}</span>}
          {champion && action === 'pick' && (role ? <small>{t('role.' + role.position)}</small> :
            !readOnly && !turn && <label className="champ-role"><span className="sr-only">{t('positionFor', { champion: champion.names[locale] })}</span>
              <select value="" onChange={(e) => {
                const position = positionNames.find((position) => position === e.target.value)
                if (position) change((w) => {
                  if (w.active !== s) throw Error('wrongTurn')
                  return { ...w, active: advance(s, { kind: 'role', team: slot, id: champion.id, position }, Date.now()) }
                })
              }}>
                <option value="">{t('assignRole')}</option>
                {positionNames.filter((position) => !draft.roles.some((r) => r.position === position && r.team === slot))
                  .map((position) => <option key={position} value={position}>{t('role.' + position)}</option>)}
              </select></label>)}
        </li>
      })}
    </ol>
  }
  return <section className="champ-entrant" data-acting={turn?.team === slot} data-side={game.blue === slot ? 'blue' : 'red'}>
    <div className="champ-team-name"><Emblem slot={slot} team={entrant} /><div>
      <h2>{entrant.name}</h2><p>{common(game.blue === slot ? 'league.blue' : 'league.red')} · {common(game.first === slot ? 'league.first' : 'league.second')}</p>
    </div></div>
    <h3>{t('picks')}</h3>{display('pick')}
    <h3>{t('bans')}</h3>{display('ban')}
  </section>
}

export function Restrictions({ draft, s, catalog }: { draft: Draft; s: Series; catalog: Catalog }) {
  const { t, locale } = useChampionText()
  if (!draft.restricted.length && !draft.rules.disabled.length) return null
  return <details className="champ-restrictions">
    <summary>{t('restrictions', { count: draft.restricted.length + draft.rules.disabled.length })}</summary>
    <ul>{draft.restricted.map(({ id, team, game, reason }) => {
      const champion = catalog.champions.find((row) => row.id === id)!
      return <li key={id}><Portrait champion={champion} version={catalog.version} />
        <span><strong>{champion.names[locale]}</strong><small>{t(reason === 'fearless' ? 'fearlessStatus' : reason)} · {t('gameNumber', { number: game })} · {s.config.teams[team].name}</small></span></li>
    })}
    {draft.rules.disabled.map((id) => {
      const champion = catalog.champions.find((row) => row.id === id)!
      return <li key={id}><Portrait champion={champion} version={catalog.version} /><span>{champion.names[locale]} · {t('disabled')}</span></li>
    })}</ul>
  </details>
}

export default function ChampionDraft({ s }: { s: Series }) {
  const { t, locale } = useChampionText()
  const { t: common } = useTranslation()
  const change = useLeague((state) => state.change)
  const { current, games, score } = replay(s.config, s.events)
  const draft = current.draft!
  const state = useCatalog(draft.rules.patch)
  const turn = draftTurn(draft)
  const [pending, setPending] = useState<{ id: string; turn: number }>()
  const selected = pending?.turn === draft.locks.length ? pending.id : undefined
  const board = useRef<HTMLDivElement>(null)
  const help = useRef<HTMLDialogElement>(null)
  const champion = state?.catalog?.champions.find(({ id }) => id === selected)
  const muted = s.config.muted
  function commit() {
    if (!turn || !selected) return
    if (change((w) => {
      if (w.active !== s) throw Error('wrongTurn')
      return { ...w, active: advance(s, { kind: 'draft', action: turn.action, team: turn.team, id: selected }, Date.now()) }
    })) {
      setPending(undefined)
      playSound('league', turn.action, { gesture: true, muted })
    }
  }
  function reverse() {
    if (!draft.locks.length) return
    change((w) => {
      if (w.active !== s) throw Error('wrongTurn')
      return { ...w, active: undo(s, Date.now()) }
    })
    setPending(undefined)
  }
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (e.repeat || e.altKey || blocksShortcut(e)) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); reverse(); return }
      if (e.metaKey || e.ctrlKey) return
      if (e.key === 'Escape') setPending(undefined)
      if (e.key === '?') help.current?.showModal()
      if (e.key === 'Enter' && selected &&
          (!(e.target instanceof Element) || !e.target.closest('button, a, summary') ||
           e.target.closest('.champ-tile[aria-pressed="true"]'))) { e.preventDefault(); commit() }
      if (e.key.startsWith('Arrow') && (board.current?.contains(document.activeElement) || document.activeElement === document.body)) {
        const buttons = Array.from(board.current?.querySelectorAll<HTMLButtonElement>('.champ-tile:not(:disabled)') ?? [])
        if (!buttons.length) return
        e.preventDefault()
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
        const shift = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
        buttons[index < 0 ? 0 : (index + shift + buttons.length) % buttons.length].focus()
      }
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })
  if (!state?.catalog) return <p role={state?.error ? 'alert' : 'status'}>{t(state?.error ? 'catalogUnavailable' : 'loading')}</p>
  const catalog = state.catalog
  return <section className="champ-arena">
    <div className="champ-heading"><div><p className="kicker">{t('gameNumber', { number: current.number })} · {s.config.format} · {draft.rules.patch}</p>
      <h1>{t(draft.rules.mode)}</h1></div><a href="#/league/champions">{t('library')}</a></div>
    <MatchBrand config={s.config} />
    <div className="champ-progress">
      <span>{s.config.teams.A.name} / {s.config.teams.B.name}{games.some((g) => g.winner) && ' · ' + score.A + '–' + score.B}</span>
      <span>{t('draftProgress', { done: draft.locks.length, total: draft.plan.length })}</span>
    </div>
    <div className="champ-turn" aria-live="polite">
      <div><p className="kicker">{turn ? t('phase.' + turn.phase) : t('draftComplete')}</p>
        <h2>{turn ? t('acting', { team: s.config.teams[turn.team].name, action: t(turn.action) }) : t('draftReady')}</h2></div>
      {s.clock && <TurnTimer key={s.clock.turn} clock={s.clock}
        onWarning={() => playSound('league', 'warning', { muted, once: s.id + '/warning/' + (s.clock?.phase === 'running' ? s.clock.deadline : s.clock?.turn) })}
        command={(command) => {
          const latest = useLeague.getState().w.active
          if (latest?.clock !== s.clock) return
          if (change((w) => w.active === s ? { ...w, active: updateClock(s, command, Date.now()) } : w) && command === 'expire')
            playSound('league', 'expired', { muted, once: s.id + '/expired/' + s.clock?.turn })
        }} />}
    </div>
    <ol className="champ-phases" aria-label={t('phaseLabel')}>
      {(['ban1', 'pick1', 'ban2', 'pick2'] as const).map((phase) => {
        const total = draft.plan.filter((step) => step.phase === phase).length
        const done = draft.plan.slice(0, draft.locks.length).filter((step) => step.phase === phase).length
        return <li key={phase} aria-current={turn?.phase === phase ? 'step' : undefined}>
          <span>{t('phase.' + phase)}</span><small>{done}/{total}</small>
        </li>
      })}
    </ol>
    <div className="champ-board" ref={board}>
      {slots.map((slot) => <TeamDraft s={s} game={current} draft={draft} catalog={catalog} slot={slot} key={slot} readOnly={false} />)}
      {turn && <ChampionGrid catalog={catalog} status={(id) => availability(draft, id)} blockUnavailable pending={selected}
        select={(id) => { setPending({ id, turn: draft.locks.length }); playSound('league', 'select', { gesture: true, muted }) }}
        label={t('eligibleChampions')} />}
    </div>
    <div className="champ-confirm no-print">
      {turn ? <><div><small className="champ-confirm-turn">{t('acting', { team: s.config.teams[turn.team].name, action: t(turn.action) })}</small><p role="status">{champion ? t('pending', { name: champion.names[locale] }) : t('selectChampion')}</p></div>
        <button className="action" disabled={!champion} onClick={commit}>{t('lock')}</button></>
        : <a className="action" href="#/league/match">{t('backSeries')} <ArrowRight size={16} /></a>}
    </div>
    <Restrictions draft={draft} s={s} catalog={catalog} />
    <details className="champ-restrictions"><summary>{t('lockHistory')}</summary>
      <ol>{draft.locks.map(({ id, action, team }) => <li key={id}>
        {s.config.teams[team].name} · {t(action)} · {catalog.champions.find((champion) => champion.id === id)?.names[locale]}
      </li>)}</ol>
    </details>
    <div className="tools no-print">
      <button disabled={!draft.locks.length} onClick={reverse}><RotateCcw size={15} />{t('undoDraft')}</button>
      <a href="#/league/match">{t('backSeries')}</a>
      <a href="#/league/broadcast" target="_blank" rel="noopener">{common('cs.broadcast')}</a>
    </div>
    <KeyboardHelp dialogRef={help} />
  </section>
}
