import { z } from 'zod'
import { catalog, customMapSchema } from '../games/cs2'
import type { Workspace } from './match'

const plainName = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^<>]+$/)
const portableMap = customMapSchema
  .omit({ image: true })
  .extend({ name: plainName.max(60) })
  .strict()
const poolFile = z
  .object({
    version: z.literal(1),
    game: z.literal('cs2'),
    name: plainName.max(48),
    ids: z.array(z.string().max(80)).min(1).max(2048),
    custom: z.array(portableMap).max(2048),
  })
  .strict()

export function exportPool(w: Workspace, name: string, ids: string[]) {
  const custom = w.custom
    .filter((m) => ids.includes(m.id))
    .map(({ id, name, mode, workshop }) => ({ id, name, mode, workshop }))
  return poolFile.parse({ version: 1, game: 'cs2', name, ids, custom })
}

export function importPool(w: Workspace, text: string): Workspace {
  if (text.length > 512000) throw new Error('invalidImport')
  const p = poolFile.parse(JSON.parse(text))
  if (w.pools.some((v) => v.name.toLowerCase() === p.name.toLowerCase()))
    throw new Error('poolExists')
  const ids = new Set(p.ids)
  const localIds = new Set(p.custom.map((m) => m.id))
  const known = new Set([...catalog.map((m) => m.id), ...localIds])
  if (
    ids.size !== p.ids.length ||
    localIds.size !== p.custom.length ||
    p.ids.some((id) => !known.has(id)) ||
    p.custom.some((m) => !ids.has(m.id))
  )
    throw new Error('invalidImport')
  const additions = p.custom.filter((m) => {
    const existing = w.custom.find((v) => v.id === m.id)
    if (
      existing &&
      (existing.name !== m.name ||
        existing.mode !== m.mode ||
        existing.workshop !== m.workshop)
    )
      throw new Error('invalidImport')
    return !existing
  })
  return {
    ...w,
    custom: [...w.custom, ...additions],
    pools: [...w.pools, { name: p.name, ids: p.ids }],
  }
}
