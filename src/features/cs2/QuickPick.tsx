import { usePreferences } from '../preferences/preferences'
import { TeamProfiles } from '../../components/TeamProfiles'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, Coins, Pencil, Plus, X } from 'lucide-react'
import {
  allMaps,
  competitive,
  matchesSearch,
  queues,
  queueMaps,
} from '../games/cs2'
import { quickMatch, quickMode } from '../games/quick'
import { archiveResult, defaults, isComplete, type Config } from './match'
import { Emblem, FileInput, MapName, Photo } from './UI'
import { useWorkspace } from './state'

export function QuickPick() {
  const { t } = useTranslation()
  const { w, change } = useWorkspace()
  const [teams, setTeams] = useState<Config['teams']>({
    A: { ...defaults.teams.A, seed: null },
    B: { ...defaults.teams.B, seed: null },
  })
  const [format, setFormat] = useState<Config['format']>('BO1')
  const [ids, setIds] = useState(competitive)
  const [order, setOrder] = useState<'A' | 'B' | 'coin'>('coin')
  const [term, search] = useState('')
  const [editing, setEditing] = useState(false)
  const [selectedOnly, review] = useState(false)
  const [error, setError] = useState('')
  const editor = useRef<HTMLDialogElement>(null)
  const maps = allMaps(w.custom)
  const selected = maps.filter((m) => ids.includes(m.id))
  const visibleMaps = maps.filter(
    (m) => (!selectedOnly || ids.includes(m.id)) && matchesSearch(m, term),
  )
  const featured = ['de_cbble', 'de_nuke', 'de_mirage']
  const previews = [...selected]
    .sort((a, b) => {
      const rank = (id: string) =>
        featured.includes(id) ? featured.indexOf(id) : featured.length
      return rank(a.id) - rank(b.id)
    })
    .slice(0, 3)
  const presets = [
    ...queues.map((q) => ({
      name: t('cs.' + (q === 'competitive' ? 'matchmaking' : q)),
      key: q,
      ids: queueMaps(q).map((m) => m.id),
    })),
    ...w.pools.map((p) => ({
      name: p.name,
      key: 'saved/' + p.name,
      ids: p.ids,
    })),
  ]
  const [source, setSource] = useState('competitive')
  const preset = presets.find((p) => p.key === source)
  const poolName =
    preset &&
    preset.ids.length === ids.length &&
    preset.ids.every((id) => ids.includes(id))
      ? preset.name
      : t('cs.customPool')
  function patch(slot: 'A' | 'B', values: Partial<Config['teams']['A']>) {
    setTeams((current) => ({
      ...current,
      [slot]: { ...current[slot], ...values },
    }))
  }
  function start() {
    try {
      const match = quickMatch(teams, format, ids, order, w.custom)
      match.config.coinDesign = usePreferences.getState().coin
      if (
        change((w) => {
          if (w.match && !isComplete(w.match)) throw new Error('orderLocked')
          return { ...(w.match ? archiveResult(w, w.match) : w), match }
        })
      )
        location.hash = '/cs2/match'
    } catch (e) {
      setError(e instanceof Error ? e.message : 'invalid')
    }
  }
  return (
    <section
      className="quick-board"
      data-long-names={Math.max(teams.A.name.length, teams.B.name.length) > 18}
    >
      <div className="quick-title">
        <div>
          <p className="kicker">{t('titles.cs2')}</p>
          <h1>{t('cs.quick')}</h1>
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          start()
        }}
      >
        <div className="quick-teams">
          {(['A', 'B'] as const).map((slot) => (
            <div key={slot} className="quick-entrant">
              <label className="quick-name">
                <Emblem team={teams[slot]} slot={slot} />
                <span>
                  {t('ux.team' + slot)}
                  <textarea
                    rows={1}
                    value={teams[slot].name}
                    maxLength={48}
                    onChange={(e) =>
                      patch(slot, {
                        name: e.target.value.replace(/[\r\n]+/g, ' '),
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault()
                        e.currentTarget.form?.requestSubmit()
                      }
                    }}
                  />
                </span>
              </label>
              <TeamProfiles
                game="cs2"
                slot={slot}
                team={teams[slot]}
                saved={w.profiles}
                choose={(value) =>
                  patch(slot, {
                    ...value,
                    logo: value.logo,
                    profileId: value.profileId,
                    tag: value.tag,
                  })
                }
              />
            </div>
          ))}
        </div>
        <details className="quick-branding">
          <summary>{t('cs.teamOptions')}</summary>
          <div>
            {(['A', 'B'] as const).map((slot) => (
              <fieldset key={slot}>
                <legend>{teams[slot].name || t('ux.team' + slot)}</legend>
                <label>
                  {t('cs.seed')}
                  <input
                    data-slot="input"
                    type="number"
                    min={1}
                    max={9999}
                    value={teams[slot].seed ?? ''}
                    onChange={(e) =>
                      patch(slot, {
                        seed: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </label>
                <label>
                  {t('cs.color')}
                  <input
                    type="color"
                    value={teams[slot].color}
                    onChange={(e) => patch(slot, { color: e.target.value })}
                  />
                </label>
                <FileInput
                  label={t('cs.logo')}
                  onImage={(logo) => patch(slot, { logo })}
                />
                {teams[slot].logo && (
                  <button
                    type="button"
                    onClick={() => patch(slot, { logo: undefined })}
                  >
                    {t('cs.removeLogo')}
                  </button>
                )}
              </fieldset>
            ))}
          </div>
        </details>
        <div className="quick-layout">
          <div className="quick-settings">
            <fieldset>
              <legend>{t('cs.format')}</legend>
              <div className="segments formats">
                {(['BO1', 'BO3', 'BO5'] as const).map((f) => (
                  <button
                    type="button"
                    key={f}
                    aria-pressed={format === f}
                    onClick={() => setFormat(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>{t('cs.startOrder')}</legend>
              <div className="segments starters">
                {(['coin', 'A', 'B'] as const).map((slot) => (
                  <button
                    type="button"
                    key={slot}
                    aria-pressed={order === slot}
                    onClick={() => setOrder(slot)}
                  >
                    {slot === 'coin' && <Coins size={16} />}
                    {slot === 'coin'
                      ? t('cs.method_coin')
                      : t('cs.starts', {
                          name:
                            teams[slot].name.trim() ||
                            defaults.teams[slot].name,
                        })}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="quick-pool">
            <div className="pool-caption">
              <div>
                <small>{t('cs.selectedPool')}</small>
                <h2>{poolName}</h2>
              </div>
              <button
                className="quiet"
                type="button"
                onClick={() => {
                  search('')
                  review(false)
                  setEditing(true)
                  editor.current?.showModal()
                }}
              >
                <Pencil size={15} />
                {t('cs.editPool')}
              </button>
            </div>
            <div className="pool-portraits">
              {previews.map((m, i) => (
                <figure key={m.id}>
                  <Photo map={m} small />
                  <figcaption>{m.name}</figcaption>
                  {i === 2 && ids.length > 3 && <b>+{ids.length - 3}</b>}
                </figure>
              ))}
            </div>
            <small>{t('cs.selectedCount', { n: ids.length })}</small>
          </div>
        </div>
        {error && <p role="alert">{t('cs.' + error)}</p>}
        <div className="quick-submit">
          <p>
            {t(format === 'BO1' ? 'cs.quickOne' : 'cs.quickSeries', {
              n: format.slice(-1),
            })}{' '}
            {quickMode(ids, w.custom) === 'mapOnly' ? t('cs.quickMapOnly') : ''}
          </p>
          <button className="action">
            {t(order === 'coin' ? 'cs.continueCoin' : 'cs.startVeto')}
            <ArrowRight size={17} />
          </button>
        </div>
      </form>
      <dialog
        className="quick-editor"
        ref={editor}
        onClose={() => setEditing(false)}
        aria-labelledby="editor-title"
      >
        <div className="pool-caption">
          <h2 id="editor-title">{t('cs.editPool')}</h2>
          <button
            aria-label={t('cs.close')}
            onClick={() => editor.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <div className="pool-tabs">
          {presets.map((p) => (
            <button
              key={p.key}
              aria-pressed={source === p.key && p.name === poolName}
              onClick={() => {
                setIds(p.ids)
                setSource(p.key)
                search('')
                review(true)
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <input
          data-slot="input"
          aria-label={t('cs.search')}
          placeholder={t('cs.search')}
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <div className="editor-review">
          <button
            aria-pressed={selectedOnly}
            onClick={() => review(!selectedOnly)}
          >
            {t('cs.reviewSelection')}
          </button>
          <span>{t('cs.selectedCount', { n: ids.length })}</span>
        </div>
        <div className="editor-grid">
          {!visibleMaps.length && <p role="status">{t('cs.noMatches')}</p>}
          {editing &&
            visibleMaps.map((m) => (
              <button
                className="map-tile"
                key={m.id}
                aria-label={m.name}
                aria-pressed={ids.includes(m.id)}
                onClick={() =>
                  setIds((current) =>
                    current.includes(m.id)
                      ? current.filter((id) => id !== m.id)
                      : [...current, m.id],
                  )
                }
              >
                <Photo map={m} small />
                <span className="tile-check">
                  {ids.includes(m.id) ? (
                    <Check size={16} />
                  ) : (
                    <Plus size={16} />
                  )}
                </span>
                <span className="tile-text">
                  <MapName map={m} />
                </span>
              </button>
            ))}
        </div>
        <div className="editor-end">
          <button className="action" onClick={() => editor.current?.close()}>
            {t('cs.done')}
          </button>
        </div>
      </dialog>
    </section>
  )
}
