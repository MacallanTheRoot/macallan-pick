import { describe, it, expect } from 'vitest'
import {
  catalog,
  matchesSearch,
  premier,
  activeDuty,
  type CustomMap,
} from '../games/cs2'
import { emptyWorkspace, restore, validateSetup } from './match'
import { importPool, exportPool } from './poolFile'
const local: CustomMap = {
  id: 'local-03f2421b-4e23-4b6b-a82a-ac159ccb2380',
  name: 'Practice',
  mode: 'hostage',
}
const w = { ...emptyWorkspace(), custom: [local] }
const file = exportPool(w, 'Round one', [local.id, 'de_dust2'])
describe('portable map pools', () => {
  it('restores custom metadata and stable IDs without changing the active draft', () => {
    const next = importPool(emptyWorkspace(), JSON.stringify(file))
    expect(restore(JSON.stringify(next))).toEqual(next)
    expect(next.draft).toEqual(emptyWorkspace().draft)
    expect(next.custom).toEqual([local])
    expect(next.pools[0].ids).toEqual(file.ids)
  })
  it.each([
    { ids: [] },
    { ids: ['missing'] },
    { ids: ['de_nuke', 'de_nuke'] },
    { version: 0 },
    { name: '<script>' },
    { custom: [{ ...local, html: '<a>' }] },
    { custom: [{ ...local, workshop: 'https://example.org/map' }] },
    { custom: [{ ...local, image: 'https://example.org/image' }] },
    { custom: [local, local] },
  ])('rejects malformed or nonportable data %j', (part) => {
    expect(() => importPool(w, JSON.stringify({ ...file, ...part }))).toThrow()
  })
  it('rejects colliding custom identities and pool names', () => {
    expect(() =>
      importPool(
        { ...w, custom: [{ ...local, name: 'Different' }] },
        JSON.stringify(file),
      ),
    ).toThrow()
    const next = importPool(w, JSON.stringify(file))
    expect(() => importPool(next, JSON.stringify(file))).toThrow('poolExists')
  })
})
it('matches names, aliases and normalized level IDs', () => {
  const dust = catalog.find((m) => m.id === 'de_dust2')!
  for (const query of ['D2', 'dust 2', 'de dust2', 'Düst II'])
    expect(matchesSearch(dust, query)).toBe(true)
  expect(matchesSearch(dust, 'inferno')).toBe(false)
  expect(premier).toEqual(activeDuty)
})
it('distinguishes shared level layouts in standard sessions and keeps legacy IDs usable', () => {
  const config = {
    ...w.draft,
    teams: {
      A: { ...w.draft.teams.A, name: 'Alpha' },
      B: { ...w.draft.teams.B, name: 'Beta' },
    },
    format: 'BO1' as const,
    preset: 'custom' as const,
  }
  for (const id of ['de_nuke', 'cs_office', local.id])
    expect(() =>
      validateSetup({ ...config, pool: [id] }, [local]),
    ).not.toThrow()
  expect(() =>
    validateSetup({ ...config, pool: ['de_nuke-wingman'] }, []),
  ).toThrow('mixed')
  expect(() =>
    validateSetup(
      { ...config, pool: ['de_nuke-wingman'], mode: 'mapOnly' },
      [],
    ),
  ).not.toThrow()
})
