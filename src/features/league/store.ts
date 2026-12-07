import { watchEditor, onLeagueRoute } from '../../persistence/editor'
import { create } from 'zustand'
import { z } from 'zod'
import { teamSchema } from '../games/team'
import {
  blank,
  checkRecord,
  configSchema,
  recordSchema,
  replay,
  type Series,
} from '../games/league/series'

export const leagueWorkspaceKey = 'macallan.league.workspace.v1'
const key = leagueWorkspaceKey
const schema = z.object({
  version: z.literal(1),
  draft: configSchema,
  active: recordSchema.nullable(),
  archive: z.array(recordSchema).max(32),
  profiles: z.array(teamSchema).max(64),
})
type Workspace = z.infer<typeof schema>
export function restoreLeague(raw: string): Workspace {
  const w = schema.parse(JSON.parse(raw))
  if (w.active) checkRecord(w.active)
  const ids = new Set(w.active ? [w.active.id] : [])
  for (const s of w.archive) {
    checkRecord(s)
    if (ids.has(s.id) || !replay(s.config, s.events).champion)
      throw Error('invalid')
    ids.add(s.id)
  }
  return w
}
const initial: Workspace = {
  version: 1,
  draft: blank(),
  active: null,
  archive: [],
  profiles: [],
}
let start = initial,
  previous: string | null = null,
  blocked = false
try {
  previous = localStorage.getItem(key)
  if (previous !== null) start = restoreLeague(previous)
} catch {
  blocked = true
}
export const useLeague = create<{
  w: Workspace
  issue: string
  change: (fn: (w: Workspace) => Workspace) => boolean
}>((set, get) => ({
  w: start,
  issue: blocked ? 'storageRead' : '',
  change(fn) {
    try {
      if (blocked) throw Error('storageRead')
      if (!writable || localStorage.getItem(key) !== previous)
        throw Error('otherTab')
      const next = fn(get().w)
      if (next.profiles.length > 64) throw Error('profileLimit')
      if (next.archive.length > 32) throw Error('capacity')
      if (next === get().w) return true
      const raw = JSON.stringify(next)
      if (raw.length > 3_000_000 && raw.length >= (previous?.length ?? 0))
        throw Error('capacity')
      restoreLeague(raw)
      localStorage.setItem(key, raw)
      previous = raw
      set({ w: next, issue: '' })
      return true
    } catch (e) {
      set({
        issue:
          e instanceof DOMException
            ? e.name === 'QuotaExceededError'
              ? 'capacity'
              : 'storageRead'
            : e instanceof Error
              ? e.message
              : 'storageRead',
      })
      return false
    }
  },
}))
let writable = false
if (typeof window !== 'undefined') {
  function refresh() {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== previous) {
        const w = raw === null ? initial : restoreLeague(raw)
        previous = raw
        blocked = false
        useLeague.setState({ w, issue: '' })
      } else useLeague.setState({ issue: blocked ? 'storageRead' : '' })
    } catch {
      blocked = true
      useLeague.setState({ issue: 'storageRead' })
    }
  }
  watchEditor(
    key,
    onLeagueRoute,
    () => {
      if (!blocked) useLeague.setState({ issue: 'otherTab' })
    },
    () => {
      writable = true
      refresh()
    },
    () => {
      writable = false
    },
    () => {
      blocked = true
      useLeague.setState({ issue: 'storageRead' })
    },
  )
  window.addEventListener('storage', (e) => {
    if (e.key !== key && e.key !== null) return
    if (onLeagueRoute()) useLeague.setState({ issue: 'otherTab' })
    else refresh()
  })
}
export function archive(w: Workspace, s: Series): Workspace {
  if (!replay(s.config, s.events).champion) throw Error('wrongTurn')
  return { ...w, active: null, archive: [s, ...w.archive] }
}
