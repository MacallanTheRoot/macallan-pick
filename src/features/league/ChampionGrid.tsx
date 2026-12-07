import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CircleMinus, Search, ShieldCheck, UserRound } from 'lucide-react'
import { availability, catalogVersion } from '../games/league/draft'
import { matches, portraitUrl, useCatalog, type Catalog, type Champion, type Locale } from './champions'
import { RiotNotice } from '../../components/RiotNotice'
import { replay } from '../games/league/series'
import { useLeague } from './store'
import './draft.css'

export function useChampionText() {
  const { t, i18n } = useTranslation(undefined, { keyPrefix: 'champ' })
  const locale: Locale = i18n.language === 'tr' ? 'tr_TR' : 'en_US'
  return { t, locale }
}

export function Portrait({ champion, version, eager = false }: { champion: Champion; version: string; eager?: boolean }) {
  const [failed, setFailed] = useState('')
  const src = portraitUrl(version, champion)
  return src && failed !== src
    ? <img className="champ-portrait" width={champion.portrait.size} height={champion.portrait.size}
      src={src} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(src)} />
    : <span className="champ-portrait champ-fallback" aria-hidden="true"><UserRound size={20} /></span>
}

export function ChampionGrid({ catalog, status, select, pending, label, blockUnavailable = false, showStatus = false }: {
  catalog: Catalog
  status: (id: string) => string
  select?: (id: string) => void
  pending?: string
  label?: string
  blockUnavailable?: boolean
  showStatus?: boolean
}) {
  const { t, locale } = useChampionText()
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('all')
  const [page, setPage] = useState(0)
  const rows = catalog.champions.filter((champion) => matches(champion, query) &&
    (scope === 'all' || (scope === 'available') === (status(champion.id) === 'available')))
    .sort((a, b) => a.names[locale].localeCompare(b.names[locale], locale.replace('_', '-')))
  const size = 30
  const last = Math.max(0, Math.ceil(rows.length / size) - 1)
  const index = Math.min(page, last)
  const shown = rows.slice(index * size, index * size + size)
  const part = (champion: Champion) => {
    const current = status(champion.id)
    return <>
      <span className="champ-tile-art"><Portrait version={catalog.version} champion={champion} />
        {current !== 'available' && <CircleMinus className="champ-unavailable" size={18} aria-hidden="true" />}
        {pending === champion.id && <ShieldCheck className="champ-selected" size={20} aria-hidden="true" />}
      </span>
      <strong>{champion.names[locale]}</strong>
      {!select && <small>{champion.titles[locale]}</small>}
      {(select && current !== 'available' || showStatus) && <small>{t(current === 'fearless' ? 'fearlessStatus' : current)}</small>}
    </>
  }
  return <section className="champ-browser" aria-label={label ?? t('library')}>
    <div className="champ-filters">
      <label><span><Search size={15} />{t('search')}</span>
        <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0) }} />
      </label>
      {(select || showStatus) && <label>{t('filter')}<select value={scope} onChange={(event) => { setScope(event.target.value); setPage(0) }}>
        <option value="all">{t('all')}</option><option value="available">{t('available')}</option>
        <option value="unavailable">{t('unavailable')}</option>
      </select></label>}
    </div>
    <p className="champ-count" role="status">{t('found', { count: rows.length })}</p>
    <ul className="champ-grid">
      {shown.map((champion) => {
        const current = status(champion.id)
        return <li key={champion.id} data-status={current}>
          {select ? <button className="champ-tile" type="button" disabled={blockUnavailable && current !== 'available'}
            aria-label={champion.names[locale]}
            aria-description={t(current === 'fearless' ? 'fearlessStatus' : current)} aria-pressed={pending === champion.id}
            onClick={() => select(champion.id)}>{part(champion)}</button>
            : <div className="champ-tile">{part(champion)}</div>}
        </li>
      })}
    </ul>
    {!rows.length && <p>{t('noChampions')}</p>}
    {last > 0 && <div className="champ-pages">
      <button type="button" disabled={index === 0} onClick={() => setPage(index - 1)}>{t('previous')}</button>
      <span>{t('page', { page: index + 1, total: last + 1 })}</span>
      <button type="button" disabled={index === last} onClick={() => setPage(index + 1)}>{t('next')}</button>
    </div>}
  </section>
}
export default function ChampionLibrary() {
  const { t } = useChampionText()
  const series = useLeague((state) => state.w.active)
  const rules = series?.config.drafting
  const draft = rules && series ? replay(series.config, series.events).current.draft : undefined
  const version = rules?.patch ?? catalogVersion
  const state = useCatalog(version)
  const status = (id: string) => draft ? availability(draft, id) : rules?.disabled.includes(id) ? 'disabled' : 'available'
  return <section className="studio league champ-library">
    <div className="champ-heading"><div><p className="kicker">{t('leagueName')}</p><h1>{t('library')}</h1></div>
      <a href="#/league/tournament">{t('tournament')}</a>
    </div>
    <p>{t('catalogIntro', { patch: version })}</p>
    {state?.catalog ? <><p className="champ-source">{t('checked', { date: state.catalog.verifiedAt.slice(0, 10) })} ·{' '}
      <a href={state.catalog.sources[1]}>{t('source')}</a></p>
      <ChampionGrid catalog={state.catalog} status={status} showStatus /></>
      : <p role={state?.error ? 'alert' : 'status'}>{t(state?.error ? 'catalogUnavailable' : 'loading')}</p>}
    <RiotNotice />
  </section>
}
