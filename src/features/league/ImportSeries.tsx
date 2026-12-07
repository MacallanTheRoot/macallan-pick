import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { replay } from '../games/league/series'
import { importSeries } from './exchange'
import { useLeague } from './store'

export default function ImportSeries() {
  const { t } = useTranslation(undefined, { keyPrefix: 'champ' })
  const { change } = useLeague()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function process(file: File) {
    setBusy(true)
    setError('')
    try {
      const series = await importSeries(file)
      const complete = Boolean(replay(series.config, series.events).champion)
      if (change((w) => {
        if (w.active?.id === series.id || w.archive.some((row) => row.id === series.id)) throw Error('duplicateSeries')
        if (complete) return { ...w, archive: [series, ...w.archive] }
        if (w.active) throw Error('activeSeries')
        return { ...w, active: series }
      })) location.hash = complete ? '/league/result/' + series.id : '/league/match'
    } catch { setError('invalidImport') } finally { setBusy(false) }
  }
  return <div className="league-import">
    <label>{t('import')}
      <input ref={input} type="file" accept=".json,application/json" disabled={busy}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file) void process(file)
        }} />
    </label>
    {error && <p role="alert">{t(error)}</p>}
  </div>
}
