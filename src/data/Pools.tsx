import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExternalLink } from 'lucide-react'
import { games, rules, type Game } from '../features/games/rules'
import { bundled, tournamentIds } from './bundled'
import type { MapPool } from './provider'
type Load =
  { status: 'loading' | 'error' | 'empty' } | { status: 'ready'; pool: MapPool }
function PoolDetail({
  game,
  type,
  tournamentId,
}: {
  game: Game
  type: MapPool['poolType']
  tournamentId?: string
}) {
  const { t, i18n } = useTranslation()
  const [result, setResult] = useState<Load>({ status: 'loading' })
  useEffect(() => {
    let active = true
    bundled
      .load(game, type, tournamentId)
      .then((pool) => {
        if (active)
          setResult(pool ? { status: 'ready', pool } : { status: 'empty' })
      })
      .catch(() => {
        if (active) setResult({ status: 'error' })
      })
    return () => {
      active = false
    }
  }, [game, type, tournamentId])
  if (result.status !== 'ready')
    return (
      <p role="status">
        {t(result.status === 'empty' ? 'noPool' : result.status)}
      </p>
    )
  const { pool } = result
  const date = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(new Date(iso))
  return (
    <>
      <h2>{t('maps')}</h2>
      <ul className="map-list">
        {pool.maps.map((m) => (
          <li key={m.id}>{m.name}</li>
        ))}
      </ul>
      <p>
        {t('effective')} · {date(pool.effectiveDate)} · {t('verified')} ·{' '}
        {date(pool.lastVerifiedAt)}
      </p>
      <h2>{t('sources')}</h2>
      <div className="source-list">
        {pool.sourceUrls.map((url) => (
          <a href={url} key={url}>
            {new URL(url).hostname}
            <ExternalLink size={14} />
          </a>
        ))}
      </div>
    </>
  )
}
export function Pools() {
  const { t } = useTranslation()
  const [game, setGame] = useState<Game>('cs2')
  const [type, setType] = useState<MapPool['poolType']>(rules.cs2.pool)
  const [selectedEvent, setSelectedEvent] = useState('')
  const events = tournamentIds(game)
  const tournamentId =
    type === 'tournament'
      ? events.includes(selectedEvent)
        ? selectedEvent
        : events[0]
      : undefined
  const types: MapPool['poolType'][] =
    game === 'cs2'
      ? ['active-duty', 'premier', 'competitive', 'tournament']
      : [rules[game].pool, 'tournament']
  return (
    <>
      <h1>{t('pools')}</h1>
      <p>{t('mapIntro')}</p>
      <div className="panel">
        <div className="fields">
          <label>
            {t('library')}
            <select
              value={game}
              onChange={(e) => {
                const next = e.target.value as Game
                setGame(next)
                setType(rules[next].pool)
              }}
            >
              {games.map((g) => (
                <option value={g} key={g}>
                  {t('titles.' + g)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('poolType')}
            <select
              value={type}
              onChange={(e) => setType(e.target.value as MapPool['poolType'])}
            >
              {types.map((id) => (
                <option key={id} value={id}>
                  {t('poolName.' + id)}
                </option>
              ))}
            </select>
          </label>
          {type === 'tournament' && events.length > 0 && (
            <label>
              {t('event')}
              <select
                value={tournamentId}
                onChange={(e) => setSelectedEvent(e.target.value)}
              >
                {events.map((id) => (
                  <option key={id}>{id}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <PoolDetail
          key={game + type + (tournamentId ?? '')}
          game={game}
          type={type}
          tournamentId={tournamentId}
        />
      </div>
    </>
  )
}
