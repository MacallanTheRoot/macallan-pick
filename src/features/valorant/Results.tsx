import { useRef, useState } from 'react'
import { ArrowUpRight, Download, Link2, Printer } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { MatchBrand } from '../cs2/UI'
import { downloadBlob, downloadJSON } from '../broadcast/exchangeFiles'
import { review, teamFor, type Match } from '../games/valorant/match'
import { other } from '../veto/series'
import { slots } from '../games/valorant/series'
import { DeskControls } from './Desk'
import { exportMatch, readShare, shareLink } from './exchange'
import { approvedImage, mapArtwork } from './artwork'
import { archive, useValorant } from './store'
import { go, MapPhoto, root, SeriesMaps, SideIcon, TeamName, Title, useValText } from './ui'

export function Summary({ match, saved }: { match: Match; saved: boolean }) {
  const { t } = useValText()
  const { t: common, i18n } = useTranslation()
  const { change, editable } = useValorant()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [link, setLink] = useState('')
  const linkField = useRef<HTMLInputElement>(null)
  const { config } = match
  const { maps, history } = review(match)
  const lookup = new Map(config.rules.pool.map((map) => [map.id, map]))
  const name = (id: string) => lookup.get(id)!.name
  const team = (slot: 'A' | 'B') => teamFor(match, slot).name
  const pickLabel = (owner: 'A' | 'B' | null) => owner ? t('pickedBy', { team: team(owner) }) : t('decider')
  const rows = maps.map((entry) => ({
    artwork: mapArtwork(lookup.get(entry.mapId)!),
    selection: pickLabel(entry.owner),
    sides: [
      t('attack') + ' · ' + team(entry.attack!),
      t('defense') + ' · ' + team(other(entry.attack!)),
    ] as [string, string],
  }))
  const transcript = history.map((event) => [
    name(event.mapId), t(event.kind), 'team' in event ? team(event.team) : '',
    event.kind === 'side' ? t(event.side) : '',
  ].filter(Boolean).join(' · '))
  const plain = [
    'Macallan Pick · VALORANT · ' + config.rules.format,
    [config.tournamentName, config.stage, config.matchName, config.organizer].filter(Boolean).join(' · '),
    config.teams.A.name + ' / ' + config.teams.B.name,
    '',
    ...rows.map((row, index) => [t('mapNumber', { number: index + 1 }), row.artwork.name, row.selection, ...row.sides].join(' · ')),
    '',
    t('sequence'),
    ...transcript,
  ].join('\n')

  async function png() {
    setBusy(true)
    setError('')
    try {
      const { renderSeriesPoster, prefetchPoster } = await import('../broadcast/poster')
      const images = prefetchPoster(config, config.teams, rows.map((row) => row.artwork), approvedImage)
      const blob = await renderSeriesPoster({ game: 'valorant', brand: config, teams: config.teams, format: config.rules.format, cards: rows },
        (key) => key === 'plannedSeries' ? t('result') : key === 'noPhoto' ? common('cs.noPhoto') : t(key), images)
      downloadBlob(blob, 'macallan-pick-valorant.png')
    } catch { setError('png') } finally { setBusy(false) }
  }
  function share() {
    setError('')
    try {
      const url = new URL(shareLink(match), location.href).href
      setLink(url)
      void navigator.clipboard?.writeText(url).catch(() => {})
    } catch { setError('share') }
  }
  return <section className="val-result">
    <Title title={t('result')}><span className="val-format">{config.rules.format}</span></Title>
    <MatchBrand config={config} />
    <div className="val-lineup">{slots.map((slot) => <TeamName key={slot} teams={config.teams} slot={slot} />)}</div>
    <div className="val-source"><span>{t('preset') + ' · ' + (config.rules.preset === 'custom' ? t('custom') : t('presetName.' + config.rules.preset))}</span>
      {match.completedAt && <time dateTime={match.completedAt}>{new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(match.completedAt))}</time>}
    </div>
    <h2>{t('mapOrder')}</h2>
    <SeriesMaps match={match} maps={maps} />
    <details className="val-panel"><summary>{t('sequence')}</summary><ol className="val-transcript">
      {transcript.map((line, index) => <li key={index}>{line}</li>)}
    </ol></details>
    <div className="val-actions val-export no-print" role="group" aria-label={common('cs.exportActions')}>
      <button className="val-primary" disabled={busy} onClick={() => void png()}><Download size={16} />{t(busy ? 'rendering' : 'png')}</button>
      <button onClick={() => downloadJSON(exportMatch(match), 'macallan-pick-valorant.json')}>{t('json')}</button>
      <button onClick={() => downloadBlob(new Blob([plain], { type: 'text/plain;charset=utf-8' }), 'macallan-pick-valorant.txt')}>{t('text')}</button>
      <button onClick={() => window.print()}><Printer size={16} />{t('print')}</button>
      <button onClick={share}><Link2 size={16} />{t('share')}</button>
      {!saved && <button disabled={!editable} onClick={() => { if (change(archive)) go('/result/' + match.id) }}>{t('archive')}</button>}
    </div>
    {link && <div className="val-panel no-print">
      <p role="status">{t('shareReady')} {t('shareHelp')}</p>
      <label>{t('shareLabel')}<input ref={linkField} readOnly value={link} onFocus={() => linkField.current?.select()} /></label>
      <a href={link} target="_blank" rel="noopener">{t('shared')} <ArrowUpRight size={15} /></a>
    </div>}
    {error && <p role="alert">{t('error.' + error)}</p>}
    {!saved && <DeskControls match={match} />}
    <a className="no-print" href={root + '/matches'}>{t('center')}</a>
  </section>
}

export function SharedResult({ token }: { token: string }) {
  const { t } = useValText()
  const shared = (() => { try { return readShare(token) } catch { return null } })()
  if (!shared) return <section><Title title={t('shared')} /><p role="alert">{t('error.share')}</p><a href={root}>{t('homeTitle')}</a></section>
  const name = (slot: 'A' | 'B') => shared.teams[slot === 'A' ? 0 : 1]
  return <section className="val-result">
    <Title title={t('shared')}><span className="val-format">{shared.format}</span></Title>
    <MatchBrand config={{ tournamentName: shared.event, stage: shared.stage, matchName: shared.match }} />
    <div className="val-lineup">{shared.teams.map((team) => <strong key={team}>{team}</strong>)}</div>
    <h2>{t('mapOrder')}</h2>
    <ol className="val-series-maps">{shared.maps.map(({ map, pick, attack }, index) => <li key={map.id}>
      <div className="val-map-art"><MapPhoto map={map} /><span className="val-map-number">{String(index + 1).padStart(2, '0')}</span></div>
      <div className="val-series-info">
        <small>{pick ? t('pickedBy', { team: name(pick) }) : t('decider')}</small>
        <h3>{map.name}</h3>
        <dl className="val-assignments">
          <div><dt><SideIcon side="attack" />{t('attack')}</dt><dd>{name(attack)}</dd></div>
          <div><dt><SideIcon side="defense" />{t('defense')}</dt><dd>{name(other(attack))}</dd></div>
        </dl>
      </div>
    </li>)}</ol>
    <a href={root}>{t('homeTitle')}</a>
  </section>
}
