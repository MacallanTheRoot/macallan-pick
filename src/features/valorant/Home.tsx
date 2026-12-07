import { ArrowRight, Coins, Map, Shuffle } from 'lucide-react'
import { RiotNotice } from '../../components/RiotNotice'
import { competitivePool, eventPools, premierStage, standardPool } from '../games/valorant/catalog'
import otherMaps from '../../data/valorant-other-maps.json'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useValorant } from './store'
import { MapPhoto, root, Title, useValText } from './ui'
import { art } from './artwork'

export const tools = ['coin', 'randomMap', 'randomSide'] as const
export function Home() {
  const { t } = useValText()
  const w = useValorant((s) => s.w)
  return <section className="val-home">
    <div className="val-hero">
      <div className="val-hero-copy">
        <p className="kicker">VALORANT</p>
        <h1>{t('homeTitle')}</h1>
        <p>{t('homeIntro')}</p>
        <div className="val-actions">
          <a className="val-primary" href={root + '/quick'}>{t('quick')} <ArrowRight size={17} /></a>
          <a className="val-button" href={root + '/setup'}>{t('tournament')}</a>
        </div>
        {w.active && <a href={root + '/match'}>{t('resume')}</a>}
      </div>
      <figure><img src={art('summit', 900)} alt="Summit" fetchPriority="high" /><figcaption>Summit</figcaption></figure>
    </div>
    <section className="val-rotation">
      <div><h2>{t('competitive')}</h2><a href={root + '/maps'}>{t('mapLibrary')} <ArrowRight size={15} /></a></div>
      <ul>{competitivePool.maps.map((map) => <li key={map.id}><MapPhoto map={map} small /><strong>{map.name}</strong></li>)}</ul>
    </section>
    <section className="val-tools">
      <h2>{t('utilities')}</h2>
      <div className="val-actions">{tools.map((tool, index) => {
        const Icon = [Coins, Map, Shuffle][index]
        return <a key={tool} className="val-button" href={root + '/tools/' + tool}><Icon size={17} />{t(tool)}</a>
      })}</div>
    </section>
    <RiotNotice />
  </section>
}

const catalogPools = {
  standard: standardPool,
  competitive: competitivePool,
  premier: premierStage,
  ...eventPools,
}
type Filter = keyof typeof catalogPools | 'rotated' | 'other' | 'favorites'
export function Maps() {
  const { t } = useValText()
  const { t: common } = useTranslation()
  const [filter, setFilter] = useState<Filter>('standard')
  const [query, setQuery] = useState('')
  const { w, editable, change } = useValorant()
  const rotation = new Set(competitivePool.maps.map(({ id }) => id))
  const snapshot = Object.hasOwn(catalogPools, filter) ? catalogPools[filter as keyof typeof catalogPools] : undefined
  const maps = snapshot?.maps ?? (filter === 'other' ? otherMaps.maps : standardPool.maps.filter(({ id }) =>
    filter === 'rotated' ? !rotation.has(id) : w.favorites.includes(id),
  ))
  const visible = maps.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="val-maps">
    <Title title={t('mapLibrary')} />
    <div className="val-filters">
      <label>{t('filter')}<select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
        {(['standard', 'competitive', 'rotated', 'premier', 'shanghai', 'gameChangers', 'naQualifier', 'other', 'favorites'] as const).map((key) =>
          <option key={key} value={key}>{t(key)}</option>)}
      </select></label>
      <label>{t('search')}<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
    </div>
    {snapshot && <p className="val-source">{snapshot.patchVersion && <span>{t('patch')} {snapshot.patchVersion} · </span>}
      {common('verified')} <time>{snapshot.lastVerifiedAt}</time> · <a href={snapshot.sourceUrls[0]}>{common('sources')}</a></p>}
    {filter === 'premier' && <p>{t('premierNote')}</p>}
    {filter === 'other' && <p>{t('otherNote')}</p>}
    {!visible.length && <p>{t('noMaps')}</p>}
    <ul className="val-gallery">
      {visible.map((map) => <li key={map.id}>
        <div className="val-map-art"><MapPhoto map={map} /></div>
        <div className="val-gallery-label"><div><h2>{map.name}</h2>
          {'sourceUrl' in map && 'mode' in map ? <a href={String(map.sourceUrl)}>{t(String(map.mode))}</a> : <small>{t(rotation.has(map.id) ? 'competitive' : 'rotated')}</small>}
        </div>
        {filter !== 'other' && <button type="button" className="val-favorite" disabled={!editable}
          aria-label={t('favoriteMap', { map: map.name })} aria-pressed={w.favorites.includes(map.id)}
          onClick={() => change((w) => ({ ...w, favorites: w.favorites.includes(map.id)
            ? w.favorites.filter((id) => id !== map.id) : [...w.favorites, map.id] }))}>
          <span aria-hidden="true">{w.favorites.includes(map.id) ? '★' : '☆'}</span>
        </button>}
        </div>
      </li>)}
    </ul>
    <RiotNotice />
  </section>
}
