import { useState } from 'react'
import { Input } from '../../components/ui/input'
import { customMapSchema, type CustomMap } from '../games/cs2'
import { useWorkspace } from './state'
import { FileInput, useText } from './UI'
export function CustomMaps({ onSaved }: { onSaved: () => void }) {
  const { w, change } = useWorkspace(),
    { t } = useText()
  const [id, choose] = useState(''),
    [name, setName] = useState(''),
    [web, setWeb] = useState(''),
    [image, setImage] = useState<string>(),
    [mode, setMode] = useState<CustomMap['mode']>('other'),
    [status, report] = useState('')
  const locked = w.match?.config.pool.includes(id),
    referenced = w.pools.some((p) => p.ids.includes(id))
  function edit(id: string) {
    const m = w.custom.find((m) => m.id === id)
    choose(id)
    setName(m?.name ?? '')
    setWeb(m?.workshop ?? '')
    setImage(m?.image)
    setMode(m?.mode ?? 'other')
    report('')
  }
  function save(copy = false) {
    if (locked && !copy) return
    const newMap = !id || copy
    const result = customMapSchema.safeParse({
      id: newMap ? 'local-' + crypto.randomUUID() : id,
      name,
      workshop: web.trim() || undefined,
      image,
      mode,
    })
    if (!result.success) return report('badCustom')
    const m = result.data
    if (
      change((w) => ({
        ...w,
        custom: newMap
          ? [...w.custom, m]
          : w.custom.map((v) => (v.id === id ? m : v)),
        draft: {
          ...w.draft,
          pool: newMap ? [...w.draft.pool, m.id] : w.draft.pool,
        },
      }))
    ) {
      edit('')
      report(newMap ? 'mapAdded' : 'mapUpdated')
      onSaved()
    }
  }
  function remove() {
    if (locked || referenced || !window.confirm(t('confirmDelete', { name })))
      return
    if (
      change((w) => ({
        ...w,
        custom: w.custom.filter((m) => m.id !== id),
        favorites: w.favorites?.filter((favorite) => favorite !== id),
        draft: { ...w.draft, pool: w.draft.pool.filter((v) => v !== id) },
      }))
    ) {
      edit('')
      report('deleted')
    }
  }
  return (
    <details>
      <summary>{t('addCustom')}</summary>
      {!!w.custom.length && (
        <label>
          {t('editCustom')}
          <select value={id} onChange={(e) => edit(e.target.value)}>
            <option value="">{t('addCustom')}</option>
            {w.custom.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t('mapName')}
        <Input
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        {t('workshop')}
        <Input
          type="url"
          value={web}
          onChange={(e) => setWeb(e.target.value)}
        />
      </label>
      <FileInput label={t('mapImage')} onImage={setImage} />
      {image && (
        <>
          <img className="upload-preview" src={image} alt={t('mapImage')} />
          <button onClick={() => setImage(undefined)}>
            {t('removeImage')}
          </button>
        </>
      )}
      <label>
        {t('compatibility')}
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as CustomMap['mode'])}
        >
          {customMapSchema.shape.mode.options.map((v) => (
            <option key={v} value={v}>
              {t(v)}
            </option>
          ))}
        </select>
      </label>
      {locked || referenced ? (
        <p>{t(locked ? 'mapLocked' : 'savedReference')}</p>
      ) : null}
      <div className="tools">
        <button className="action" disabled={locked} onClick={() => save()}>
          {t(id ? 'update' : 'addMap')}
        </button>
        {id && (
          <>
            <button onClick={() => save(true)}>{t('duplicate')}</button>
            <button disabled={locked || referenced} onClick={remove}>
              {t('delete')}
            </button>
          </>
        )}
      </div>
      {status && <p role="status">{t(status)}</p>}
    </details>
  )
}
