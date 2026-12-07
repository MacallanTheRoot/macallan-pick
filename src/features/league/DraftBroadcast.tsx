import { draftTurn } from '../games/league/draft'
import { replay, slots, type Series } from '../games/league/series'
import { TurnTimer } from '../cs2/Timing'
import { Restrictions, TeamDraft } from './ChampionDraft'
import { useCatalog } from './champions'
import { useChampionText } from './ChampionGrid'

export default function DraftBroadcast({ series }: { series: Series }) {
  const { t } = useChampionText()
  const { current, games } = replay(series.config, series.events)
  const game = current.draft ? current : games.filter((g) => g.draft).at(-1)
  const draft = game?.draft
  const state = useCatalog(series.config.drafting!.patch)
  if (!state?.catalog) return <p role={state?.error ? 'alert' : 'status'}>{t(state?.error ? 'catalogUnavailable' : 'loading')}</p>
  if (!draft) return null
  const catalog = state.catalog
  const next = draftTurn(draft)
  return <section className="champ-broadcast">
    <div className="champ-turn" aria-live="polite"><div>
      <p className="kicker">{t('gameNumber', { number: game.number })} · {catalog.version} · {t(draft.rules.mode)}</p>
      <h2>{next ? t('acting', { team: series.config.teams[next.team].name, action: t(next.action) }) : t('draftComplete')}</h2>
    </div>
      {current === game && next && series.clock && <TurnTimer key={series.clock.turn} clock={series.clock} />}
    </div>
    <div className="champ-team-pair">{slots.map((slot) => <TeamDraft key={slot} draft={draft} game={game} s={series} slot={slot} catalog={catalog} />)}</div>
    <Restrictions draft={draft} s={series} catalog={catalog} />
  </section>
}
