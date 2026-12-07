import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Emblem, Photo } from '../cs2/UI'
import { other, type Slot } from '../veto/series'
import { type Config, type Match, teamFor } from '../games/valorant/match'
import type { MapEntry, Selected, Step, ValorantSide } from '../games/valorant/series'
import { mapArtwork } from './artwork'

export const root = '#/valorant'
export const go = (path: string) => { location.hash = '/valorant' + path }
export const useValText = () => useTranslation(undefined, { keyPrefix: 'val' })
export function Title({ title, children, branded = false }: { title: string; children?: ReactNode; branded?: boolean }) {
  const { t } = useTranslation()
  return <div className="val-heading"><div><p className="kicker">{branded && t('brand') + ' · '}{t('titles.valorant')}</p><h1>{title}</h1></div>{children}</div>
}
export function TeamName({ teams, slot }: { teams: Config['teams']; slot: Slot }) {
  return <span className="val-team"><Emblem team={teams[slot]} slot={slot} /><strong>{teams[slot].name}</strong></span>
}
export function MapPhoto({ map, small }: { map: MapEntry; small?: boolean }) {
  return <Photo map={mapArtwork(map)} small={small} />
}
export function SideIcon({ side }: { side: ValorantSide }) {
  return <svg viewBox="0 0 24 24" className="val-side-icon" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
    {side === 'attack'
      ? <path d="M3 15 12 4l9 11-9-4-9 4Zm4 4 5-4 5 4" />
      : <path d="M4 6l8-3 8 3v7l-8 8-8-8V6Zm4 3h8m-4 0v7" />}
  </svg>
}
export function Assignments({ match, attack }: { match: Match; attack: Slot }) {
  const { t } = useValText()
  return <dl className="val-assignments">
    <div><dt><SideIcon side="attack" />{t('attack')}</dt><dd>{teamFor(match, attack).name}</dd></div>
    <div><dt><SideIcon side="defense" />{t('defense')}</dt><dd>{teamFor(match, other(attack)).name}</dd></div>
  </dl>
}
export function SeriesMaps({ match, maps }: { match: Match; maps: Selected[] }) {
  const { t } = useValText()
  const names = new Map(match.config.rules.pool.map((map) => [map.id, map]))
  return <ol className="val-series-maps">
    {maps.map((entry, index) => {
      const map = names.get(entry.mapId)!
      return <li key={map.id}>
        <div className="val-map-art"><MapPhoto map={map} />
          <span className="val-map-number">{String(index + 1).padStart(2, '0')}</span>
        </div>
        <div className="val-series-info">
          <small>{entry.owner ? t('pickedBy', { team: teamFor(match, entry.owner).name }) : t('decider')}</small>
          <h3>{map.name}</h3>
          {entry.attack && <Assignments match={match} attack={entry.attack} />}
        </div>
      </li>
    })}
  </ol>
}
export function Sequence({ steps, match, cursor, upper }: {
  steps: Step[]; match?: Match; cursor?: number; upper?: string
}) {
  const { t } = useValText()
  return <ol className="val-sequence">
    {steps.map((step, i) => <li key={i} aria-current={cursor === i ? 'step' : undefined} data-past={cursor !== undefined && i < cursor}>
      <span>{t(step.kind)}</span>
      {'team' in step && <small>
        {upper && i < 2 ? upper : match ? teamFor(match, step.team).name : t('role' + step.team)}
      </small>}
    </li>)}
  </ol>
}
