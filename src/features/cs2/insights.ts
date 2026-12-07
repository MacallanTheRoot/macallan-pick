import { replay } from '../veto/series'
import { isComplete, type Workspace } from './match'

export function vetoInsights(w: Pick<Workspace, 'archive' | 'match'>) {
  const matches = w.archive.map((record) => record.match)
  const current = w.match
  if (current && isComplete(current)) matches.push(current)
  const picks = new Map<string, { name: string; count: number }>()
  const bans = new Map<string, { name: string; count: number }>()
  const formats = new Map<string, number>()
  let assignedSides = 0, completed = 0
  const seen = new Set<string>()
  for (const match of matches) {
    if (match.createdAt && match.completedAt) {
      const identity = JSON.stringify([
        match.createdAt, match.completedAt, match.config.format,
        match.config.teams.A.name, match.config.teams.B.name, match.config.pool,
        match.first, match.decisions.map((event) => [
          event.kind, event.team, event.mapId, event.kind === 'side' ? event.side : null,
        ]),
      ])
      if (seen.has(identity)) continue
      seen.add(identity)
    }
    completed++
    formats.set(match.config.format, (formats.get(match.config.format) ?? 0) + 1)
    const names = new Map(match.snapshot?.map((map) => [map.id, map.name]))
    const { history, maps } = replay(match.config, match.config.pool, match.decisions)
    for (const action of history) {
      if (action.kind !== 'pick' && action.kind !== 'ban') continue
      const tally = action.kind === 'pick' ? picks : bans
      const row = tally.get(action.mapId)
      tally.set(action.mapId, { name: names.get(action.mapId) ?? row?.name ?? action.mapId, count: (row?.count ?? 0) + 1 })
    }
    assignedSides += maps.filter((map) => map.ct).length
  }
  const leaders = (tally: typeof picks) =>
    [...tally.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 3)
  return {
    completed,
    picks: leaders(picks),
    bans: leaders(bans),
    formats: [...formats].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    assignedSides,
  }
}
