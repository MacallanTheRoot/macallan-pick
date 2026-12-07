import { useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { downloadBlob, downloadJSON } from '../broadcast/exchangeFiles'
import { complete, review, validateConfig, type Match } from '../games/valorant/match'
import { exportConfig, exportMatch, importFile } from './exchange'
import { useValorant, valorantKey } from './store'
import { go, root, Title, useValText } from './ui'

function insights(matches: Match[]) {
  const counts = { ban: new Map<string, number>(), pick: new Map<string, number>(), format: new Map<string, number>() }
  function add(tally: Map<string, number>, name: string) { tally.set(name, (tally.get(name) ?? 0) + 1) }
  let sides = 0
  for (const match of matches) {
    const { maps, history } = review(match)
    const names = new Map(match.config.rules.pool.map(({ id, name }) => [id, name]))
    sides += maps.filter((map) => map.attack).length
    add(counts.format, match.config.rules.format)
    for (const event of history) {
      if (event.kind === 'ban' || event.kind === 'pick') add(counts[event.kind], names.get(event.mapId)!)
    }
  }
  const top = (tally: Map<string, number>) => [...tally].sort(([a, x], [b, y]) => y - x || a.localeCompare(b)).slice(0, 3)
  return { sides, bans: top(counts.ban), picks: top(counts.pick), formats: top(counts.format) }
}

export function Center({ legacy }: { legacy: boolean }) {
  const { t } = useValText()
  const { i18n } = useTranslation()
  const { w, change, editable, issue } = useValorant()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const confirm = useRef<HTMLDialogElement>(null)
  const [removal, setRemoval] = useState<{ name: string; type: 'pool' | 'profile' | 'result'; key: string }>()
  const completed = [...(w.active && complete(w.active) ? [w.active] : []), ...w.archive]
  const totals = insights(completed)
  const title = (match: Match) => match.config.teams.A.name + ' / ' + match.config.teams.B.name
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' })
  async function receive(picked: File) {
    setBusy(true)
    setNotice('')
    try {
      const { config, match } = await importFile(picked)
      if (!match && useValorant.getState().w.draftEdited && !window.confirm(t('replaceDraft'))) return
      if (change((w) => {
        if (!match) return { ...w, draft: config, draftEdited: true }
        if (w.active?.id === match.id || w.archive.some((entry) => entry.id === match.id)) throw Error('duplicate')
        return { ...w, archive: [match, ...w.archive] }
      })) {
        if (match) go('/result/' + match.id)
        else setNotice('importOk')
      }
    } catch { setNotice('error.invalidImport') } finally { setBusy(false) }
  }
  function backup() {
    try {
      const raw = localStorage.getItem(valorantKey)
      if (raw) downloadBlob(new Blob([raw], { type: 'application/json' }), 'macallan-valorant-workspace-backup.json')
    } catch { setNotice('error.storageRead') }
  }
  function remove() {
    if (!removal) return
    if (change((w) => {
      if (removal.type === 'pool') return { ...w, pools: w.pools.filter((p) => p.name !== removal.key) }
      if (removal.type === 'profile') return { ...w, profiles: w.profiles.filter((p) => p.name !== removal.key) }
      return { ...w, archive: w.archive.filter(({ id }) => id !== removal.key) }
    })) confirm.current?.close()
  }
  function requestRemoval(type: 'pool' | 'profile' | 'result', name: string, key = name) {
    setRemoval({ type, name, key })
    confirm.current?.showModal()
  }
  return <section className="val-center">
    <Title title={t('center')}><a className="val-primary" href={root + '/quick'}>{t('quick')}<ArrowRight size={16} /></a></Title>
    <div className="val-center-grid">
      <section className="val-panel">
        <h2>{t('active')}</h2>
        {w.active ? <><p>{title(w.active)}</p><a href={root + '/match'}>{t(complete(w.active) ? 'result' : 'resume')}</a></> : <p>{t('noMatch')}</p>}
      </section>
      <section className="val-panel">
        <h2>{t('draft')}</h2>
        <p>{w.draft.teams.A.name} / {w.draft.teams.B.name} · {w.draft.rules.format}</p>
        <div className="val-actions">
          <a href={root + '/setup'}>{t('tournament')}</a>
          {w.draftEdited && <button onClick={() => {
            try { downloadJSON(exportConfig(validateConfig(w.draft)), 'macallan-pick-valorant-setup.json'); setNotice('') }
            catch { setNotice('error.invalidImport') }
          }}>{t('exportDraft')}</button>}
        </div>
      </section>
    </div>
    <div className="val-actions">
      <label className="val-file">{t('import')}<input ref={file} type="file" accept=".json,application/json" disabled={!editable || busy}
        onChange={(event) => {
          const picked = event.target.files?.[0]
          if (file.current) file.current.value = ''
          if (picked) void receive(picked)
        }} /></label>
      {issue === 'storageRead' && <button onClick={backup}>{t('workspaceBackup')}</button>}
      {legacy && <a href={root + '/legacy-sheet'}>{t('legacy')}</a>}
    </div>
    {notice && <p role={notice.startsWith('error.') ? 'alert' : 'status'}>{t(notice)}</p>}
    <section className="val-panel">
      <h2>{t('history')}</h2>
      {!completed.length ? <p>{t('noHistory')}</p> : <ul className="val-history">
        {completed.map((match) => <li key={match.id}>
          <a href={root + '/result' + (match === w.active ? '' : '/' + match.id)}><strong>{title(match)}</strong>
            <small>{match.config.rules.format} · {date.format(new Date(match.completedAt!))}</small></a>
          {match !== w.active && <div className="val-actions">
            <button onClick={() => downloadJSON(exportMatch(match), 'macallan-pick-valorant.json')}>{t('json')}</button>
            <button disabled={!editable} onClick={() => requestRemoval('result', title(match), match.id)}>{t('removeResult')}</button>
          </div>}
        </li>)}
      </ul>}
    </section>
    <section className="val-panel">
      <h2>{t('insights')}</h2>
      <dl className="val-insights">
        <div><dt>{t('completed')}</dt><dd>{completed.length}</dd></div>
        <div><dt>{t('assigned')}</dt><dd>{totals.sides}</dd></div>
        <div><dt>{t('topPicks')}</dt><dd>{totals.picks.map(([name, count]) => name + ' · ' + count).join(' / ') || '—'}</dd></div>
        <div><dt>{t('topBans')}</dt><dd>{totals.bans.map(([name, count]) => name + ' · ' + count).join(' / ') || '—'}</dd></div>
        <div><dt>{t('formats')}</dt><dd>{totals.formats.map(([name, count]) => name + ' · ' + count).join(' / ') || '—'}</dd></div>
      </dl>
    </section>
    {(w.pools.length > 0 || w.profiles.length > 0) && <div className="val-center-grid">
      {w.pools.length > 0 && <section className="val-panel"><h2>{t('savedPools')}</h2>
        <ul className="val-history">{w.pools.map((pool) => <li key={pool.name}>{pool.name}
          <button disabled={!editable} onClick={() => requestRemoval('pool', pool.name)}>{t('removePool')}</button></li>)}</ul></section>}
      {w.profiles.length > 0 && <section className="val-panel"><h2>{t('savedProfiles')}</h2>
        <ul className="val-history">{w.profiles.map((team) => <li key={team.name}>{team.name}
          <button disabled={!editable} onClick={() => requestRemoval('profile', team.name)}>{t('removeProfile')}</button></li>)}</ul></section>}
    </div>}
    <dialog ref={confirm} aria-label={t('removeItem')}>
      <h2>{t('removeItem')}</h2><p>{removal?.name}</p>
      <div className="val-actions"><button autoFocus onClick={() => confirm.current?.close()}>{t('cancel')}</button>
        <button onClick={remove}>{t('remove')}</button></div>
    </dialog>
  </section>
}
