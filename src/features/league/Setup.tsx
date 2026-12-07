import { usePreferences } from '../preferences/preferences'
import { TeamProfiles } from '../../components/TeamProfiles'
import rift from '../../../artifacts/publisher-art/map11.png'
import { lazy, Suspense, useState } from 'react'
import { catalogVersion, type DraftRules } from '../games/league/draft'
import { useTranslation } from 'react-i18next'
import { Emblem, FileInput } from '../cs2/UI'
import { useWorkspace } from '../cs2/state'
import { useLeague } from './store'
import { formats } from '../games/rules'
import {
  evidence,
  presetIds,
  setPreset,
  slots,
  validate,
  type Config,
  type Slot,
} from '../games/league/series'
import type { TeamIdentity } from '../games/team'

const DraftOptions = lazy(() => import('./DraftOptions'))

export function LeagueSetup({ full = false, compact = false }: { full?: boolean; compact?: boolean }) {
  const { t } = useTranslation(),
    { w, change } = useLeague(),
    c = w.draft
  const csProfiles = useWorkspace((s) => s.w.profiles)
  const profiles = [
    ...w.profiles,
    ...(csProfiles ?? []).filter(
      (p) => !w.profiles.some((l) => l.name === p.name),
    ),
  ]
  const [message, setMessage] = useState('')
  const text = (k: string) => t('league.' + k)
  function patch(part: Partial<Config>) {
    setMessage('')
    change((w) => ({ ...w, draft: { ...w.draft, ...part } }))
  }
  function team(slot: Slot, part: Partial<TeamIdentity>) {
    setMessage('')
    change((w) => ({
      ...w,
      draft: {
        ...w.draft,
        teams: {
          ...w.draft.teams,
          [slot]: { ...w.draft.teams[slot], ...part },
        },
      },
    }))
  }
  const policy = c.preset === 'lec-2026-regular-v3.1' ? 'lec' : c.preset === 'worlds-2026-sf-final-v1' ? 'worlds' : 'custom'
  const preferences = usePreferences.getState()
  const baseRules: DraftRules = c.drafting ?? { mode: 'standard', patch: catalogVersion, disabled: [], timer: preferences.timer }
  const rules: DraftRules = {
    ...baseRules,
    mode: policy === 'lec' ? 'fearless' : baseRules.mode,
    patch: policy === 'worlds' ? '16.20.1' : baseRules.patch,
    disabled: policy === 'worlds' && baseRules.patch !== '16.20.1' ? [] : baseRules.disabled,
    carryBans: policy !== 'lec' && baseRules.mode === 'custom' ? baseRules.carryBans : undefined,
  }
  function start() {
    const config = { ...c, coinDesign: preferences.coin, drafting: full ? rules : undefined }
    try {
      validate(config)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'names')
      return
    }
    if (
      change((w) => {
        if (w.active) throw Error('activeSeries')
        return { ...w, active: {
          id: crypto.randomUUID(),
          version: 1,
          created: new Date().toISOString(),
          config: structuredClone(config),
          events: [],
        } }
      })
    )
      location.hash = '/league/match'
  }
  return (
    <>
      {!compact && <div className="league-hero" style={{ backgroundImage: `url(${rift})` }}>
        <div>
          <small>{t('titles.lol')}</small>
          <h1>{full ? t('champ.tournament') : text('setup')}</h1>
          <p>{full ? t('champ.tournamentIntro') : text('setupHelp')}</p>
        </div>
      </div>}
      {compact && <h2 className="league-quick-title">{text('setup')}</h2>}
      <section className="league-panel">
        <div className="league-heading">
          <h2>{text('entrants')}</h2>
          <button
            onClick={() => patch({ teams: { A: c.teams.B, B: c.teams.A } })}
          >
            {t('cs.swap')}
          </button>
        </div>
        <div className="league-pair">
          {slots.map((slot) => (
            <fieldset key={slot}>
              <legend>{t('cs.team' + slot)}</legend>
              <div className="league-name">
                <Emblem team={c.teams[slot]} slot={slot} />
                <label>
                  {t('name')}
                  <input
                    maxLength={48}
                    value={c.teams[slot].name}
                    onChange={(e) => team(slot, { name: e.target.value })}
                  />
                </label>
              </div>
              <TeamProfiles
                game="league"
                slot={slot}
                team={c.teams[slot]}
                choose={(value) =>
                  team(slot, {
                    ...value,
                    logo: value.logo,
                    profileId: value.profileId,
                    tag: value.tag,
                  })
                }
              />
              <details>
                <summary>{text('identity')}</summary>
                <label>
                  {t('cs.tag')}
                  <input
                    maxLength={8}
                    value={c.teams[slot].tag ?? ''}
                    onChange={(e) => team(slot, { tag: e.target.value })}
                  />
                </label>
                <label>
                  {t('cs.color')}
                  <input
                    type="color"
                    value={c.teams[slot].color}
                    onChange={(e) => team(slot, { color: e.target.value })}
                  />
                </label>
                <FileInput
                  label={t('cs.logo')}
                  onImage={(logo) => team(slot, { logo })}
                />
                <label>
                  {t('cs.emblem')}
                  <select
                    value={
                      c.teams[slot].emblem ??
                      (slot === 'A' ? 'falcon' : 'spire')
                    }
                    onChange={(e) =>
                      team(slot, {
                        emblem: e.target.value as TeamIdentity['emblem'],
                        logo: undefined,
                        profileId: undefined,
                      })
                    }
                  >
                    {c.teams[slot].profileId &&
                      c.teams[slot].emblem &&
                      !['falcon', 'spire', 'wolf', 'delta'].includes(
                        c.teams[slot].emblem,
                      ) && (
                        <option value={c.teams[slot].emblem}>
                          {t('identity.profileEmblem')}
                        </option>
                      )}
                    {['falcon', 'spire', 'wolf', 'delta'].map((m) => (
                      <option key={m} value={m}>
                        {t('cs.' + m)}
                      </option>
                    ))}
                  </select>
                </label>
                {c.teams[slot].logo && (
                  <button onClick={() => team(slot, { logo: undefined })}>
                    {t('cs.removeLogo')}
                  </button>
                )}
                <label>
                  {t('cs.profiles')}
                  <select
                    value=""
                    onChange={(e) => {
                      const p = profiles[Number(e.target.value)]
                      if (p) patch({ teams: { ...c.teams, [slot]: { ...p } } })
                    }}
                  >
                    <option value="" disabled>
                      {t('cs.loadProfile')}
                    </option>
                    {profiles.map((p, i) => (
                      <option key={i} value={i}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  disabled={!c.teams[slot].name.trim()}
                  onClick={() => {
                    const p = c.teams[slot]
                    if (
                      change((w) => ({
                        ...w,
                        profiles: [
                          ...w.profiles.filter(
                            (row) =>
                              row.name.toLowerCase() !== p.name.toLowerCase(),
                          ),
                          { ...p },
                        ],
                      }))
                    )
                      setMessage('saved')
                  }}
                >
                  {t('cs.saveProfile')}
                </button>
                {w.profiles.some((p) => p.name === c.teams[slot].name) && (
                  <button
                    onClick={() => {
                      const name = c.teams[slot].name
                      if (
                        window.confirm(t('cs.deleteProfileConfirm', { name }))
                      )
                        change((w) => ({
                          ...w,
                          profiles: w.profiles.filter((p) => p.name !== name),
                        }))
                    }}
                  >
                    {t('cs.deleteProfile')}
                  </button>
                )}
              </details>
              {c.opening === 'seed' && (
                <label>
                  {t('cs.seed')}
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={c.teams[slot].seed ?? ''}
                    onChange={(e) =>
                      team(slot, {
                        seed: e.target.value
                          ? Math.max(
                              1,
                              Math.min(
                                9999,
                                Math.trunc(Number(e.target.value)),
                              ),
                            )
                          : null,
                      })
                    }
                  />
                </label>
              )}
            </fieldset>
          ))}
        </div>
      </section>
      <section className="league-panel">
        <h2>{text('seriesRules')}</h2>
        <div className="league-fields">
          <label>
            {text('preset')}
            <select
              value={c.preset}
              onChange={(e) =>
                patch(setPreset(c, e.target.value as Config['preset']))
              }
            >
              {presetIds.map((p) => (
                <option key={p} value={p}>
                  {text(p)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('cs.format')}
            <select
              disabled={c.preset !== 'custom'}
              value={c.format}
              onChange={(e) =>
                patch({ format: e.target.value as Config['format'] })
              }
            >
              {formats.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          {c.preset === 'custom' ? (
            <>
              {(
                [
                  'opening',
                  'priority',
                  ...(c.format === 'BO1' ? [] : ['next']),
                ] as const
              ).map((k) => {
                const key = k as 'opening' | 'priority' | 'next'
                const options =
                  key === 'opening'
                    ? ['organizer', 'coin', 'seed']
                    : key === 'priority'
                      ? ['independent', 'coupled']
                      : ['organizer', 'loser', 'winner']
                return (
                  <label key={key}>
                    {text(key)}
                    <select
                      value={c[key]}
                      onChange={(e) => patch({ [key]: e.target.value })}
                    >
                      {options.map((o) => (
                        <option key={o} value={o}>
                          {text(o)}
                        </option>
                      ))}
                    </select>
                  </label>
                )
              })}
            </>
          ) : (
            <p className="league-rule-note">
              {text(
                c.preset === 'worlds-2026-sf-final-v1'
                  ? 'worldsHelp'
                  : 'lecHelp',
              )}{' '}
              <a href={evidence[c.preset].url}>{text('rulebook')}</a>
            </p>
          )}
        </div>
      </section>
      {full && <>
        <Suspense fallback={<p role="status">{t('champ.loading')}</p>}>
          <DraftOptions rules={rules} policy={policy} patch={(drafting) => patch({ drafting })} />
        </Suspense>
        <section className="league-panel">
          <h2>{t('champ.branding')}</h2>
          <div className="league-fields">
            {(['tournamentName', 'matchName', 'stage', 'organizer'] as const).map((field) => <label key={field}>
              {t('cs.' + field)}<input value={c[field] ?? ''} maxLength={80} onChange={(e) => patch({ [field]: e.target.value })} />
            </label>)}
          </div>
          <FileInput label={t('champ.tournamentLogo')} onImage={(tournamentLogo) => patch({ tournamentLogo })} />
          {c.tournamentLogo && <button onClick={() => patch({ tournamentLogo: undefined })}>{t('cs.removeLogo')}</button>}
          <label className="champ-check"><input type="checkbox" checked={c.muted ?? false}
            onChange={(event) => patch({ muted: event.target.checked })} />{t('champ.mute')}</label>
        </section>
      </>}
      {message && (
        <p role={message === 'saved' ? 'status' : 'alert'}>{t('league.' + message, { defaultValue: t('champ.' + message, { defaultValue: t('champ.storageIssue') }) })}</p>
      )}
      <button className="action" onClick={start}>
        {full ? t('champ.startDraftSeries') : text('start')}
      </button>
    </>
  )
}
