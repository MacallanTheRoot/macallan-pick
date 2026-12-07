import { CoinDesignField } from '../../components/CoinDesignField'
import { usePreferences } from '../preferences/preferences'
import { TimingSetup } from './Timing'
import { TeamProfiles } from '../../components/TeamProfiles'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  ArrowLeftRight,
  SlidersHorizontal,
  Check,
} from 'lucide-react'
import { Input } from '../../components/ui/input'
import { activeDuty, allMaps, queueMaps } from '../games/cs2'
import { sequence, type Slot } from '../veto/series'
import { useWorkspace } from './state'
import { teamEmblem, type Config, type TeamInfo } from './match'
import { Emblem, FileInput, Sequence } from './UI'
import { Journey, PoolAdvice, useDraftActions } from './Journey'
export function TeamSetup() {
  const { t } = useTranslation(),
    { w, patch, start, issue } = useDraftActions(),
    change = useWorkspace((s) => s.change),
    d = w.draft
  const defaultTimer = usePreferences((s) => s.timer), defaultCoin = usePreferences((s) => s.coin)
  const [attempted, attempt] = useState(false),
    advanced = useRef<HTMLDetailsElement>(null)
  const maps = allMaps(w.custom).filter((m) => d.pool.includes(m.id))
  const isActive =
    d.pool.length === activeDuty.length &&
    activeDuty.every((id) => d.pool.includes(id))
  function updateTeam(slot: Slot, part: Partial<TeamInfo>) {
    change((w) => ({
      ...w,
      draftStarted: true,
      draft: {
        ...w.draft,
        teams: {
          ...w.draft.teams,
          [slot]: { ...w.draft.teams[slot], ...part },
        },
      },
    }))
  }
  const [storedProfile, setStoredProfile] = useState('')
  function saveProfile(s: Slot) {
    const team = {
      ...d.teams[s],
      name: d.teams[s].name.trim(),
      emblem: teamEmblem(d.teams[s], s),
    }
    if (!team.name) return
    if (
      change((w) => ({
        ...w,
        profiles: [
          ...(w.profiles ?? []).filter(
            (p) => p.name.toLowerCase() !== team.name.toLowerCase(),
          ),
          team,
        ],
      }))
    )
      setStoredProfile(team.name)
  }
  function proceed(quick: boolean) {
    attempt(true)
    if (issue === 'invalid') {
      const slot = d.teams.A.name.trim() ? 'B' : 'A'
      document.getElementById('team-' + slot)?.focus()
      return
    }
    if (issue === 'badSeed') {
      if (advanced.current) advanced.current.open = true
      document.getElementById('seed-A')?.focus()
      return
    }
    if (!quick) {
      location.hash = '/cs2/setup/pool'
      return
    }
    if (issue) {
      document.getElementById('pool-preview')?.focus()
      return
    }
    start()
  }
  let plan
  try {
    plan = sequence(d, d.pool.length)
  } catch {
    /* The pool preview explains incompatible rules. */
  }
  return (
    <div className="studio draft-desk">
      <Journey stage="teams" />
      <div className="page-title">
        <div>
          <p className="kicker">{t('ux.draft')}</p>
          <h1>{t('ux.teamFormat')}</h1>
          <p>{t('ux.setupLead')}</p>
        </div>
      </div>
      <div className="draft-layout">
        <section className="draft-form">
          <div className="team-section-head">
            <h2>{t('teams')}</h2>
            <button
              className="text-control"
              onClick={() =>
                patch({
                  teams: {
                    A: { ...d.teams.B, emblem: teamEmblem(d.teams.B, 'B') },
                    B: { ...d.teams.A, emblem: teamEmblem(d.teams.A, 'A') },
                  },
                })
              }
            >
              <ArrowLeftRight size={15} />
              {t('cs.swap')}
            </button>
          </div>
          <div className="duo">
            {(['A', 'B'] as const).map((s) => (
              <section
                key={s}
                className="team-box"
                style={{ borderTopColor: d.teams[s].color }}
              >
                <div className="team-head">
                  <Emblem team={d.teams[s]} slot={s} />
                  <label htmlFor={'team-' + s}>{t('ux.team' + s)}</label>
                </div>
                <textarea
                  className="team-name-field"
                  rows={d.teams[s].name.length > 20 ? 3 : 1}
                  id={'team-' + s}
                  aria-label={t('cs.team' + s) + ' · ' + t('cs.teamName')}
                  aria-invalid={attempted && issue === 'invalid'}
                  aria-describedby={
                    attempted && issue === 'invalid' ? 'team-error' : undefined
                  }
                  value={d.teams[s].name}
                  placeholder={t('cs.teamName')}
                  maxLength={48}
                  onChange={(e) => updateTeam(s, { name: e.target.value.replace(/[\r\n]+/g, ' ') })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault()
                  }}
                />
                <TeamProfiles
                  game="cs2"
                  slot={s}
                  team={d.teams[s]}
                  choose={(value) =>
                    updateTeam(s, {
                      ...value,
                      logo: value.logo,
                      profileId: value.profileId,
                      tag: value.tag,
                    })
                  }
                />
              </section>
            ))}
          </div>
          <p className="team-guide">{t('cs.roleHelp')}</p>
          {attempted && issue === 'invalid' && (
            <p className="advice" id="team-error" role="alert">
              {t('cs.invalid')}
            </p>
          )}
          <fieldset className="format-picker">
            <legend>{t('cs.format')}</legend>
            <div>
              {(['BO1', 'BO3', 'BO5'] as const).map((f) => (
                <label key={f}>
                  <input
                    type="radio"
                    name="format"
                    value={f}
                    checked={d.format === f}
                    onChange={() => patch({ format: f })}
                  />
                  <strong>{f}</strong>
                  <span>{t('ux.' + f)}</span>
                  {d.format === f && <Check size={15} />}
                </label>
              ))}
            </div>
          </fieldset>
          {attempted && issue && !['badSeed', 'invalid'].includes(issue) && (
            <p role="alert">{t('cs.' + issue)}</p>
          )}
          <label className="order-select">
            {t('cs.startOrder')}
            <select
              value={d.method}
              onChange={(e) =>
                patch({ method: e.target.value as Config['method'] })
              }
            >
              {['coin', 'manual', 'seed'].map((id) => (
                <option key={id} value={id}>
                  {t('cs.method_' + id)}
                </option>
              ))}
            </select>
          </label>
          <p>
            {t(
              d.method === 'coin' &&
                d.preset === 'custom' &&
                d.coinRule === 'direct'
                ? 'cs.direct'
                : 'ux.' + d.method + 'Help',
            )}
          </p>
          <details ref={advanced} className="advanced">
            <summary>
              <SlidersHorizontal size={16} />
              {t('ux.advanced')}
            </summary>
            <div className="advanced-body">
              <div className="duo">
                {(['tournamentName', 'matchName', 'stage', 'organizer'] as const).map((key) => (
                  <label key={key}>
                    {t('cs.' + key)}
                    <Input
                      maxLength={80}
                      value={d[key] ?? ''}
                      onChange={(e) => patch({ [key]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              <div className="tools tournament-logo-upload">
                {d.tournamentLogo && <img src={d.tournamentLogo} alt="" />}
                <FileInput label={t('cs.tournamentLogo')} onImage={(tournamentLogo) => patch({ tournamentLogo })} />
                {d.tournamentLogo && <button className="quiet" onClick={() => patch({ tournamentLogo: undefined })}>{t('cs.removeTournamentLogo')}</button>}
              </div>
              <div className="duo">
                {(['A', 'B'] as const).map((s) => (
                  <section key={s}>
                    <div className="identity-preview">
                      <Emblem team={d.teams[s]} slot={s} />
                      <h3>{d.teams[s].name || t('ux.team' + s)}</h3>
                    </div>
                    <label>
                      {t('cs.tag')}
                      <Input
                        maxLength={8}
                        value={d.teams[s].tag ?? ''}
                        onChange={(e) => updateTeam(s, { tag: e.target.value })}
                      />
                    </label>
                    <label>
                      {t('cs.emblem')}
                      <select
                        value={teamEmblem(d.teams[s], s)}
                        onChange={(e) =>
                          updateTeam(s, {
                            emblem: e.target.value as TeamInfo['emblem'],
                            logo: undefined,
                            profileId: undefined,
                          })
                        }
                      >
                        {d.teams[s].profileId &&
                          d.teams[s].emblem &&
                          !['falcon', 'spire', 'wolf', 'delta'].includes(
                            d.teams[s].emblem,
                          ) && (
                            <option value={d.teams[s].emblem}>
                              {t('identity.profileEmblem')}
                            </option>
                          )}
                        {['falcon', 'spire', 'wolf', 'delta'].map((v) => (
                          <option key={v} value={v}>
                            {t('cs.' + v)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {d.teams[s].logo && (
                      <button
                        onClick={() => updateTeam(s, { logo: undefined })}
                      >
                        {t('cs.removeLogo')}
                      </button>
                    )}
                    <div className="team-inputs">
                      <label>
                        {t('cs.seed')}
                        <Input
                          id={'seed-' + s}
                          type="number"
                          min={1}
                          max={9999}
                          value={d.teams[s].seed ?? ''}
                          onChange={(e) =>
                            updateTeam(s, {
                              seed: e.target.value
                                ? Math.min(
                                    9999,
                                    Math.max(
                                      1,
                                      Math.trunc(Number(e.target.value)),
                                    ),
                                  )
                                : null,
                            })
                          }
                        />
                      </label>
                      <label>
                        {t('cs.color')}
                        <input
                          type="color"
                          value={d.teams[s].color}
                          onChange={(e) =>
                            updateTeam(s, { color: e.target.value })
                          }
                        />
                      </label>
                      <FileInput
                        label={t('cs.logo')}
                        onImage={(logo) => updateTeam(s, { logo })}
                      />
                    </div>
                    <label>
                      {t('cs.profiles')}
                      <select
                        value=""
                        onChange={(e) => {
                          const profile = w.profiles?.[Number(e.target.value)]
                          if (profile)
                            updateTeam(s, {
                              ...profile,
                              logo: profile.logo,
                              tag: profile.tag,
                              profileId: profile.profileId,
                              emblem: profile.emblem,
                            })
                        }}
                      >
                        <option value="">{t('cs.loadProfile')}</option>
                        {w.profiles?.map((p, i) => (
                          <option key={i} value={i}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      disabled={!d.teams[s].name.trim()}
                      onClick={() => saveProfile(s)}
                    >
                      {t('cs.saveProfile')}
                    </button>
                  </section>
                ))}
              </div>
              {storedProfile && (
                <p role="status">
                  {t('cs.profileSaved', { name: storedProfile })}
                </p>
              )}
              {attempted && issue === 'badSeed' && (
                <p role="alert">{t('cs.badSeed')}</p>
              )}
              <div className="formgrid">
                <label>
                  {t('cs.preset')}
                  <select
                    value={d.preset}
                    onChange={(e) =>
                      patch({ preset: e.target.value as Config['preset'] })
                    }
                  >
                    <option value="major">{t('cs.major')}</option>
                    <option value="custom">{t('cs.custom')}</option>
                  </select>
                </label>
                <label>
                  {t('cs.sessionMode')}
                  <select
                    value={d.mode}
                    onChange={(e) => {
                      const mode = e.target.value as Config['mode']
                      patch(
                        mode === 'wingman'
                          ? {
                              mode,
                              preset: 'custom',
                              pool: queueMaps('wingman').map((m) => m.id),
                            }
                          : { mode },
                      )
                    }}
                  >
                    <option value="standard">{t('cs.standard')}</option>
                    <option value="wingman">{t('cs.wingman')} 2v2</option>
                    <option value="mapOnly">{t('cs.mapOnly')}</option>
                  </select>
                </label>
                {d.preset === 'custom' && d.method === 'coin' && (
                  <label>
                    {t('cs.tossPolicy')}
                    <select
                      value={d.coinRule ?? 'roles'}
                      onChange={(e) =>
                        patch({
                          coinRule: e.target.value as Config['coinRule'],
                        })
                      }
                    >
                      <option value="roles">{t('cs.roleChoice')}</option>
                      <option value="direct">{t('cs.direct')}</option>
                    </select>
                  </label>
                )}
                {d.preset === 'custom' && d.mode !== 'mapOnly' && (
                  <label>
                    {t('cs.deciderRule')}
                    <select
                      value={d.deciderSide}
                      onChange={(e) =>
                        patch({
                          deciderSide: e.target.value as Config['deciderSide'],
                        })
                      }
                    >
                      {['A', 'B', 'knife'].map((id) => (
                        <option key={id} value={id}>
                          {t('cs.' + (id === 'knife' ? id : 'role' + id))}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              {d.method === 'coin' && <CoinDesignField label={t('cs.coinAppearance')} value={d.coinDesign ?? defaultCoin}
                onChange={(coinDesign) => patch({ coinDesign })} />}
              <TimingSetup timing={d.timing ?? { ban: defaultTimer, pick: defaultTimer, side: defaultTimer }} onChange={(timing) => patch({ timing })} />
              <label className="check-setting mute-match">
                <input type="checkbox" checked={d.muted ?? false} onChange={(e) => patch({ muted: e.target.checked })} />
                {t('cs.muteMatch')}
              </label>
              <p>
                {t(d.preset === 'major' ? 'cs.majorHelp' : 'cs.customHelp')}
              </p>
              {plan && (
                <Sequence
                  plan={plan}
                  knife={
                    d.preset === 'custom' &&
                    d.mode !== 'mapOnly' &&
                    d.deciderSide === 'knife'
                  }
                />
              )}
            </div>
          </details>
        </section>
        <aside className="pool-preview" id="pool-preview" tabIndex={-1}>
          <div className="preview-photo">
            {maps.find((m) => m.image) && (
              <img src={maps.find((m) => m.image)?.image} alt="" />
            )}
          </div>
          <div>
            <p className="kicker">{t('cs.selectedPool')}</p>
            <h2>
              {t(isActive ? 'cs.active' : 'cs.custom')}{' '}
              <small>{t('cs.selectedCount', { n: maps.length })}</small>
            </h2>
            <p>{maps.map((m) => m.name).join(' · ') || t('cs.empty')}</p>
            <a href="#/cs2/setup/pool">{t('cs.editPool')} →</a>
            <PoolAdvice />
          </div>
        </aside>
      </div>
      <div className="journey-actions">
        <button className="text-control" onClick={() => proceed(true)}>
          {t('ux.quickStart')}
        </button>
        <button className="action" onClick={() => proceed(false)}>
          {t('ux.choosePool')}
          <ArrowRight size={16} />
        </button>
      </div>
    </div>
  )
}
