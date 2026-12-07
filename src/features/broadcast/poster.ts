import { marks } from '../cs2/emblems'
import { teamEmblem } from '../cs2/match'
import { imageData, type TeamIdentity } from '../games/team'
import type { Slot } from '../veto/series'

async function pixels(source: string, approved: (source: string) => boolean) {
  if (
    !imageData.safeParse(source).success &&
    !approved(source)
  )
    throw new Error('badImage')
  const img = new Image()
  img.src = source
  await img.decode()
  return img
}
type Brand = {
  tournamentName?: string
  stage?: string
  matchName?: string
  organizer?: string
  tournamentLogo?: string
}
type Artwork = { name: string; image?: string; thumbnail?: string }
type Card = { artwork: Artwork; selection: string; sides?: [string, string]; note?: string }
export type Poster = {
  brand: Brand
  teams: Record<Slot, TeamIdentity>
  format: string
  game: 'cs2' | 'valorant'
  cards: Card[]
}
export function prefetchPoster(brand: Brand, teams: Poster['teams'], maps: Artwork[], approved: (source: string) => boolean) {
  const alternatives = new Map(maps.map((map) => [map.image, map.thumbnail]))
  const inputs = [...alternatives.keys(), brand.tournamentLogo, ...Object.values(teams).map((team) => team.logo)]
  return new Map(
    inputs
      .filter((src): src is string => !!src)
      .map((src) => [
        src,
        pixels(src, approved).catch(() => {
          const alternate = alternatives.get(src)
          return alternate ? pixels(alternate, approved).catch(() => null) : null
        }),
      ]),
  )
}
export async function renderSeriesPoster(
  poster: Poster,
  t: (key: string) => string,
  images: ReturnType<typeof prefetchPoster>,
) {
  const { brand, teams, cards, game, format } = poster
  const valorant = game === 'valorant'
  await document.fonts.load('700 56px "Barlow Condensed"')
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  const c = canvas.getContext('2d')
  if (!c) throw new Error('pngFailed')
  const context = c
  function box(x: number, y: number, w: number, h: number, color: string) {
    context.fillStyle = color
    context.fillRect(x, y, w, h)
  }
  function label(
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    width: number,
    condensed = false,
  ) {
    context.font =
      '700 ' +
      size +
      'px ' +
      (condensed ? '"Barlow Condensed", sans-serif' : 'system-ui')
    context.fillStyle = color
    context.fillText(value, x, y, width)
  }
  // Wrap even an unbroken team tag. All allowed names fit in the allotted rows.
  function fit(
    value: string,
    x: number,
    y: number,
    width: number,
    size: number,
    color: string,
    rows: number,
  ) {
    for (let font = size; font >= 13; font--) {
      context.font = '700 ' + font + 'px "Barlow Condensed", sans-serif'
      const lines: string[] = []
      let line = ''
      for (const word of value.trim().split(/\s+/)) {
        const joined = line ? line + ' ' + word : word
        if (context.measureText(joined).width <= width) {
          line = joined
          continue
        }
        if (line) lines.push(line)
        line = ''
        for (const ch of word) {
          if (line && context.measureText(line + ch).width > width) {
            lines.push(line)
            line = ''
          }
          line += ch
        }
      }
      if (line) lines.push(line.trim())
      if (lines.length <= rows || font === 13) {
        context.fillStyle = color
        lines.forEach((s, i) => context.fillText(s, x, y + i * (font + 2), width))
        break
      }
    }
  }
  const gold = valorant ? '#ff7d87' : '#e6be78',
    white = '#f5f3ec',
    muted = '#bdc5c1'
  function placeLogo(img: HTMLImageElement, x: number, y: number, size: number) {
    const scale = Math.min(size / img.width, size / img.height)
    const w = img.width * scale, h = img.height * scale
    context.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h)
  }
  box(0, 0, 1920, 1080, valorant ? '#101923' : '#151719')
  box(0, 0, 1920, 8, gold)
  const { tournamentName, stage, matchName, organizer, tournamentLogo } = brand
  const logo = tournamentLogo && await images.get(tournamentLogo)
  const titleX = logo ? 195 : 64
  if (logo) placeLogo(logo, 64, 40, 104)
  fit(tournamentName?.trim() || matchName?.trim() || t('plannedSeries'), titleX, 80, 1250 - titleX, 51, white, 2)
  fit([stage, tournamentName && matchName, organizer].filter(Boolean).join(' · '), titleX, 163, 1250 - titleX, 25, muted, 1)
  label(valorant ? 'VALORANT' : 'COUNTER-STRIKE 2', 1400, 73, 33, gold, 455, true)
  label(format, 1400, 116, 38, white, 455, true)
  box(64, 189, 1792, 1, '#4c4a41')
  for (const [i, slot] of (['A', 'B'] as const).entries()) {
    const team = teams[slot],
      x = 64 + i * 920
    box(x, 210, 872, 135, '#222628')
    box(x, 210, 5, 135, team.color)
    const img = team.logo && (await images.get(team.logo))
    if (img) {
      placeLogo(img, x + 24, 230, 96)
    } else {
      c.save()
      c.translate(x + 23, 226)
      c.scale(2.2, 2.2)
      c.fillStyle = team.color
      c.fill(new Path2D(marks[teamEmblem(team, slot)]), 'evenodd')
      c.restore()
    }
    fit(team.name, x + 143, 272, 700, 48, white, 2)
  }
  label(t('mapOrder'), 64, 399, 38, white, 1300, true)
  const single = cards.length === 1
  const gap = 12
  const width = (1792 - (cards.length - 1) * gap) / cards.length
  for (const [i, entry] of cards.entries()) {
    const map = entry.artwork
    const x = 64 + i * (width + gap), y = 425
    const photoWidth = single ? 1110 : width
    const photoHeight = single ? 532 : 236
    const textX = single ? x + photoWidth + 42 : x + 18
    const textY = single ? y + 133 : y + photoHeight + 66
    const textWidth = single ? width - photoWidth - 82 : width - 36
    box(x, y, width, 532, valorant ? '#202c36' : '#252725')
    const img = map.image && await images.get(map.image)
    if (img) {
      const scale = Math.max(photoWidth / img.width, photoHeight / img.height)
      c.save()
      c.beginPath()
      c.rect(x, y, photoWidth, photoHeight)
      c.clip()
      c.drawImage(img, x + (photoWidth - img.width * scale) / 2,
        y + (photoHeight - img.height * scale) / 2, img.width * scale, img.height * scale)
      c.restore()
    } else {
      box(x, y, photoWidth, photoHeight, '#2e3737')
      c.save()
      c.strokeStyle = '#566564'
      c.translate(x + 18, y + 18)
      c.scale((photoWidth - 36) / 160, (photoHeight - 36) / 90)
      c.stroke(new Path2D('M0 20h34L59 0m-4 90 24-23h47l34-25M0 35h42l27-24h45v15l22 17-15 19H70L45 81H0m11-37h37l28-25h29v12l19 14-7 8H66L41 72H11z M76 19v17l12 17m-21 0V34m38-3H88v13h34'))
      c.restore()
      label(t('noPhoto'), x + 26, y + photoHeight - 27, 23, white, photoWidth - 52)
    }
    box(x, y, 70, 57, '#191b1a')
    label(String(i + 1).padStart(2, '0'), x + 15, y + 40, 37, gold, 50, true)
    fit(map.name, textX, textY, textWidth, single ? 68 : 43, white, 2)
    fit(entry.selection,
      textX, textY + (single ? 97 : 72), textWidth, single ? 36 : 24, gold, 2)
    if (entry.sides) {
      const sidesY = textY + (single ? 188 : 135)
      fit(entry.sides[0], textX, sidesY, textWidth, single ? 34 : 24, '#b4dcfb', 2)
      fit(entry.sides[1], textX, sidesY + 56, textWidth, single ? 34 : 24, '#f3cf94', 2)
    } else {
      fit(entry.note ?? '', textX, textY + (single ? 188 : 142), textWidth, 24, muted, 2)
    }
  }
  box(64, 985, 1792, 1, '#5b685d')
  label(t('posterCredit'), 64, 1035, 24, muted, 1250)
  label(valorant ? 'Macallan Pick  /  VALORANT' : 'Macallan Pick  /  CS2', 1500, 1035, 26, gold, 360, true)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('pngFailed'))),
      'image/png',
    ),
  )
}
