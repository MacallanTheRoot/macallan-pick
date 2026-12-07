import { watchEditor, onCsEditorRoute } from '../../persistence/editor'
import { create } from 'zustand'
import { read } from '../../persistence/local'
import { sessionSchema } from '../setup/session'
import {
  archiveResult,
  emptyWorkspace,
  hasDraft,
  isComplete,
  restore,
  snapshotMaps,
  syncMatchClock,
  salvageWorkspace,
  type Workspace,
} from './match'

// Keep the original address so a migration needs only one atomic replacement.
export const workspaceKey = 'macallan.cs2.workspace.v2'
const key = workspaceKey
function readLegacySheet() {
  try {
    return JSON.parse(read('sheet.v1') || 'null')
  } catch {
    return null
  }
}
let last: string | null = null
let initial = emptyWorkspace(),
  notice = '',
  blocked = false
try {
  last = localStorage.getItem(key)
  if (last !== null) initial = restore(last)
  else {
    const old = sessionSchema.safeParse(readLegacySheet())
    if (old.success && old.data.game === 'cs2') {
      initial.draft.format = old.data.format
      initial.draft.teams = {
        A: { name: old.data.teamA, color: '#b6a5cc', seed: 1 },
        B: { name: old.data.teamB, color: '#82b8aa', seed: 2 },
      }
    }
  }
} catch (e) {
  blocked = true
  notice =
    e instanceof DOMException
      ? 'storageUnavailable'
      : e instanceof Error && e.message === 'unknownVersion'
        ? 'unknownVersion'
        : 'corrupt'
  if (notice === 'corrupt' && last !== null) initial = salvageWorkspace(last)
}

let ownsLock = false
export const useWorkspace = create<{
  w: Workspace
  notice: string
  change: (fn: (w: Workspace) => Workspace) => boolean
  recover: (externalBackup?: boolean) => void
}>((set, get) => ({
  w: initial,
  notice,
  recover(externalBackup = false) {
    if (notice !== 'corrupt' || last === null || !ownsLock) return
    try {
      if (localStorage.getItem(key) !== last) throw new Error('stale')
      if (!externalBackup) {
        // Save the untouched input before replacing the broken record.
        if (
          localStorage.getItem(key + '.recovery') &&
          localStorage.getItem(key + '.recovery') !== last
        )
          throw new Error('previousBackup')
        localStorage.setItem(key + '.recovery', last)
      }
      const raw = JSON.stringify(initial)
      localStorage.setItem(key, raw)
      last = raw
      blocked = false
      notice = ''
      set({ notice })
    } catch (e) {
      set({
        notice:
          e instanceof DOMException
            ? e.name === 'QuotaExceededError'
              ? 'backupFull'
              : 'storageUnavailable'
            : e instanceof Error
              ? e.message
              : 'stale',
      })
    }
  },
  change(fn) {
    try {
      if (blocked) return false
      if (!ownsLock) throw new Error('tabLocked')
      if (localStorage.getItem(key) !== last) throw new Error('stale')
      const before = get().w
      let next = fn(before)
      if (next === before) return false
      if (before.match && !next.match && isComplete(before.match))
        next = archiveResult(next, before.match)
      if (next.match && next.match !== before.match) {
        next = { ...next, match: syncMatchClock(next.match, Date.now()) }
      }
      if (next.match && next.match !== before.match) {
        if (isComplete(next.match)) {
          next.match = {
            ...next.match,
            completedAt: next.match.completedAt ?? new Date().toISOString(),
            snapshot:
              next.match.snapshot ??
              snapshotMaps(next.match.config, next.custom),
          }
        } else if (next.match.snapshot) {
          next.match = {
            ...next.match,
            snapshot: undefined,
            completedAt: undefined,
          }
        }
      }
      if (
        hasDraft(next) &&
        (!next.draftDate ||
          (before.match && !next.match && !before.separateDraft))
      ) {
        next.draftDate = new Date().toISOString()
      }
      const raw = JSON.stringify(next)
      if (raw.length > 4_000_000 && raw.length >= (last?.length ?? 0))
        throw new Error('storageFull')
      localStorage.setItem(key, raw)
      last = raw
      set({ w: next, notice: '' })
      return true
    } catch (e) {
      set({
        notice:
          e instanceof DOMException
            ? e.name === 'QuotaExceededError'
              ? 'storageFull'
              : 'storageUnavailable'
            : e instanceof Error
              ? e.message
              : 'corrupt',
      })
      return false
    }
  },
}))

if (typeof window !== 'undefined') {
  watchEditor(
    key,
    onCsEditorRoute,
    () => {
      if (!blocked) useWorkspace.setState({ notice: 'tabLocked' })
    },
    () => {
      ownsLock = true
      useWorkspace.setState({
        notice: read('cs2.workspace.v2') === last ? notice : 'stale',
      })
    },
    () => {
      ownsLock = false
    },
    () => {
      blocked = true
      useWorkspace.setState({ notice: 'storageUnavailable' })
    },
  )
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null)
      useWorkspace.setState({ notice: 'stale' })
  })
}
export function recoveryText() {
  return last
}

export function savedRecovery() {
  return read('cs2.workspace.v2.recovery')
}
export function removeRecovery() {
  try {
    if (!ownsLock) throw new Error('tabLocked')
    localStorage.removeItem(key + '.recovery')
    useWorkspace.setState({ notice })
  } catch {
    useWorkspace.setState({ notice: 'storageUnavailable' })
  }
}
