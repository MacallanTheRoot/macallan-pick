import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { downloadBlob } from '../broadcast/exchangeFiles'
import { draftComplete, type Draft } from '../games/league/draft'
import { rewindDraft, replay, slots, type Game, type Series } from '../games/league/series'
import { useLeague } from './store'
import { Restrictions, TeamDraft } from './ChampionDraft'
import { useChampionText } from './ChampionGrid'
import { useCatalog, type Catalog, type Locale } from './champions'

export function draftText(s: Series, draft: Draft, catalog: Catalog, locale: Locale, t: (key: string) => string) {
  const champion = (id: string) => catalog.champions.find((item) => item.id === id)?.names[locale] ?? id
  return [
    t('gameNumber') + ' · ' + t(draft.rules.mode) + ' · ' + catalog.version,
    ...slots.map((slot) => s.config.teams[slot].name + ' · ' + (['pick', 'ban'] as const).map((action) =>
      t(action) + ' ' + draft.locks.filter((entry) => entry.team === slot && entry.action === action)
        .map(({ id }) => champion(id)).join(', '),
    ).join(' / ')),
    ...draft.restricted.map(({ id, game, team, reason }) => [t(reason === 'fearless' ? 'fearlessStatus' : reason), champion(id), t('sourceGame') + ' ' + game, s.config.teams[team].name].join(' · ')),
    ...draft.rules.disabled.map((id) => t('disabled') + ' · ' + champion(id)),
  ].join('\n')
}
export default function DraftRecap({ s, archived, readOnly }: { s: Series; archived: boolean; readOnly?: boolean }) {
  const { t, locale } = useChampionText()
  const { t: common } = useTranslation()
  const state = useCatalog(s.config.drafting!.patch)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const change = useLeague((store) => store.change)
  const { games } = replay(s.config, s.events)
  if (!state?.catalog) return <p role={state?.error ? 'alert' : 'status'}>{t(state?.error ? 'catalogUnavailable' : 'loading')}</p>
  const catalog = state.catalog
  const reviewed = games.filter((g) => g.draft && draftComplete(g.draft))
  async function exportImage(game?: Game) {
    setBusy(true)
    setError(false)
    try {
      const { drawDraftPoster } = await import('./draftPoster')
      const result = await drawDraftPoster(s, game ? [game] : reviewed, catalog, locale, (key, options) => key === 'developerCredit' ? common('ux.dev') : t(key, { ...options }), Boolean(game))
      downloadBlob(result, game ? 'macallan-league-game-' + game.number + '.png' : 'macallan-league-series.png')
    } catch { setError(true) } finally { setBusy(false) }
  }
  return <section className="champ-recap" aria-label={t('summary')}>
    {reviewed.map((game) => <details key={game.number} className="champ-game-review">
      <summary>{t('gameNumber', { number: game.number })} · {t('draftComplete')}</summary>
      <div className="champ-team-pair">
        {slots.map((slot) => <TeamDraft key={slot} s={s} game={game} draft={game.draft!} slot={slot} catalog={catalog} />)}
      </div>
      <Restrictions s={s} draft={game.draft!} catalog={catalog} />
      {!readOnly && <div className="tools no-print">
        <button disabled={busy} onClick={() => void exportImage(game)}>{t('gamePng', { number: game.number })}</button>
        {!archived && <button onClick={() => {
          if (!window.confirm(t('rewindWarning', { number: game.number }))) return
          if (change((w) => {
            if (w.active !== s) throw Error('wrongTurn')
            return { ...w, active: rewindDraft(s, game.number, Date.now()) }
          })) location.hash = '/league/draft'
        }}>{t('rewindDraft')}</button>}
      </div>}
    </details>)}
    {!readOnly && reviewed.length > 0 && <div className="tools no-print">
      <button disabled={busy} onClick={() => void exportImage()}>{t('seriesPng')}</button>
      <button onClick={() => {
        const brands = [s.config.tournamentName, s.config.stage, s.config.matchName, s.config.organizer].filter(Boolean).join(' · ')
        const data = [brands, ...reviewed.map((game) => draftText(s, game.draft!, catalog, locale, (key) => t(key, { number: game.number })))]
        downloadBlob(new Blob([data.join('\n\n')], { type: 'text/plain;charset=utf-8' }), 'macallan-league-drafts.txt')
      }}>{t('draftText')}</button>
    </div>}
    {error && <p role="alert">{t('pngError')}</p>}
  </section>
}
