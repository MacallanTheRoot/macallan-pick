import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Volume2 } from 'lucide-react'
import type { Game } from '../routes'
import { playSound } from '../features/preferences/audio'
import { updatePreferences, usePreferences } from '../features/preferences/preferences'
import { KeyboardHelp } from './KeyboardHelp'
import { CoinDesignField } from './CoinDesignField'
import { DurationField } from '../features/cs2/Timing'

export default function Preferences({ game, onClose }: { game?: Game; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const prefs = usePreferences()
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => { dialog.current?.showModal() }, [])
  const help = useRef<HTMLDialogElement>(null)
  const [saved, setSaved] = useState(true)
  function update(patch: Parameters<typeof updatePreferences>[0]) {
    setSaved(updatePreferences(patch))
  }
  return <>
    <dialog className="preferences-dialog" ref={dialog} aria-label={t('preferences.title')} onClose={onClose}>
      <h2>{t('preferences.title')}</h2>
      <fieldset>
        <legend>{t('preferences.audio')}</legend>
        <label className="check-setting">
          <input type="checkbox" checked={prefs.sound} onChange={(event) => update({ sound: event.target.checked })} />
          {t('preferences.sound')}
        </label>
        <label>
          {t('preferences.volume')} · {Math.round(prefs.volume * 100)}%
          <input type="range" min={0} max={100} value={Math.round(prefs.volume * 100)}
            onChange={(event) => update({ volume: event.target.valueAsNumber / 100 })} />
        </label>
        <label className="check-setting">
          <input type="checkbox" checked={prefs.warning} onChange={(event) => update({ warning: event.target.checked })} />
          {t('preferences.warning')}
        </label>
        <button type="button" disabled={!prefs.sound || prefs.volume === 0}
          onClick={() => playSound(game ?? 'cs2', 'preview', { gesture: true })}>
          <Volume2 size={16} />{t('preferences.preview')}
        </button>
      </fieldset>
      <fieldset>
        <legend>{t('preferences.defaults')}</legend>
        <label>
          {t('language')}
          <select value={i18n.language} onChange={(event) => void i18n.changeLanguage(event.target.value)}>
            <option value="en">English</option><option value="tr">Türkçe</option>
          </select>
        </label>
        <label>
          {t('preferences.motion')}
          <select value={prefs.motion} onChange={(event) => update({ motion: event.target.value === 'reduced' ? 'reduced' : 'system' })}>
            <option value="system">{t('preferences.motionSystem')}</option>
            <option value="reduced">{t('preferences.motionReduced')}</option>
          </select>
        </label>
        <DurationField label={t('preferences.timer')} value={prefs.timer} onChange={(timer) => update({ timer })} />
        <label>{t('preferences.coinPresentation')}
          <select value={prefs.coinPresentation} onChange={(event) => update({
            coinPresentation: event.target.value === 'lightweight' ? 'lightweight' : '3d',
          })}>
            <option value="3d">{t('preferences.coin3d')}</option>
            <option value="lightweight">{t('preferences.coinLightweight')}</option>
          </select>
        </label>
        <CoinDesignField label={t('preferences.coin')} value={prefs.coin} onChange={(coin) => update({ coin })} />
      </fieldset>
      {!saved && <p role="alert">{t('cs.storageUnavailable')}</p>}
      <div className="tools">
        <button className="quiet" onClick={() => help.current?.showModal()}>{t('preferences.shortcuts')}</button>
        <form method="dialog"><button>{t('cs.done')}</button></form>
      </div>
    </dialog>
    <KeyboardHelp dialogRef={help} />
  </>
}
