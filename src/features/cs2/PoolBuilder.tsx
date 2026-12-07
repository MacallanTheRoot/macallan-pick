import { Journey, PoolAdvice, StartButton } from './Journey'
import { useTranslation } from 'react-i18next'
import { useRef, useState } from 'react'
import { Check, Search, Map as MapIcon, Plus, Info, Star, X } from 'lucide-react'
import {
  activeDuty,
  allMaps,
  competitive,
  premier,
  queueMaps,
  queues,
  type Queue,
  matchesSearch,
  catalogVerifiedAt,
  type CatalogMap,
} from '../games/cs2'
import { Input } from '../../components/ui/input'
import { useWorkspace } from './state'
import { useText, MapName, Photo } from './UI'
import { PoolFiles } from './PoolFiles'
import { CustomMaps } from './CustomMaps'
import { sequence } from '../veto/series'
export function PoolBuilder({
  guided = false,
  mapId,
}: {
  guided?: boolean
  mapId?: string
}) {
  const { t: ux } = useTranslation(undefined, { keyPrefix: 'ux' })
  const { t } = useText(),
    { w, change } = useWorkspace()
  const [term, search] = useState(
      allMaps(w.custom).find((m) => m.id === mapId)?.name ?? '',
    ),
    [cat, category] = useState(
      guided &&
        activeDuty.every((id) => w.draft.pool.includes(id)) &&
        w.draft.pool.length === 7
        ? 'active'
        : 'all',
    ),
    [mode, filterMode] = useState('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [sort, setSort] = useState('catalog'),
    [availability, setAvailability] = useState('all')
  const [detail, setDetail] = useState<CatalogMap>(),
    dialog = useRef<HTMLDialogElement>(null),
    review = useRef<HTMLDialogElement>(null)
  const maps = allMaps(w.custom),
    pool = w.draft.pool
  const favorites = new Set(w.favorites)
  const favoritePool = maps.filter((map) => favorites.has(map.id) && (
    w.draft.mode === 'mapOnly' ||
    (w.draft.mode === 'wingman' ? map.mode === 'wingman' : ['defusal', 'hostage'].includes(map.mode))
  ))
  const selected = pool
    .map((id) => maps.find((m) => m.id === id)!)
    .filter(Boolean)
  const queueIds = new Set(
    queues.includes(cat as Queue)
      ? queueMaps(cat as Queue).map((m) => m.id)
      : [],
  )
  const status = (m: CatalogMap) =>
    m.tags.includes('custom')
      ? 'unverified'
      : m.tags.includes('archived')
        ? 'archived'
        : 'current'
  const visible = maps.filter(
    (m) =>
      (!favoritesOnly || favorites.has(m.id)) &&
      matchesSearch(m, term) &&
      (mode === 'all' || mode === m.mode) &&
      (availability === 'all' || status(m) === availability) &&
      (cat === 'all' ||
        (queues.includes(cat as Queue)
          ? queueIds.has(m.id)
          : cat === 'selected'
            ? pool.includes(m.id)
            : m.tags.includes(cat))),
  )
  if (sort !== 'catalog')
    visible.sort(
      (a, b) => a.name.localeCompare(b.name) * (sort === 'az' ? 1 : -1),
    )
  const min = Number(w.draft.format.slice(-1)),
    compatible = selected.every((m) => ['defusal', 'hostage'].includes(m.mode))
  const major =
    pool.length === 7 && min !== 5 && compatible && w.draft.mode === 'standard'
  let actions: number | undefined
  if (
    (compatible ||
      w.draft.mode === 'mapOnly' ||
      (w.draft.mode === 'wingman' &&
        selected.every((m) => m.mode === 'wingman'))) &&
    pool.length >= min &&
    (w.draft.preset !== 'major' || major)
  )
    actions = sequence(w.draft, pool.length).filter(
      (s) => s.kind !== 'decider',
    ).length
  function reviewList() {
    return (
      <ul className="selected-list">
        {selected.map((m) => (
          <li key={m.id}>
            <Photo map={m} small />
            <span>{m.name}</span>
            <button
              aria-label={t('removeMap', { name: m.name })}
              onClick={() => setPool(pool.filter((id) => id !== m.id))}
            >
              <X size={16} />
            </button>
          </li>
        ))}
      </ul>
    )
  }
  function toggleFavorite(id: string) {
    change((current) => {
      if (!allMaps(current.custom).some((map) => map.id === id)) return current
      const ids = current.favorites ?? []
      return { ...current, favorites: ids.includes(id) ? ids.filter((favorite) => favorite !== id) : [...ids, id] }
    })
  }
  function setPool(ids: string[]) {
    change((w) => ({ ...w, draft: { ...w.draft, pool: ids } }))
  }
  function preset(ids: string[], filter: string) {
    if (
      filter === 'wingman' ||
      filter === 'competitive' ||
      (queues.includes(filter as Queue) && w.draft.mode === 'wingman')
    ) {
      change((w) => ({
        ...w,
        draft: {
          ...w.draft,
          pool: ids,
          preset: 'custom',
          mode: filter === 'wingman' ? 'wingman' : 'standard',
        },
      }))
    } else setPool(ids)
    category(filter)
    filterMode('all')
    search('')
    setAvailability('all')
  }
  return (
    <div className="studio pool-page">
      {guided && <Journey stage="pool" />}
      <div className="page-title">
        <div>
          <p className="kicker">{t('cs2')}</p>
          <h1>{ux(guided ? 'choosePool' : 'mapLibrary')}</h1>
          <p>{ux(guided ? 'poolLead' : 'libraryLead')}</p>
        </div>
        {!guided && (
          <a className="quiet" href={w.match ? '#/cs2/match' : '#/cs2/setup'}>
            {t(w.match ? 'resume' : 'returnSetup')} →
          </a>
        )}
      </div>
      <div className="pool-layout">
        <section className="catalog">
          <p className="kicker">
            {t('verifiedOn', { date: catalogVerifiedAt })}
          </p>
          <div className="pool-tabs" role="group" aria-label={ux('mapLibrary')}>
            {[...queues, 'all', 'selected'].map((key) => (
              <button
                key={key}
                aria-label={ux('filterPool', {
                  name: t(key === 'competitive' ? 'matchmaking' : key),
                })}
                aria-pressed={cat === key}
                onClick={() => {
                  category(key)
                  filterMode('all')
                  setAvailability('all')
                  search('')
                }}
              >
                {t(key === 'competitive' ? 'matchmaking' : key)}
              </button>
            ))}
            <button
              onClick={() => {
                const section =
                  document.querySelector<HTMLDetailsElement>('#saved-pools')
                if (section) {
                  section.open = true
                  section.querySelector('summary')?.focus()
                }
              }}
            >
              {t('savedPools')}
            </button>
          </div>
          <label className="search">
            <Search size={16} />
            <Input
              aria-label={t('search')}
              placeholder={t('search')}
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div className="favorite-tools">
            <button className="quiet" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(!favoritesOnly)}>
              <Star size={15} /> {t('favorites')}
            </button>
            {favoritesOnly && favoritePool.length > 0 && <button className="quiet" onClick={() => {
              const section = document.querySelector<HTMLDetailsElement>('#saved-pools')
              if (section) {
                section.open = true
                section.querySelector('input')?.focus()
              }
            }}>{t('saveFavoritePool')}</button>}
          </div>
          <details className="filter-options">
            <summary>{t('moreFilters')}</summary>
            <div className="toolbar">
              <label>
                {t('category')}
                <select value={cat} onChange={(e) => category(e.target.value)}>
                  {[
                    'all',
                    'active',
                    'premier',
                    'casual',
                    'retakes',
                    'deathmatch',
                    'layout',
                    'wingman',
                    'competitive',
                    'formerComp',
                    'community',
                    'archived',
                    'variant',
                    'selected',
                    'custom',
                  ].map((id) => (
                    <option key={id} value={id}>
                      {t(id)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('mode')}
                <select
                  value={mode}
                  onChange={(e) => filterMode(e.target.value)}
                >
                  {[
                    'all',
                    'defusal',
                    'hostage',
                    'wingman',
                    'arms',
                    'rush',
                    'other',
                  ].map((id) => (
                    <option key={id} value={id}>
                      {t(id)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('availability')}
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                >
                  {['all', 'current', 'archived', 'unverified'].map((v) => (
                    <option key={v} value={v}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('sort')}
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  {['catalog', 'az', 'za'].map((v) => (
                    <option key={v} value={v}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>
          <div className="tools">
            <button
              className="pool-jump"
              onClick={() => review.current?.showModal()}
            >
              {t('selectedCount', { n: pool.length })} ↓
            </button>
            <span className="mono">{t('matches', { n: visible.length })}</span>
            <button
              onClick={() =>
                setPool([...new Set([...pool, ...visible.map((m) => m.id)])])
              }
            >
              {t('selectMatching')}
            </button>
            <button
              onClick={() =>
                setPool(pool.filter((id) => !visible.some((m) => m.id === id)))
              }
            >
              {t('deselectMatching')}
            </button>
            <button onClick={() => setPool([])}>{t('clear')}</button>
          </div>
          <div className="map-grid">
            {visible.map((m) => (
              <article className="library-card" key={m.id}>
                <button
                  aria-pressed={pool.includes(m.id)}
                  className="map-tile"
                  data-map-id={m.id}
                  onClick={() =>
                    setPool(
                      pool.includes(m.id)
                        ? pool.filter((id) => id !== m.id)
                        : [...pool, m.id],
                    )
                  }
                >
                  <Photo map={m} small />
                  <span className="tile-check">
                    {pool.includes(m.id) ? (
                      <Check size={16} />
                    ) : (
                      <Plus size={16} />
                    )}
                  </span>
                  <span className="tile-text">
                    <MapName map={m} />
                    <small>
                      {t(m.mode)}
                      {m.tags.includes('custom') && ' · ' + t('custom')}
                      {m.tags.includes('archived') && ' · ' + t('archived')}
                    </small>
                  </span>
                </button>
                <button className="map-favorite" aria-label={t('favoriteMap', { name: m.name })}
                  aria-pressed={favorites.has(m.id)} onClick={() => toggleFavorite(m.id)}>
                  <Star size={16} aria-hidden="true" />
                </button>
                <button
                  className="map-info"
                  aria-label={t('detailsFor', { name: m.name })}
                  onClick={() => {
                    setDetail(m)
                    dialog.current?.showModal()
                  }}
                >
                  <Info size={17} />
                </button>
              </article>
            ))}
          </div>
          {!visible.length && (
            <div className="advice">
              <p role="status">{t(favoritesOnly && !favorites.size ? 'favoritesEmpty' : 'noMatches')}</p>
              <button
                className="quiet"
                onClick={() => {
                  search('')
                  setFavoritesOnly(false)
                  category('all')
                  filterMode('all')
                  setAvailability('all')
                }}
              >
                {ux('clearFilters')}
              </button>
            </div>
          )}
        </section>
        <aside className="rail" tabIndex={-1} id="pool-controls">
          <h2>
            <MapIcon size={21} />
            {t('selectedPool')}
          </h2>
          <p className="pool-count">{t('selectedCount', { n: pool.length })}</p>
          <div className="pool-strip" aria-hidden="true">
            {selected.slice(0, 4).map((m) => (
              <Photo key={m.id} map={m} small />
            ))}
          </div>
          <details className="pool-review">
            <summary>{t('reviewSelection')}</summary>
            {reviewList()}
          </details>
          <details className="pool-compatibility">
            <summary>{t('rules')}</summary>
            <p>
              {t('requirements', { n: min, format: w.draft.format })} ·{' '}
              {t(major ? 'majorEligible' : 'majorIneligible')}
              {actions !== undefined &&
                ' · ' + t('actionCount', { n: actions })}
            </p>
          </details>
          {pool.length < min && (
            <button
              onClick={() => {
                category('all')
                filterMode('defusal')
                search('')
                setAvailability('current')
                document
                  .querySelector<HTMLInputElement>('.catalog input')
                  ?.focus()
              }}
            >
              {t('findCompatible')}
            </button>
          )}
          <div className="tools">
            <button
              onClick={() =>
                preset(
                  queueMaps('wingman').map((m) => m.id),
                  'wingman',
                )
              }
            >
              {t('wingman')} 2v2
            </button>
            <button onClick={() => preset(activeDuty, 'active')}>
              {t('active')}
            </button>
            <button onClick={() => preset(premier, 'premier')}>
              {t('premier')}
            </button>
            <button onClick={() => preset(competitive, 'competitive')}>
              {t('competitive')}
            </button>
          </div>
          <PoolFiles load={(ids) => preset(ids, 'selected')} favoriteIds={favoritesOnly ? favoritePool.map((map) => map.id) : undefined} />
          <CustomMaps
            onSaved={() => {
              category('custom')
              filterMode('all')
              setAvailability('all')
              search('')
            }}
          />
          <p>{t('mixedHelp')}</p>
          <PoolAdvice />
        </aside>
      </div>
      <dialog ref={dialog} aria-labelledby="map-title">
        {detail && (
          <>
            <Photo map={detail} />
            <h2 id="map-title">{detail.name}</h2>
            <p>
              {t(detail.mode)} · {t(status(detail))}
            </p>
            <p>
              {t('levelId')} <code>{detail.levelId ?? detail.id}</code>
            </p>
            <p>{detail.tags.map((v) => t(v)).join(' · ')}</p>
            {detail.sources && (
              <p>
                {t('verifiedOn', { date: catalogVerifiedAt })}{' '}
                <a
                  className="quiet"
                  href={detail.sources[0]}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('evidence')}
                </a>
              </p>
            )}
            {detail.workshop && (
              <a
                className="quiet"
                href={detail.workshop}
                target="_blank"
                rel="noreferrer"
              >
                Steam Workshop
              </a>
            )}
            <button onClick={() => dialog.current?.close()}>
              {t('close')}
            </button>
          </>
        )}
      </dialog>
      <dialog ref={review} aria-label={t('selectedPool')}>
        <h2>{t('selectedCount', { n: pool.length })}</h2>
        {reviewList()}
        <button
          onClick={() => {
            review.current?.close()
            document.getElementById('pool-controls')?.focus()
          }}
        >
          {t('manageSelection')}
        </button>
        <button onClick={() => review.current?.close()}>{t('close')}</button>
      </dialog>
      <div
        className={
          'journey-actions pool-bar' + (!guided ? ' library-only' : '')
        }
      >
        <button className="quiet" onClick={() => review.current?.showModal()}>
          {t('reviewCount', { n: pool.length })}
        </button>
        {!guided && (
          <a className="action" href={w.match ? '#/cs2/match' : '#/cs2/setup'}>
            {ux('continueSelection')}
          </a>
        )}
        {guided && (
          <>
            {w.draft.teams.A.name.trim() &&
            w.draft.teams.B.name.trim() &&
            w.draft.teams.A.name.trim().toLowerCase() !==
              w.draft.teams.B.name.trim().toLowerCase() ? (
              <StartButton />
            ) : (
              <a className="action" href="#/cs2/setup">
                {ux('enterNames')}
              </a>
            )}
          </>
        )}
      </div>
    </div>
  )
}
