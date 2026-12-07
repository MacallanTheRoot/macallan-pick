import { expect, it } from 'vitest'
import { quickMatch } from '../games/quick'
import { decide } from './match'
import { readShare, shareFragment } from './share'

const encoded = (data: unknown) =>
  Buffer.from(JSON.stringify(data)).toString('base64url')
const base = {
  v: 1,
  teams: ['İzmir', 'Ankara'],
  format: 'BO1',
  maps: [['Cobblestone', null, 'B']],
}
it('shares the finished order and sides without uploaded images or workspace data', () => {
  const m = quickMatch(
    base.teams as [string, string],
    'BO1',
    ['de_cbble'],
    'A',
    [],
  )
  m.config.tournamentName = 'İzmir Cup'
  m.config.matchName = 'Final'
  const complete = decide(m, {
    kind: 'side',
    mapId: 'de_cbble',
    team: 'B',
    side: 'ct',
  })
  const token = shareFragment(complete, () => 'Cobblestone').slice(
    '#shared/'.length,
  )
  const result = readShare(token)
  expect(result.event).toBe('İzmir Cup')
  expect(result.title).toBe('Final')
  expect(result.maps).toEqual([['Cobblestone', null, 'B']])
  expect(Object.keys(result)).toEqual([
    'v',
    'teams',
    'format',
    'event',
    'title',
    'maps',
  ])
})
it.each([
  { ...base, v: 2 },
  { ...base, format: 'BO5' },
  { ...base, logo: 'data:image/webp;base64,AAAA' },
  { ...base, teams: ['', 'B'] },
  { ...base, teams: ['a', 'A'] },
  { ...base, maps: [['Dust II', 'B', 'ct']] },
  { ...base, title: '<svg>' },
  { ...base, maps: [['Office', 'A', 'B']] },
])('rejects malformed historical data', (payload) => {
  expect(() => readShare(encoded(payload))).toThrow()
})
it('rejects oversize and malformed URLs and unfinished games', () => {
  expect(() => readShare('A'.repeat(3501))).toThrow()
  expect(() => readShare('%')).toThrow()
  expect(() =>
    shareFragment(
      quickMatch(
        ['A', 'B'],
        'BO3',
        ['de_cbble', 'de_cache', 'de_train'],
        'A',
        [],
      ),
      (id) => id,
    ),
  ).toThrow()
})
