import { expect, it } from 'vitest'
import {
  archiveResult,
  createMatch,
  defaults,
  emptyWorkspace,
  hasDraft,
  restore,
  snapshotMaps,
  salvageWorkspace,
  type Match,
} from './match'
import { startFrom, importMatch } from './exchange'

const local = {
  id: 'local-98989898-9898-4989-8989-989898989898',
  name: 'First edition',
  mode: 'defusal' as const,
}
const config = {
  ...defaults,
  format: 'BO1' as const,
  preset: 'custom' as const,
  method: 'manual' as const,
  mode: 'mapOnly' as const,
  pool: [local.id],
  teams: {
    A: { ...defaults.teams.A, name: 'North' },
    B: { ...defaults.teams.B, name: 'South' },
  },
}
const result: Match = {
  ...createMatch(config, [local]),
  first: 'A',
  snapshot: snapshotMaps(config, [local]),
}
it('restores a pre-date completed v2 session without inventing a date or a draft', () => {
  const workspace = emptyWorkspace()
  expect(hasDraft(restore(JSON.stringify(workspace)))).toBe(false)
  const w = restore(
    JSON.stringify({
      ...workspace,
      version: 2,
      archive: undefined,
      custom: [local],
      match: { ...result, createdAt: undefined, snapshot: undefined },
    }),
  )
  expect(w.match?.snapshot).toEqual([local])
  expect(w.match?.createdAt).toBeUndefined()
  expect(w.archive).toEqual([])
})
it('reuses archived local maps without overwriting edits to the current definition', () => {
  const w = archiveResult(
    { ...emptyWorkspace(), custom: [{ ...local, name: 'Second edition' }] },
    result,
  )
  const next = startFrom(w, config, result.snapshot!, true)
  expect(next.custom.map((m) => m.name)).toEqual([
    'Second edition',
    'First edition',
  ])
  expect(next.match?.config.pool).toEqual([next.custom[1].id])
  expect(next.custom[1].id).not.toBe(local.id)
  expect(next.archive[0].match.snapshot).toEqual([local])
  expect(next.match?.decisions).toEqual([])
})
it('requires explicit archive cleanup at the limit', () => {
  let w = emptyWorkspace()
  for (let i = 0; i < 32; i++) w = archiveResult(w, result)
  expect(() => archiveResult(w, result)).toThrow('archiveFull')
  expect(restore(JSON.stringify(w)).archive).toHaveLength(32)
})
it('restores a compatible v1 result with local map metadata and rejects a damaged history', async () => {
  const data = {
    schemaVersion: 1,
    game: 'cs2',
    pool: [local],
    session: { ...result, snapshot: undefined },
  }
  const open = (value: unknown) =>
    importMatch(new File([JSON.stringify(value)], 'match.json'))
  expect((await open(data)).snapshot).toEqual([local])
  await expect(
    open({
      ...data,
      session: {
        ...data.session,
        decisions: [{ kind: 'pick', team: 'A', mapId: local.id }],
      },
    }),
  ).rejects.toThrow()
})

it('can salvage an archive and valid profiles independently of damaged draft or pool records', () => {
  const w = archiveResult(emptyWorkspace(), result)
  const recovered = salvageWorkspace(
    JSON.stringify({
      ...w,
      draft: 'broken',
      profiles: [config.teams.B, {}],
      custom: [local, {}],
      pools: [
        { name: 'Survives', ids: [local.id] },
        { name: 'Missing', ids: ['missing'] },
      ],
    }),
  )
  expect(recovered.archive).toEqual(w.archive)
  expect(recovered.draft).toEqual(defaults)
  expect(recovered.profiles).toEqual([config.teams.B])
  expect(recovered.pools).toEqual([{ name: 'Survives', ids: [local.id] }])
})
