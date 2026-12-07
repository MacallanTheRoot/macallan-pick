import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { read, write } from '../../persistence/local'
import type { CoinFace } from './random'

const positiveCount = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const schema = z.object({
  enabled: z.boolean(),
  a: positiveCount,
  b: positiveCount,
  streak: positiveCount,
  recent: z.array(z.enum(['heads', 'tails'])).max(12),
})
type History = z.infer<typeof schema>
const empty: History = { enabled: false, a: 0, b: 0, streak: 0, recent: [] }

function load(key: string) {
  try {
    return schema.safeParse(JSON.parse(read(key) ?? '')).data ?? empty
  } catch {
    return empty
  }
}
export function useCoinHistory(game: 'cs2' | 'valorant') {
  const key = 'standaloneCoin.' + game + '.v1'
  const [saved, setSaved] = useState(() => load(key))
  const [storeError, setStoreError] = useState(false)
  function save(next: History) {
    if (!write(key, JSON.stringify(next))) {
      setStoreError(true)
      return
    }
    setStoreError(false)
    setSaved(next)
  }
  function record(face: CoinFace) {
    // Read the latest optional history in case another standalone tab changed it.
    const now = load(key)
    if (!now.enabled) return
    save({
      ...now,
      a: now.a + Number(face === 'heads'),
      b: now.b + Number(face === 'tails'),
      recent: [face, ...now.recent].slice(0, 12),
      streak: now.recent[0] === face ? now.streak + 1 : 1,
    })
  }
  return {
    saved, storeError, record,
    toggle: () => { const now = load(key); save({ ...now, enabled: !now.enabled }) },
    clear: () => save({ ...empty, enabled: load(key).enabled }),
  }
}
export function CoinHistory({ history, moving }: { history: ReturnType<typeof useCoinHistory>; moving: boolean }) {
  const { t } = useTranslation()
  const { saved, toggle, clear, storeError } = history
  return <details className="coin-history">
    <summary>{t('coin.history')}</summary>
    <label><input type="checkbox" checked={saved.enabled} disabled={moving} onChange={toggle} /> {t('coin.recordHistory')}</label>
    <div hidden={moving || !saved.recent.length}>
      <dl className="coin-history-counts">
        <div><dt>{t('coin.total')}</dt><dd>{saved.a + saved.b}</dd></div>
        <div><dt>{t('cs.teamA')} · {t('cs.heads')}</dt><dd>{saved.a}</dd></div>
        <div><dt>{t('cs.teamB')} · {t('cs.tails')}</dt><dd>{saved.b}</dd></div>
      </dl>
      <p>{t('coin.streak')} · {saved.recent[0] && t('cs.' + saved.recent[0])} × {saved.streak}</p>
      <ol aria-label={t('coin.recent')}>
        {saved.recent.map((face, i) => <li key={i}>{t('cs.' + face)}</li>)}
      </ol>
      <button type="button" onClick={clear}>{t('coin.clear')}</button>
    </div>
    {storeError && <p role="alert">{t('coin.historyError')}</p>}
  </details>
}
