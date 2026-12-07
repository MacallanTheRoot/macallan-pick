import { vetoInsights } from './insights'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSheet } from '../setup/session'
import { Emblem, useText } from './UI'
import {
  archiveResult,
  defaults,
  hasDraft,
  isComplete,
  validateSnapshot,
  snapshotMaps,
  type Config,
  type Match,
  type MapSnapshot,
} from './match'
import {
  downloadBlob,
  downloadJSON,
  importMatch,
  startFrom,
  type Imported,
} from './exchange'
import { replay } from '../veto/series'
import { savedRecovery, removeRecovery, useWorkspace } from './state'

export default function MatchCenter() {
  const { t } = useText(),
    { i18n } = useTranslation()
  const { w, change } = useWorkspace()
  const [reading, setReading] = useState(false)
  const [profileName, setProfileName] = useState('')
  const [status, setStatus] = useState('')
  const backup = savedRecovery()
  const [pending, setPending] = useState<Imported>(),
    [error, setError] = useState('')
  const legacy = useSheet((s) => s.sheet)
  const draft = hasDraft(w),
    occupied = w.match || draft
  const [showInsights, setShowInsights] = useState(false)
  const insights = showInsights ? vetoInsights(w) : undefined
  function replace(config: Config, maps: MapSnapshot, rematch = false) {
    if (
      occupied &&
      !window.confirm(
        t(
          rematch
            ? 'replaceCurrent'
            : w.match && !w.separateDraft
              ? 'parallelDraft'
              : 'replaceDraft',
        ),
      )
    )
      return
    const ok = change((current) => {
      const next = startFrom(current, config, maps, rematch)
      if (!rematch && current.match)
        return { ...next, match: current.match, separateDraft: true }
      next.separateDraft = false
      return rematch && current.match && isComplete(current.match)
        ? archiveResult(next, current.match)
        : next
    })
    if (ok) {
      setPending(undefined)
      location.hash = rematch ? '/cs2/match' : '/cs2/setup'
    }
  }
  function card(config: Config, match?: Match, id?: string) {
    const complete = match && isComplete(match)
    const maps = match?.snapshot ?? snapshotMaps(config, w.custom)
    const date = match ? (match.completedAt ?? match.createdAt) : w.draftDate
    const target = id ? '#/cs2/result/' + id : match ? '#/cs2/match' : '#/cs2/setup'
    return (
      <article
        className="center-card"
        key={id ?? (match ? 'current' : 'draft')}
      >
        <div className="record-meta">
          <strong>
            {t(
              complete
                ? 'completedState'
                : match
                  ? 'activeState'
                  : 'draftState',
            )}
          </strong>
          {!date && <small>{t('unknownDate')}</small>}
          {date && (
            <time dateTime={date}>
              {new Intl.DateTimeFormat(i18n.language, {
                dateStyle: 'medium',
              }).format(new Date(date))}
            </time>
          )}
        </div>
        <div className="center-teams">
          {(['A', 'B'] as const).map((slot) => (
            <span key={slot}>
              <Emblem slot={slot} team={config.teams[slot]} />
              {config.teams[slot].name || t('team' + slot)}
            </span>
          ))}
        </div>
        <p>
          {config.format} · {t('mapCount', { count: config.pool.length })}
        </p>
        {complete && (
          <ol className="center-order">
            {replay(config, config.pool, match.decisions).maps.map((m) => (
              <li key={m.mapId}>{maps.find((s) => s.id === m.mapId)?.name}</li>
            ))}
          </ol>
        )}
        <div className="tools">
          <a className="action" href={target}>
            {t(complete ? 'viewSeries' : match ? 'resume' : 'resumeDraft')}
          </a>
          <button onClick={() => replace(config, maps)}>
            {t('duplicateConfig')}
          </button>
          {complete && (
            <button onClick={() => replace(config, maps, true)}>
              {t('rematch')}
            </button>
          )}
          <button
            onClick={() => {
              try {
                validateSnapshot(config, maps)
              } catch {
                setError('configIncomplete')
                return
              }
              downloadJSON(
                {
                  schemaVersion: 2,
                  game: 'cs2',
                  kind: 'configuration',
                  config,
                  snapshot: maps,
                },
                'macallan-configuration.json',
              )
            }}
          >
            {t('exportConfig')}
          </button>
          {complete && !id && (
            <button
              onClick={() =>
                change((w) => ({
                  ...w,
                  match: null,
                  draft: w.separateDraft ? w.draft : structuredClone(defaults),
                  draftStarted: !!w.separateDraft,
                  separateDraft: false,
                  draftDate: w.separateDraft ? w.draftDate : undefined,
                }))
              }
            >
              {t('archiveNow')}
            </button>
          )}
          {id && (
            <button
              onClick={() => {
                if (window.confirm(t('deleteConfirm')))
                  change((current) => ({
                    ...current,
                    archive: current.archive.filter((r) => r.id !== id),
                  }))
              }}
            >
              {t('deleteRecord')}
            </button>
          )}
        </div>
      </article>
    )
  }
  return (
    <div className="studio match-center">
      <div className="page-title">
        <div>
          <p className="kicker">{t('cs2')}</p>
          <h1>{t('center')}</h1>
        </div>
        <button
          className="action"
          onClick={() => replace(defaults, snapshotMaps(defaults, []))}
        >
          {t('newMatch')}
        </button>
      </div>
      {occupied ? (
        card(w.match?.config ?? w.draft, w.match ?? undefined)
      ) : (
        <p className="center-empty">{t('emptyCurrent')}</p>
      )}
      {w.match && w.separateDraft && card(w.draft)}
      <h2 className="subhead">{t('archiveTitle')}</h2>
      {w.archive.length ? (
        w.archive.map((a) => card(a.match.config, a.match, a.id))
      ) : (
        <p className="center-empty">{t('emptyArchive')}</p>
      )}
      <details className="center-insights" onToggle={(event) => setShowInsights(event.currentTarget.open)}>
        <summary>{t('insights.title')}</summary>
        {insights?.completed ? <>
          <p>{t('insights.scope')}</p>
          <dl>
            <div><dt>{t('insights.completed')}</dt><dd>{insights.completed}</dd></div>
            <div><dt>{t('insights.format')}</dt><dd>{insights.formats[0][0]} · {insights.formats[0][1]}</dd></div>
            <div><dt>{t('insights.sides')}</dt><dd>{insights.assignedSides}</dd></div>
            {(['picks', 'bans'] as const).map((key) => <div key={key}>
              <dt>{t('insights.' + key)}</dt>
              <dd>{insights[key].length ? insights[key].map(({ name, count }) => name + ' (' + count + ')').join(' · ') : t('insights.emptyAction')}</dd>
            </div>)}
          </dl>
        </> : <p>{t('insights.empty')}</p>}
      </details>
      <section className="center-import">
        <h2>{t('importFile')}</h2>
        <label>
          {t('chooseJSON')}
          <input
            type="file"
            disabled={reading}
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              setError('')
              setStatus('')
              setPending(undefined)
              if (file) {
                setReading(true)
                try {
                  setPending(await importMatch(file))
                } catch {
                  setError('badMatchFile')
                } finally {
                  setReading(false)
                }
              }
            }}
          />
        </label>
        {reading && <p role="status">{t('processing')}</p>}
        {error && <p role="alert">{t(error)}</p>}
        {status && <p role="status">{t(status)}</p>}
        {pending && (
          <div>
            <p>
              {pending.config.teams.A.name} / {pending.config.teams.B.name} ·{' '}
              {pending.config.format}
            </p>
            <p>{t(pending.match ? 'restoreHelp' : 'draftImportHelp')}</p>
            <div className="tools">
              {pending.match && (
                <button
                  onClick={() => {
                    if (change((w) => archiveResult(w, pending.match!))) {
                      setPending(undefined)
                      setStatus('restoredResult')
                    }
                  }}
                >
                  {t('restoreResult')}
                </button>
              )}
              <button onClick={() => replace(pending.config, pending.snapshot)}>
                {t('importDraft')}
              </button>
              <button onClick={() => setPending(undefined)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        )}
      </section>
      {!!w.profiles?.length && (
        <details className="center-import">
          <summary>{t('profileStorage')}</summary>
          <label>
            {t('profiles')}
            <select
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
            >
              <option value="">{t('chooseProfile')}</option>
              {w.profiles.map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
            </select>
          </label>
          <button
            disabled={!profileName}
            onClick={() => {
              if (
                window.confirm(
                  t('deleteProfileConfirm', { name: profileName }),
                ) &&
                change((w) => ({
                  ...w,
                  profiles: w.profiles?.filter((p) => p.name !== profileName),
                }))
              )
                setProfileName('')
            }}
          >
            {t('deleteProfile')}
          </button>
        </details>
      )}
      {backup && (
        <section className="center-import">
          <h2>{t('savedBackup')}</h2>
          <div className="tools">
            <button
              onClick={() =>
                downloadBlob(new Blob([backup]), 'macallan-recovery.json')
              }
            >
              {t('backup')}
            </button>
            <button
              onClick={() => {
                if (window.confirm(t('removeBackupConfirm'))) removeRecovery()
              }}
            >
              {t('removeBackup')}
            </button>
          </div>
        </section>
      )}
      {legacy?.game === 'cs2' && <a href="#/cs2/legacy-sheet">{t('legacyLink')}</a>}
    </div>
  )
}
