import { z } from 'zod'
import { decodeShare, encodeShare } from '../broadcast/shareToken'
import { validateExchangeImages } from '../broadcast/exchangeFiles'
import { complete, configSchema, review, teamFor, validateConfig, validateMatch, type Config, type Match } from '../games/valorant/match'
import { mapSchema, poolSchema, slotSchema } from '../games/valorant/series'
import { formats } from '../games/rules'

const header = { game: z.literal('valorant'), schemaVersion: z.literal(1) }
const document = z.discriminatedUnion('kind', [
  z.object({ ...header, kind: z.literal('configuration'), config: configSchema }).strict(),
  z.object({ ...header, kind: z.literal('result'), match: z.unknown() }).strict(),
])
export const exportConfig = (config: Config) => ({ game: 'valorant', schemaVersion: 1, kind: 'configuration', config })
export const exportMatch = (match: Match) => ({ game: 'valorant', schemaVersion: 1, kind: 'result', match })
export async function importFile(file: File) {
  if (file.size > 1_000_000) throw Error('invalidImport')
  const data = document.parse(JSON.parse(await file.text()))
  const match = data.kind === 'result' ? validateMatch(data.match) : undefined
  if (match && !complete(match)) throw Error('invalidImport')
  const config = data.kind === 'configuration' ? validateConfig(data.config) : match!.config
  const teams = Object.values(config.teams)
  const labels = [...teams.flatMap((team) => [team.name, team.tag]), config.tournamentName, config.matchName, config.stage, config.organizer]
  if (labels.some((label) => label && /[<>\p{Cc}]/u.test(label))) throw Error('invalidImport')
  await validateExchangeImages(new Set([config.tournamentLogo, ...teams.map((team) => team.logo)]))
  return { config, match }
}

const label = z.string().trim().min(1).max(80).regex(/^[^<>\p{Cc}]+$/u)
const share = z.object({
  v: z.literal(1),
  game: z.literal('valorant'),
  teams: z.tuple([label, label]),
  format: z.enum(formats),
  event: label.optional(),
  match: label.optional(),
  stage: label.optional(),
  maps: z.array(z.object({ map: mapSchema, pick: slotSchema.nullable(), attack: slotSchema }).strict()).min(1).max(5),
}).strict().refine((p) => p.maps.length === Number(p.format.slice(-1)) &&
  p.teams[0].toLowerCase() !== p.teams[1].toLowerCase() &&
  p.maps.every(({ pick }, i) => (pick === null) === (i === p.maps.length - 1)) &&
  poolSchema.safeParse(p.maps.map(({ map }) => map)).success,
)

export function shareLink(match: Match) {
  if (!complete(match) || !match.roleA) throw Error('invalidMatch')
  const { config } = match
  const { maps } = review(match)
  const token = encodeShare(share.parse({
    v: 1, game: 'valorant', format: config.rules.format,
    teams: [teamFor(match, 'A').name, teamFor(match, 'B').name],
    event: config.tournamentName?.trim() || undefined,
    match: config.matchName?.trim() || undefined,
    stage: config.stage?.trim() || undefined,
    maps: maps.map((entry) => ({
      map: config.rules.pool.find(({ id }) => id === entry.mapId)!,
      pick: entry.owner, attack: entry.attack,
    })),
  }))
  return '#/valorant/shared/' + token
}
export function readShare(token: string) {
  return share.parse(decodeShare(token))
}
