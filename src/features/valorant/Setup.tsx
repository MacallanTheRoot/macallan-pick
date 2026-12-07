import { useRef, useState } from 'react'
import { Settings2, ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { TeamProfiles } from '../../components/TeamProfiles'
import { Emblem, FileInput } from '../cs2/UI'
import { TimingSetup } from '../cs2/Timing'
import { usePreferences } from '../preferences/preferences'
import { competitivePool, eventPools, premierStage, standardPool } from '../games/valorant/catalog'
import { allowedMethods, createMatch, type Config } from '../games/valorant/match'
import { getPreset, mapSchema, ruleIds, sequence, slots, type MapEntry, type Rules } from '../games/valorant/series'
import { formats } from '../games/rules'
import type { Slot } from '../veto/series'
import { activate, useValorant } from './store'
import { go, MapPhoto, root, Sequence, Title, useValText } from './ui'
import { matchPath } from './paths'

function PoolEditor({ config, update }: { config: Config; update: (rules: Partial<Rules>) => void }) {
  const { t } = useValText()
  const { w, change } = useValorant()
  const pools = useRef<HTMLDialogElement>(null)
  const [name, setName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const { rules } = config
  const official = getPreset(rules.preset)
  const selected = new Set(rules.pool.map(({ id }) => id))
  const candidates = [...standardPool.maps, ...rules.pool.filter(({ id }) => id.startsWith('local-'))]
  function choose(map: MapEntry) {
    setSaved(false)
    update({ pool: selected.has(map.id) ? rules.pool.filter(({ id }) => id !== map.id) : [...rules.pool, map], openingBans: undefined })
  }
  function add() {
    const map = mapSchema.safeParse({ id: 'local-' + crypto.randomUUID(), name })
    if (!map.success || rules.pool.length >= 64 || candidates.some((row) => row.name.toLowerCase() === map.data.name.toLowerCase())) {
      setError('customMapError')
      return
    }
    choose(map.data)
    setName('')
    setError('')
  }
  function save() {
    const label = savedName.trim()
    if (!label || !rules.pool.length) { setError('poolNameError'); return }
    if (w.pools.some((pool) => pool.name === label) && !window.confirm(t('replacePool'))) return
    if (change((w) => ({ ...w, pools: [...w.pools.filter((p) => p.name !== label), { name: label, maps: rules.pool }] }))) {
      setError('')
      setSavedName('')
      setSaved(true)
    }
  }
  return <section className="val-panel val-pool-preview">
    <div className="val-section-head"><div><h2>{t('pool')}</h2><p>{t('mapCount', { count: rules.pool.length })}</p></div>
      {!official && <button type="button" className="val-button" onClick={() => pools.current?.showModal()}><Settings2 size={16} />{t('editPool')}</button>}
    </div>
    <div className="val-pool-strip">{rules.pool.slice(0, 3).map((map) => <div key={map.id}><MapPhoto map={map} small /><strong>{map.name}</strong></div>)}</div>
    <p className="val-pool-names">{rules.pool.map(({ name }) => name).join(' · ')}</p>
    {official && <a href={eventPools[official.event].sourceUrls[0]}>{t('rulebook')}</a>}
    <dialog ref={pools} className="val-pool-dialog" aria-label={t('editPool')}>
      <div className="val-section-head"><h2>{t('editPool')}</h2><button type="button" onClick={() => pools.current?.close()}>{t('done')}</button></div>
      <div className="val-actions">
        <label>{t('filter')}<select value="" onChange={(e) => {
          const base = { competitive: competitivePool, standard: standardPool, premier: premierStage, ...eventPools }
          const pool = base[e.target.value as keyof typeof base]
          if (pool) update({ pool: pool.maps, openingBans: undefined })
        }}>
          <option value="" disabled>{t('choosePool')}</option>
          {(['competitive', 'standard', 'premier', 'shanghai', 'gameChangers', 'naQualifier'] as const).map((key) =>
            <option key={key} value={key}>{t(key)}</option>)}
        </select></label>
        {w.favorites.length > 0 && <button type="button" onClick={() => update({
          pool: standardPool.maps.filter(({ id }) => w.favorites.includes(id)), openingBans: undefined,
        })}>{t('favorites')}</button>}
        <label>{t('savedPools')}<select value="" onChange={(e) => {
          const saved = w.pools[Number(e.target.value)]
          if (saved) update({ pool: saved.maps, openingBans: undefined })
        }}>
          <option value="" disabled>{t('choosePool')}</option>
          {w.pools.map((pool, index) => <option key={pool.name} value={index}>{pool.name}</option>)}
        </select></label>
      </div>
      <div className="val-pool-choices">
        {candidates.map((map) => <button type="button" key={map.id} aria-pressed={selected.has(map.id)}
          onClick={() => choose(map)}><MapPhoto map={map} small /><strong>{map.name}</strong></button>)}
      </div>
      <div className="val-inline-fields">
        <label>{t('customMap')}<input value={name} maxLength={64} onChange={(e) => setName(e.target.value)} /></label>
        <button type="button" onClick={add}>{t('addMap')}</button>
        <label>{t('poolName')}<input value={savedName} maxLength={48} onChange={(e) => setSavedName(e.target.value)} /></label>
        <button type="button" onClick={save}>{t('savePool')}</button>
      </div>
      {error && <p role="alert">{t('error.' + error)}</p>}
      {saved && <p role="status">{t('poolSaved')}</p>}
    </dialog>
  </section>
}
function Entrant({ config, slot, patch }: { config: Config; slot: Slot; patch: (config: Config) => void }) {
  const { t } = useValText()
  const { t: common } = useTranslation()
  const { w, change } = useValorant()
  const team = config.teams[slot]
  const [saved, setSaved] = useState(false)
  function update(values: Partial<typeof team>) {
    setSaved(false)
    const draft = useValorant.getState().w.draft
    patch({ ...draft, teams: { ...draft.teams, [slot]: { ...draft.teams[slot], ...values } } })
  }
  return <div className="val-entrant">
    <div className="val-entrant-name">
      <Emblem team={team} slot={slot} />
      <label>{t('entrant' + slot)}<input required maxLength={48} value={team.name} onChange={(e) => update({ name: e.target.value })} /></label>
    </div>
    <TeamProfiles game="valorant" team={team} slot={slot} saved={w.profiles} choose={(value) => update({ ...value, logo: value.logo, tag: value.tag, profileId: value.profileId })} />
    {config.method === 'seed' && <label>{t('seed' + slot)}
      <input type="number" min={1} max={9999} value={team.seed ?? ''} onChange={(e) => update({ seed: Number(e.target.value) || null })} />
    </label>}
    <details>
      <summary>{t('teamBranding')}</summary>
      <label>{t('shortName')}<input maxLength={8} value={team.tag ?? ''} onChange={(e) => update({ tag: e.target.value })} /></label>
      <FileInput label={t('logo' + slot)} onImage={(logo) => update({ logo })} />
      {team.logo && <button type="button" onClick={() => update({ logo: undefined })}>{common('cs.removeLogo')}</button>}
      <button type="button" disabled={!team.name.trim()} onClick={() => {
        if (w.profiles.some((item) => item.name === team.name) && !window.confirm(t('replaceProfile'))) return
        setSaved(change((w) => ({ ...w, profiles: [...w.profiles.filter((item) => item.name !== team.name), team] })))
      }}>{t('saveProfile')}</button>
      {saved && <p role="status">{t('profileSaved')}</p>}
    </details>
  </div>
}
export function Setup({ quick }: { quick: boolean }) {
  const { t } = useValText()
  const { t: common } = useTranslation()
  const { w, change, editable } = useValorant()
  const [error, setError] = useState('')
  const config = w.draft
  const { rules } = config
  const preset = getPreset(rules.preset)
  const preview = (() => { try { return sequence(rules) } catch { return [] } })()
  function patch(draft: Config) {
    setError('')
    change((w) => ({ ...w, draft, draftEdited: true }))
  }
  function update(values: Partial<Rules>) {
    patch({ ...config, rules: { ...rules, ...values } })
  }
  function choosePreset(value: Rules['preset']) {
    const entry = getPreset(value)
    const next = { ...config, rules: {
      ...rules, preset: value, openingBans: undefined, upper: undefined,
      ...(entry ? { format: entry.format, pool: eventPools[entry.event].maps } : {}),
    } }
    const methods = allowedMethods(next)
    patch({ ...next, method: methods.includes(config.method) ? config.method : methods[0] })
  }
  function start() {
    try {
      const { coin, timer } = usePreferences.getState()
      const timing = config.timing ?? { ban: timer, pick: timer, side: timer }
      const match = createMatch({ ...config, timing, coinDesign: coin }, Date.now(), crypto.randomUUID())
      if (change((w) => activate(w, match))) go(matchPath(match))
    } catch (e) { setError(e instanceof Error ? e.message : 'invalidMatch') }
  }
  return <section className="val-setup">
    <Title title={t(quick ? 'quick' : 'tournament')}>
      <a className="val-button" href={root + (quick ? '/setup' : '/quick')}>{t(quick ? 'tournament' : 'quick')}</a>
    </Title>
    <form onSubmit={(e) => { e.preventDefault(); start() }}>
      <fieldset className="val-form" disabled={!editable}>
        <legend className="sr-only">{t('setupOptions')}</legend>
        <div className="val-entrants">{slots.map((slot) => <Entrant key={slot} config={config} slot={slot} patch={patch} />)}</div>
        <div className="val-setup-grid">
          <div className="val-panel val-setup-controls">
            <label>{t('preset')}<select value={rules.preset} onChange={(e) => choosePreset(e.target.value as Rules['preset'])}>
              <option value="custom">{t('custom')}</option>
              {(['shanghai', 'gameChangers', 'naQualifier'] as const).map((event) => <optgroup key={event} label={t(event)}>
                {ruleIds.filter((id) => getPreset(id)?.event === event).map((id) =>
                  <option key={id} value={id}>{t('presetName.' + id)}</option>)}
              </optgroup>)}
            </select></label>
            <label>{t('format')}<select value={rules.format} disabled={!!preset}
              onChange={(e) => update({ format: e.target.value as Rules['format'], openingBans: undefined })}>
              {formats.map((format) => <option key={format}>{format}</option>)}
            </select></label>
            {preset?.priority === 'upper' ? <label>{t('upper')}<select required
              value={rules.upper ?? ''} onChange={(e) => update({ upper: e.target.value as Slot })}>
              <option value="" disabled>{t('chooseEntrant')}</option>
              {slots.map((slot) => <option key={slot} value={slot}>{config.teams[slot].name}</option>)}
            </select></label> : <>
              <label>{t(preset ? 'priority' : 'startOrder')}<select value={config.method}
                onChange={(e) => patch({ ...config, method: e.target.value as Config['method'] })}>
                {allowedMethods(config).map((method) => <option key={method} value={method}>{t(method)}</option>)}
              </select></label>
              {config.method === 'manual' && <label>{t('firstTeam')}<select value={config.manual}
                onChange={(e) => patch({ ...config, manual: e.target.value as Slot })}>
                {slots.map((slot) => <option key={slot} value={slot}>{config.teams[slot].name}</option>)}
              </select></label>}
            </>}
            {preset && <p>{t(preset.directCoin && config.method === 'coin' ? 'directCoin' : 'priorityHelp')}</p>}
          </div>
          <PoolEditor config={config} update={update} />
        </div>
        {!preset && <details className="val-panel">
          <summary>{t('customRules')}</summary>
          <div className="val-fields">
            {rules.format !== 'BO1' && <>
              <label>{t('openingBans')}<input type="number" min={0} max={Math.max(0, rules.pool.length - Number(rules.format.slice(-1)))}
                value={rules.openingBans ?? Math.min(2, Math.max(0, rules.pool.length - Number(rules.format.slice(-1))))}
                onChange={(e) => update({ openingBans: Number(e.target.value) })} /></label>
              <label>{t('pickFirst')}<select value={rules.pickFirst} onChange={(e) => update({ pickFirst: e.target.value as Slot })}>
                {slots.map((slot) => <option key={slot} value={slot}>{t('role' + slot)}</option>)}
              </select></label>
              <label>{t('pickSide')}<select value={rules.pickSide} onChange={(e) => update({ pickSide: e.target.value as Rules['pickSide'] })}>
                <option value="opponent">{t('opponent')}</option><option value="picker">{t('picker')}</option>
              </select></label>
            </>}
            <label>{t('deciderSide')}<select value={rules.deciderSide} onChange={(e) => update({ deciderSide: e.target.value as Slot })}>
              {slots.map((slot) => <option key={slot} value={slot}>{t('role' + slot)}</option>)}
            </select></label>
          </div>
        </details>}
        {!quick && <div className="val-panel">
          <div className="val-fields">
            {(['tournamentName', 'matchName', 'stage', 'organizer'] as const).map((field) => <label key={field}>
              {common('cs.' + field)}<input value={config[field] ?? ''} maxLength={80}
                onChange={(e) => patch({ ...config, [field]: e.target.value })} />
            </label>)}
          </div>
          <FileInput label={t('tournamentLogo')} onImage={(tournamentLogo) => patch({ ...useValorant.getState().w.draft, tournamentLogo })} />
          {config.tournamentLogo && <button type="button" onClick={() => patch({ ...config, tournamentLogo: undefined })}>{common('cs.removeLogo')}</button>}
          <TimingSetup timing={config.timing} onChange={(timing) => patch({ ...config, timing })} />
          <label className="val-check"><input type="checkbox" checked={config.muted ?? false}
            onChange={(e) => patch({ ...config, muted: e.target.checked })} />{t('muteMatch')}</label>
        </div>}
        <section className="val-panel">
          <h2>{t('sequence')}</h2>
          {preview.length ? <Sequence steps={preview} upper={preset?.doubleBan && rules.upper ? config.teams[rules.upper].name : undefined} />
            : <p>{t(rules.pool.length < Number(rules.format.slice(-1)) ? 'error.poolSmall' : 'sequencePending')}</p>}
        </section>
        {error && <p role="alert">{t('error.' + error, { defaultValue: t('error.invalidMatch') })}</p>}
        {w.active && <p><a href={root + '/match'}>{t('resume')}</a></p>}
        <button className="val-primary" disabled={!preview.length} type="submit">
          {t(config.method === 'coin' ? 'goCoin' : 'start')} <ArrowRight size={16} />
        </button>
      </fieldset>
    </form>
  </section>
}
