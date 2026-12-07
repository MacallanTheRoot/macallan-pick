import snapshot from '../../data/cs2-catalog.json'
import { z } from 'zod'
import { imageData } from './team'
export { imageData } from './team'
export function workshopUrl(value: string) {
  try {
    const url = new URL(value)
    return (
      url.origin === 'https://steamcommunity.com' &&
      !url.username &&
      !url.password &&
      /^\/sharedfiles\/filedetails\/?$/.test(url.pathname) &&
      /^\d+$/.test(url.searchParams.get('id') ?? '')
    )
  } catch {
    return false
  }
}
export const customMapSchema = z.object({
  id: z.string().regex(/^local-[\da-f-]{36}$/),
  name: z.string().trim().min(1).max(60),
  mode: z.enum(['defusal', 'hostage', 'wingman', 'arms', 'rush', 'other']),
  image: imageData.optional(),
  workshop: z.string().max(512).refine(workshopUrl).optional(),
})
export type CustomMap = z.infer<typeof customMapSchema>
export interface CatalogMap {
  id: string
  name: string
  mode: string
  tags: string[]
  image?: string
  workshop?: string
  thumbnail?: string
  emblem?: string
  levelId?: string
  aliases?: string[]
  sources?: string[]
}
export const catalog: CatalogMap[] = snapshot.maps.map((m) => ({
  ...m,
  emblem: m.emblemSource ? import.meta.env.BASE_URL + 'map-emblems/' + m.id + '.webp' : undefined,
  thumbnail: m.imageSource
    ? import.meta.env.BASE_URL + 'maps/thumbs/' + m.id + '.webp'
    : undefined,
  image: m.imageSource
    ? import.meta.env.BASE_URL + 'maps/' + m.id + '.webp'
    : undefined,
}))
export const queues = ['competitive', 'premier', 'active', 'wingman'] as const
export type Queue = (typeof queues)[number]
export function queueMaps(queue: Queue) {
  return catalog.filter(
    (map) => !map.tags.includes('archived') && map.tags.includes(queue),
  )
}
export const activeDuty = queueMaps('active').map((m) => m.id)
export const premier = queueMaps('premier').map((m) => m.id)
export const competitive = queueMaps('competitive').map((m) => m.id)
export function allMaps(custom: CustomMap[]): CatalogMap[] {
  return [...catalog, ...custom.map((m) => ({ ...m, tags: ['custom'] }))]
}

export function matchesSearch(map: CatalogMap, query: string) {
  const fold = (value: string) =>
    value
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\p{L}\p{N}]/gu, '')
  return [map.name, map.id, ...(map.aliases ?? [])].some((value) =>
    fold(value).includes(fold(query)),
  )
}
export const catalogVerifiedAt = snapshot.verifiedAt
