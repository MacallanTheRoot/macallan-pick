import { marks } from './emblems'
import { useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Flag, Upload } from 'lucide-react'
import { type CatalogMap } from '../games/cs2'
import { type Slot, type Step } from '../veto/series'
import { useWorkspace } from './state'
import { type Config, type TeamInfo, resetMatch, defaults, teamEmblem } from './match'
import { upload } from './upload'
export const useText = () => useTranslation(undefined, { keyPrefix: 'cs' })
export function MatchBrand({ config }: { config: Pick<Config, 'tournamentName' | 'stage' | 'matchName' | 'organizer' | 'tournamentLogo'> }) {
  const { t } = useText()
  const { tournamentName, stage, matchName, organizer, tournamentLogo } = config
  if (![tournamentName, stage, matchName, organizer, tournamentLogo].some(Boolean)) return null
  return (
    <div className="match-brand">
      {tournamentLogo && <img src={tournamentLogo} alt="" />}
      <div>
        {(tournamentName || stage || matchName) && (
          <strong>{[tournamentName, stage || matchName].filter(Boolean).join(' · ')}</strong>
        )}
        {stage && matchName && <span>{matchName}</span>}
        {organizer && <small>{t('organizedBy', { organizer })}</small>}
      </div>
    </div>
  )
}

export function Emblem({ team, slot }: { team: TeamInfo; slot: Slot }) {
  return (
    <span
      className={'emblem emblem-' + slot}
      style={{ '--team': team.color } as CSSProperties}
    >
      {team.logo ? (
        <img src={team.logo} alt="" />
      ) : (
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path
            d={marks[teamEmblem(team, slot)]}
            fill="currentColor"
            fillRule="evenodd"
          />
        </svg>
      )}
    </span>
  )
}
export function MapName({ map }: { map: CatalogMap }) {
  const [failed, setFailed] = useState(false)
  return <strong className="map-name">
    {map.emblem && !failed && <img className="map-emblem" src={map.emblem} alt=""
      width={23} height={23} loading="lazy" decoding="async" onError={() => setFailed(true)} />}
    <span>{map.name}</span>
  </strong>
}

type MapPhoto = Pick<CatalogMap, 'id' | 'name' | 'image' | 'thumbnail'>

export function Photo({
  map,
  small = false,
}: {
  map: MapPhoto
  small?: boolean
}) {
  const { t } = useText()
  return (
    <MapArtwork
      key={map.id + ':' + map.image}
      map={map}
      small={small}
      label={t('noPhoto')}
    />
  )
}

function MapArtwork({
  map,
  small,
  label,
}: {
  map: MapPhoto
  small: boolean
  label: string
}) {
  const [alternate, setAlternate] = useState<string>()
  const [failed, setFailed] = useState(false)
  return map.image && !failed ? (
    <img
      key={alternate ?? map.image}
      className="map-photo"
      src={alternate ?? (small ? (map.thumbnail ?? map.image) : map.image)}
      srcSet={
        map.thumbnail && !small && !alternate
          ? map.thumbnail + ' 320w, ' + map.image + ' 800w'
          : undefined
      }
      sizes="(max-width: 640px) 65vw, 420px"
      loading="lazy"
      decoding="async"
      onError={(event) => {
        if (!alternate && map.thumbnail) {
          setAlternate(
            event.currentTarget.currentSrc.endsWith(map.thumbnail)
              ? map.image
              : map.thumbnail,
          )
        } else setFailed(true)
      }}
      alt=""
    />
  ) : (
    <span className="no-photo">
      <svg viewBox="0 0 160 90" aria-hidden="true">
        <path
          d="M0 20h34L59 0m-4 90 24-23h47l34-25M0 35h42l27-24h45v15l22 17-15 19H70L45 81H0m11-37h37l28-25h29v12l19 14-7 8H66L41 72H11z M76 19v17l12 17m-21 0V34m38-3H88v13h34 M139 0v22l21 18"
          fill="none"
          stroke="currentColor"
        />
      </svg>
      <strong>{map.name}</strong>
      <small>{label}</small>
    </span>
  )
}
export function FileInput({
  label,
  onImage,
}: {
  label: string
  onImage: (value: string) => void
}) {
  const { t } = useText(),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false)
  return (
    <div>
      <label className="file-control">
        <Upload size={14} />
        {label}
        <input
          type="file"
          aria-label={label}
          disabled={busy}
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setBusy(true)
            setError(false)
            try {
              onImage(await upload(file))
            } catch {
              setError(true)
            } finally {
              setBusy(false)
            }
          }}
        />
      </label>
      {error && <p role="alert">{t('badImage')}</p>}
      {busy && <small role="status">{t('processing')}</small>}
    </div>
  )
}
export function Reset({
  label = 'reset',
  fresh = false,
  disabled = false,
}: {
  label?: string
  fresh?: boolean
  disabled?: boolean
}) {
  const { t } = useText(),
    dialog = useRef<HTMLDialogElement>(null),
    change = useWorkspace((s) => s.change)
  return (
    <>
      <button
        disabled={disabled}
        className="quiet"
        onClick={() => dialog.current?.showModal()}
      >
        {t(label)}
      </button>
      <dialog ref={dialog} aria-label={t('confirmReset')}>
        <h2>{t('confirmReset')}</h2>
        <p>{t(fresh ? 'replaceHelp' : 'resetHelp')}</p>
        <div className="tools">
          <button autoFocus onClick={() => dialog.current?.close()}>
            {t('cancel')}
          </button>
          <button
            onClick={() => {
              const ok = change((w) => {
                const next = resetMatch(w)
                next.separateDraft = false
                if (w.match) next.draft = w.match.config
                if (fresh) {
                  next.draft = structuredClone(defaults)
                  next.draftDate = new Date().toISOString()
                }
                next.draftStarted = true
                return next
              })
              if (ok) {
                dialog.current?.close()
                location.hash = '/cs2/setup'
              }
            }}
          >
            {t('confirm')}
          </button>
        </div>
      </dialog>
    </>
  )
}
export function Sequence({
  plan,
  names,
  knife = false,
}: {
  plan: Step[]
  names?: Record<Slot, string>
  knife?: boolean
}) {
  const { t } = useText()
  return (
    <section className="sequence">
      <h3>
        <Flag size={15} />
        {t('sequence')}
      </h3>
      <ol>
        {plan.map((s, i) => (
          <li key={i}>
            <small>{String(i + 1).padStart(2, '0')}</small>{' '}
            {'team' in s ? (names?.[s.team] ?? t('role' + s.team)) + ' · ' : ''}
            {t(s.kind)}
            {s.kind === 'decider' && knife ? ' · ' + t('knife') : ''}
          </li>
        ))}
      </ol>
    </section>
  )
}
