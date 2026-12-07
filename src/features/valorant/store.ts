import { create } from 'zustand'
import { z } from 'zod'
import { watchEditor } from '../../persistence/editor'
import { routePath } from '../../routes'
import { teamSchema } from '../games/team'
import { complete, configSchema, defaults, matchSchema, validateMatch, type Match } from '../games/valorant/match'
import { poolSchema } from '../games/valorant/series'
import { standardById } from '../games/valorant/catalog'

export const valorantKey = 'macallan.valorant.workspace.v1'
const schema = z.object({
  version: z.literal(1),
  draft: configSchema,
  draftEdited: z.boolean(),
  active: matchSchema.nullable(),
  archive: z.array(matchSchema).max(32),
  pools: z.array(z.object({ name: z.string().trim().min(1).max(48), maps: poolSchema })).max(32),
  profiles: z.array(teamSchema).max(32),
  favorites: z.array(z.string().refine((id) => standardById.has(id))).max(13),
}).strict()
type Workspace = z.infer<typeof schema>
const empty = (): Workspace => ({
  version: 1, draft: defaults(), draftEdited: false, active: null, archive: [], pools: [], profiles: [], favorites: [],
})
export function restoreValorant(raw: string): Workspace {
  const workspace = schema.parse(JSON.parse(raw))
  const ids = new Set(workspace.active ? [workspace.active.id] : [])
  if ([workspace.pools.map((p) => p.name), workspace.profiles.map((p) => p.name), workspace.favorites].some(
    (keys) => keys.length !== new Set(keys).size,
  )) throw Error('invalidMatch')
  if (workspace.active) validateMatch(workspace.active)
  for (const match of workspace.archive) {
    validateMatch(match)
    if (!complete(match) || ids.has(match.id)) throw Error('invalidMatch')
    ids.add(match.id)
  }
  return workspace
}

let previous: string | null = null
let writable = false
let blocked = false
let initial = empty()
try {
  previous = localStorage.getItem(valorantKey)
  if (previous !== null) initial = restoreValorant(previous)
} catch {
  blocked = true
}

export const useValorant = create<{
  w: Workspace
  editable: boolean
  issue: string
  change: (fn: (w: Workspace) => Workspace) => boolean
}>((set, get) => ({
  w: initial,
  editable: false,
  issue: blocked ? 'storageRead' : '',
  change(fn) {
    try {
      if (blocked) throw Error('storageRead')
      if (!writable || localStorage.getItem(valorantKey) !== previous) throw Error('otherTab')
      const state = get().w
      const next = fn(state)
      if (next === state) return true
      if (next.archive.length > 32 || next.pools.length > 32 || next.profiles.length > 32) throw Error('capacity')
      const raw = JSON.stringify(next)
      if (raw.length > 3_000_000 && raw.length >= (previous?.length ?? 0)) throw Error('capacity')
      restoreValorant(raw)
      localStorage.setItem(valorantKey, raw)
      previous = raw
      set({ w: next, issue: '' })
      return true
    } catch (error) {
      set({ issue: error instanceof DOMException ? 'storageWrite' : error instanceof Error ? error.message : 'invalidMatch' })
      return false
    }
  },
}))

function refresh() {
  try {
    const raw = localStorage.getItem(valorantKey)
    const w = raw === previous && !blocked ? useValorant.getState().w : raw ? restoreValorant(raw) : empty()
    previous = raw
    blocked = false
    useValorant.setState({ w, editable: writable, issue: '' })
  } catch {
    blocked = true
    useValorant.setState({ editable: false, issue: 'storageRead' })
  }
}
if (typeof window !== 'undefined') {
  const onEditor = () => /^\/valorant\/(maps|matches|quick|setup|coin|veto|side|result|match)$/.test(routePath(location.hash))
  watchEditor(valorantKey, onEditor,
    () => { useValorant.setState({ editable: false, issue: blocked ? 'storageRead' : 'otherTab' }) },
    () => { writable = true; refresh() },
    () => { writable = false; useValorant.setState({ editable: false }) },
    () => { useValorant.setState({ issue: 'storageRead', editable: false }) },
  )
  window.addEventListener('storage', (event) => {
    if (event.key === valorantKey || event.key === null) refresh()
  })
}

export function activate(w: Workspace, match: Match): Workspace {
  if (w.active && !complete(w.active)) throw Error('activeMatch')
  return { ...w, active: match, archive: w.active ? [w.active, ...w.archive] : w.archive }
}
export function archive(w: Workspace): Workspace {
  if (!w.active || !complete(w.active)) throw Error('wrongTurn')
  return { ...w, active: null, archive: [w.active, ...w.archive] }
}
