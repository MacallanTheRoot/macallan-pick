import { decodeShare, encodeShare } from '../broadcast/shareToken'
import { z } from 'zod'
import { isComplete, teamFor, type Match } from './match'
import { replay } from '../veto/series'

const label = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[^<>\p{Cc}]+$/u)
const slot = z.enum(['A', 'B'])
const payload = z
  .object({
    v: z.literal(1),
    teams: z.tuple([label, label]),
    format: z.enum(['BO1', 'BO3', 'BO5']),
    event: label.optional(),
    title: label.optional(),
    stage: label.optional(),
    maps: z
      .array(
        z.tuple([
          label,
          slot.nullable(),
          z.enum(['A', 'B', 'knife', 'mapOnly']),
        ]),
      )
      .min(1)
      .max(5),
  })
  .strict()
  .refine(
    (p) =>
      p.maps.length === Number(p.format.slice(-1)) &&
      p.teams[0].toLowerCase() !== p.teams[1].toLowerCase() &&
      p.maps.every((m, i) => (m[1] === null) === (i === p.maps.length - 1)),
  )
export function shareFragment(m: Match, name: (id: string) => string) {
  if (!isComplete(m)) throw new Error('invalidImport')
  const data = payload.parse({
    v: 1,
    teams: [teamFor(m, 'A').name, teamFor(m, 'B').name],
    format: m.config.format,
    event: m.config.tournamentName?.trim() || undefined,
    title: m.config.matchName?.trim() || undefined,
    stage: m.config.stage?.trim() || undefined,
    maps: replay(m.config, m.config.pool, m.decisions).maps.map((map) => [
      name(map.mapId),
      map.owner,
      map.ct ?? (map.knife ? 'knife' : 'mapOnly'),
    ]),
  })
  return '#shared/' + encodeShare(data)
}

export function readShare(token: string) {
  return payload.parse(decodeShare(token))
}
