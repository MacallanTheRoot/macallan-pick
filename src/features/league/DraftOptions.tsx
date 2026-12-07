import { useState } from 'react'
import { catalogVersions, type DraftRules } from '../games/league/draft'
import { DurationField } from '../cs2/Timing'
import { ChampionGrid, useChampionText } from './ChampionGrid'
import { useCatalog } from './champions'

export default function DraftOptions({ rules, policy, patch }: {
  rules: DraftRules; policy: 'custom' | 'lec' | 'worlds'; patch: (value: DraftRules) => void
}) {
  const { t } = useChampionText()
  const [open, setOpen] = useState(false)
  const state = useCatalog(rules.patch)
  return <section className="league-panel champ-setup">
    <h2>{t('draftOptions')}</h2>
    <div className="league-fields">
      <label>{t('draftMode')}<select disabled={policy === 'lec'} value={rules.mode} onChange={(e) => patch({
        ...rules, mode: e.target.value as DraftRules['mode'], carryBans: undefined,
      })}>
        <option value="standard">{t('standard')}</option>
        <option value="fearless">{t('fearless')}</option>
        <option value="custom">{t('custom')}</option>
      </select></label>
      <label>{t('dataPatch')}<select disabled={policy === 'worlds'} value={rules.patch}
        onChange={(e) => patch({ ...rules, patch: e.target.value, disabled: [] })}>
        {catalogVersions.map((version) => <option key={version}>{version}</option>)}
      </select></label>
    </div>
    {policy === 'worlds' && <p>{t('worldsMode')}</p>}
    {rules.mode === 'custom' && <label className="champ-check"><input type="checkbox" checked={rules.carryBans ?? false}
      onChange={(e) => patch({ ...rules, carryBans: e.target.checked })} />{t('carryBans')}</label>}
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{t('eligibility', { count: rules.disabled.length })}</summary>
      <p>{t('disableHelp')}</p>
      {open && (state?.catalog ? <ChampionGrid key={rules.patch} catalog={state.catalog}
        status={(id) => rules.disabled.includes(id) ? 'disabled' : 'available'}
        select={(id) => patch({ ...rules, disabled: rules.disabled.includes(id)
          ? rules.disabled.filter((entry) => entry !== id) : [...rules.disabled, id] })} label={t('disabled')} />
        : <p role={state?.error ? 'alert' : 'status'}>{t(state?.error ? 'catalogUnavailable' : 'loading')}</p>)}
    </details>
    <details><summary>{t('timer')}</summary>
      <DurationField label={t('timer')} value={rules.timer} onChange={(timer) => patch({ ...rules, timer })} />
    </details>
  </section>
}
