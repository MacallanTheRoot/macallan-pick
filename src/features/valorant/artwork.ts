import type { MapEntry } from '../games/valorant/series'

const files = import.meta.glob<string>('../../../artifacts/publisher-art/valorant/*.webp', {
  query: '?url', import: 'default', eager: true,
})
export function art(id: string, width: 360 | 720 | 900) {
  return files[`../../../artifacts/publisher-art/valorant/${id}-${width}.webp`]
}
export function mapArtwork(map: MapEntry) {
  return { ...map, image: art(map.id, map.id === 'summit' ? 900 : 720), thumbnail: art(map.id, 360) }
}
export function approvedImage(source: string) {
  return Object.values(files).includes(source)
}
