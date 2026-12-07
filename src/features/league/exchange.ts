import { z } from 'zod'
import { checkRecord, configSchema, replay, type Event, type Series } from '../games/league/series'
import { validateExchangeImages } from '../broadcast/exchangeFiles'
import { decodeShare, encodeShare } from '../broadcast/shareToken'
import { positionNames } from '../games/league/draft'

const envelope = z.object({
  schemaVersion: z.literal(1),
  game: z.literal('lol'),
  series: z.unknown(),
})
function safeLabels(s: Series) {
  const { teams, tournamentName, matchName, stage, organizer } = s.config
  if ([teams.A.name, teams.B.name, teams.A.tag, teams.B.tag, tournamentName, matchName, stage, organizer]
      .some((value) => value && /[<>\p{Cc}]/u.test(value))) throw Error('invalidImport')
}
export async function importSeries(file: File) {
  if (file.size > 1_100_000) throw Error('invalidImport')
  const raw = envelope.parse(JSON.parse(await file.text()))
  const series = checkRecord(raw.series)
  safeLabels(series)
  const { teams, tournamentLogo } = series.config
  await validateExchangeImages(new Set([teams.A.logo, teams.B.logo, tournamentLogo]))
  return series
}

const pack = z.object({
  v: z.literal(1),
  game: z.literal('lol'),
  id: z.uuid(),
  created: z.iso.datetime(),
  config: configSchema,
  log: z.string().max(1600),
}).strict()

const values = ['blue', 'red', 'first', 'second'] as const
function encodeEvent(event: Event) {
  if (event.kind === 'coin') return event.face === 'heads' ? 'H' : 'T'
  if (event.kind === 'entitle') return 'e' + event.team
  if (event.kind === 'win') return 'w' + event.team
  if (event.kind === 'choose') return 'c' + event.team + values.indexOf(event.value)
  if (event.kind === 'draft') return (event.action === 'ban' ? 'b' : 'p') + event.team + event.id
  return 'r' + event.team + positionNames.indexOf(event.position) + event.id
}
function decodeEvent(value: string): Event {
  if (value === 'H' || value === 'T') return { kind: 'coin', face: value === 'H' ? 'heads' : 'tails' }
  const [key, team, digit] = value
  if (team !== 'A' && team !== 'B') throw Error('invalidImport')
  if (/^[ew][AB]$/.test(value)) return { kind: key === 'e' ? 'entitle' : 'win', team }
  if (/^c[AB][0-3]$/.test(value)) return { kind: 'choose', team, value: values[Number(digit)] }
  if (/^[bp][AB][1-9]\d{0,5}$/.test(value)) return { kind: 'draft', action: key === 'b' ? 'ban' : 'pick', team, id: value.slice(2) }
  if (/^r[AB][0-4][1-9]\d{0,5}$/.test(value))
    return { kind: 'role', team, position: positionNames[Number(digit)], id: value.slice(3) }
  throw Error('invalidImport')
}
function stripLogos(config: Series['config']) {
  const { teams, drafting } = config
  return { ...config, teams: { A: { ...teams.A, logo: undefined }, B: { ...teams.B, logo: undefined } },
    tournamentLogo: undefined, drafting: drafting && { ...drafting, timer: 0 } }
}
export function shareSeries(series: Series) {
  const { id, created, events } = series
  const { games } = replay(series.config, events)
  if (!games.some((g) => g.blue && g.first)) throw Error('invalidImport')
  safeLabels(series)
  const data = pack.parse({ v: 1, game: 'lol', id, created, config: stripLogos(series.config), log: events.map(encodeEvent).join('.') })
  return '#/league/shared/' + encodeShare(data)
}
export function readSeriesShare(token: string) {
  const { id, created, config, log } = pack.parse(decodeShare(token))
  if (config.teams.A.logo || config.teams.B.logo || config.tournamentLogo || config.drafting?.timer)
    throw Error('invalidImport')
  const series = checkRecord({ version: 1, id, created, config, events: log ? log.split('.').map(decodeEvent) : [] })
  safeLabels(series)
  return series
}
