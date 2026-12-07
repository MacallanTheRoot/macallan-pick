import { useState } from 'react'
import { Input } from '../../components/ui/input'
import { useWorkspace } from './state'
import { useText } from './UI'
import { importPool, exportPool } from './poolFile'

export function PoolFiles({ load, favoriteIds }: { load: (ids: string[]) => void; favoriteIds?: string[] }) {
  const { w, change } = useWorkspace(),
    { t } = useText()
  const [name, setName] = useState(''),
    [selected, select] = useState(''),
    [status, report] = useState('')
  const saved = w.pools.find((p) => p.name === selected)
  function commit(
    action: 'save' | 'saveFavorites' | 'rename' | 'duplicate' | 'update' | 'delete',
  ) {
    const next = name.trim(),
      target = action === 'update' ? selected : next
    if (
      action === 'delete' &&
      !window.confirm(t('confirmDelete', { name: selected }))
    )
      return
    if (
      action !== 'delete' &&
      (!target ||
        /[<>]/.test(target) ||
        (!w.draft.pool.length && ['update', 'save'].includes(action)) ||
        (action === 'saveFavorites' && !favoriteIds?.length))
    )
      return report('poolNameRequired')
    if (
      ['rename', 'save', 'saveFavorites', 'duplicate'].includes(action) &&
      w.pools.some(
        (p) =>
          p.name.toLowerCase() === next.toLowerCase() &&
          !(action === 'rename' && p === saved),
      )
    )
      return report('poolExists')
    let pools = [...w.pools]
    switch (action) {
      case 'delete':
        pools = pools.filter((p) => p !== saved)
        break
      case 'rename':
      case 'update':
        pools = pools.map((p) =>
          p === saved
            ? {
                name: target,
                ids: action === 'update' ? [...w.draft.pool] : p.ids,
              }
            : p,
        )
        break
      case 'duplicate':
        if (!saved) return
        pools.push({ name: target, ids: [...saved.ids] })
        break
      case 'save':
      case 'saveFavorites':
        pools.push({ name: target, ids: [...(action === 'saveFavorites' ? favoriteIds! : w.draft.pool)] })
        break
    }
    if (change((w) => ({ ...w, pools }))) {
      select(action === 'delete' ? '' : target)
      setName('')
      report(action === 'delete' ? 'deleted' : 'poolSaved')
    }
  }
  function download() {
    if (!saved) return
    try {
      const url = URL.createObjectURL(
        new Blob(
          [JSON.stringify(exportPool(w, saved.name, saved.ids), null, 2)],
          { type: 'application/json' },
        ),
      )
      const a = document.createElement('a')
      a.href = url
      a.download = 'macallan-pool.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      report('invalidImport')
    }
  }
  return (
    <details id="saved-pools">
      <summary>{t('poolToolsTitle')}</summary>
      <label>
        {t('poolName')}
        <Input
          maxLength={48}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <button className="action" onClick={() => commit('save')}>
        {t('savePool')}
      </button>
      {!!favoriteIds?.length && <button onClick={() => commit('saveFavorites')}>{t('saveFavoritePool')}</button>}
      {!!w.pools.length && (
        <label>
          {t('savedPools')}
          <select
            value={selected}
            onChange={(e) => {
              const p = w.pools.find((p) => p.name === e.target.value)
              select(e.target.value)
              if (p) load(p.ids)
            }}
          >
            <option value="">{t('select')}</option>
            {w.pools.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
      )}
      {saved && (
        <>
          <button onClick={() => load(saved.ids)}>{t('loadPool')}</button>
          <p>{t('poolEditHint')}</p>
          <div className="tools">
            {(['rename', 'duplicate', 'update', 'delete'] as const).map(
              (action) => (
                <button key={action} onClick={() => commit(action)}>
                  {t(action)}
                </button>
              ),
            )}
            <button onClick={download}>{t('exportPool')}</button>
          </div>
        </>
      )}
      <label>
        {t('importPool')}
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              if (file.size > 512000) throw new Error()
              const text = await file.text()
              let next
              try {
                next = importPool(useWorkspace.getState().w, text)
              } catch (err) {
                return report(
                  err instanceof Error && err.message === 'poolExists'
                    ? 'poolExists'
                    : 'invalidImport',
                )
              }
              if (change(() => next)) {
                select('')
                report('imported')
              }
            } catch {
              report('invalidImport')
            }
          }}
        />
      </label>
      {status && <p role="status">{t(status)}</p>}
    </details>
  )
}
