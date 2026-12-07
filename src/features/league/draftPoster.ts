import { marks } from '../cs2/emblems'
import { teamEmblem } from '../cs2/match'
import { imageData } from '../games/team'
import { replay, slots, type Game, type Series } from '../games/league/series'
import type { Draft, Lock } from '../games/league/draft'
import { portraitUrl, type Catalog, type Locale } from './champions'

export async function drawDraftPoster(
  s: Series, games: Game[], catalog: Catalog, locale: Locale,
  t: (key: string, options?: Record<string, unknown>) => string, single: boolean,
) {
  await document.fonts.load('700 44px "Barlow Condensed"')
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  const c = canvas.getContext('2d')
  if (!c) throw Error('pngError')
  const ctx = c
  const paper = '#edf1e9', gold = '#dbbd83', muted = '#aec2cc', line = '#3a5360'
  const byId = new Map(catalog.champions.map((champion) => [champion.id, champion]))
  const pictures = new Map<string, Promise<HTMLImageElement | null>>()
  function load(src?: string) {
    if (!src) return Promise.resolve(null)
    if (!pictures.has(src)) pictures.set(src, (async () => {
      const img = new Image()
      img.src = src
      try { await img.decode(); return img } catch { return null }
    })())
    return pictures.get(src)!
  }
  for (const game of games) {
    for (const id of [...game.draft!.locks.map((lock) => lock.id), ...game.draft!.restricted.map((row) => row.id), ...game.draft!.rules.disabled]) {
      const champion = byId.get(id)
      if (champion) void load(portraitUrl(catalog.version, champion))
    }
  }
  function box(x: number, y: number, w: number, h: number, fill: string) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
  }
  function text(value: string, x: number, y: number, width: number, size: number, color = paper, condensed = false) {
    const family = condensed ? '"Barlow Condensed", system-ui' : 'system-ui'
    const start = size
    do { ctx.font = `700 ${size}px ${family}`; size-- } while (ctx.measureText(value).width > width && size >= Math.min(start, 16))
    ctx.fillStyle = color
    ctx.fillText(value, x, y, width)
  }
  async function logo(src: string | undefined, x: number, y: number, size: number) {
    if (!imageData.safeParse(src).success) return false
    const image = await load(src)
    if (!image) return false
    const ratio = Math.min(size / image.width, size / image.height)
    const w = image.width * ratio, h = image.height * ratio
    ctx.drawImage(image, x + (size - w) / 2, y + (size - h) / 2, w, h)
    return true
  }
  async function tile(id: string, x: number, y: number, size: number, banned = false) {
    const champion = byId.get(id)
    if (!champion) throw Error('pngError')
    const img = await load(portraitUrl(catalog.version, champion))
    box(x, y, size, size, '#293e4a')
    if (img) {
      if (banned) ctx.globalAlpha = .65
      ctx.drawImage(img, x, y, size, size)
      ctx.globalAlpha = 1
    } else text(champion.names[locale].slice(0, 2), x + 4, y + size - 5, size - 8, 18)
    return champion.names[locale]
  }

  const { config } = s
  const { score, champion } = replay(config, s.events)
  const results = games.some((game) => game.winner)
  box(0, 0, 1920, 1080, '#0a1720')
  box(0, 0, 1920, 8, gold)
  const logoReady = await logo(config.tournamentLogo, 64, 32, 96)
  const titleX = logoReady ? 184 : 64
  text(config.tournamentName || t('summary'), titleX, 77, 1250 - titleX, 52, paper, true)
  text([config.stage, config.matchName, config.organizer].filter(Boolean).join(' · '), titleX, 118, 1250 - titleX, 25, muted)
  text(`LEAGUE OF LEGENDS  /  ${config.format}`, 1290, 66, 560, 32, gold, true)
  text([t(config.drafting!.mode), catalog.version, single ? t('gameNumber', { number: games[0].number }) : ''].filter(Boolean).join(' · '), 1290, 105, 560, 27)
  box(64, 147, 1792, 1, line)
  for (const [i, slot] of slots.entries()) {
    const team = config.teams[slot], x = 64 + i * 912
    box(x, 170, 880, 108, '#152b37')
    box(x, 170, 6, 108, team.color)
    if (!await logo(team.logo, x + 24, 183, 80)) {
      ctx.save()
      ctx.translate(x + 24, 183)
      ctx.scale(1.7, 1.7)
      ctx.fillStyle = team.color
      ctx.fill(new Path2D(marks[teamEmblem(team, slot)]), 'evenodd')
      ctx.restore()
    }
    text(team.name, x + 123, 232, 640, 44, paper, true)
    if (results && !single) text(String(score[slot]), x + 790, 232, 60, 44, gold, true)
  }
  if (single) {
    const game = games[0], draft = game.draft!
    const team = (slot: 'A' | 'B') => config.teams[slot].name
    text(game.winner ? t('recordedWinner', { team: team(game.winner) }) : t('draftReady'), 64, 324, 1790, 26, gold)
    for (const [i, slot] of slots.entries()) {
      const x = 64 + i * 912
      text(t(game.blue === slot ? 'blue' : 'red') + ' · ' + t(game.first === slot ? 'first' : 'second'), x, 381, 860, 31)
      for (const [action, y, size] of [['pick', 420, 102], ['ban', 602, 66]] as const) {
        const locks = draft.locks.filter((row) => row.team === slot && row.action === action)
        text(t(action === 'pick' ? 'picks' : 'bans'), x, y - 12, 850, 21, muted)
        for (const [j, entry] of locks.entries()) {
          const left = x + j * 174
          const name = await tile(entry.id, left, y, size, action === 'ban')
          text(name, left, y + size + 25, 164, 20)
          const position = draft.roles.find((r) => r.id === entry.id)
          if (position) text(t('role.' + position.position), left, y + size + 47, 164, 16, muted)
        }
      }
    }
    const restrictionRows = draft.restricted
    const disabled = draft.rules.disabled.length
    box(64, 721, 1792, 1, line)
    text(t('restrictions', { count: restrictionRows.length + disabled }), 64, 756, 1792, 26, muted)
    for (const [i, entry] of restrictionRows.entries()) {
      const x = 64 + i % 16 * 112, y = 775 + Math.floor(i / 16) * 72
      const name = await tile(entry.id, x, y, 38, true)
      text(name, x, y + 55, 109, 15)
      text(t('gameNumber', { number: entry.game }) + ' · ' + (config.teams[entry.team].tag || config.teams[entry.team].name), x + 42, y + 24, 68, 14, muted)
    }
  } else {
    if (champion) text(t('recordedWinner', { team: config.teams[champion].name }), 64, 319, 1792, 26, gold)
    for (const [index, game] of games.entries()) {
      const draft: Draft = game.draft!
      const y = 342 + index * 129
      box(64, y - 8, 1792, 1, line)
      text(t('gameNumber', { number: game.number }), 64, y + 27, 182, 28, gold, true)
      text(t('restrictions', { count: draft.restricted.length + draft.rules.disabled.length }), 64, y + 53, 166, 17, muted)
      for (const [i, slot] of slots.entries()) {
        const x = 244 + i * 808
        text(t(game.blue === slot ? 'blue' : 'red') + ' · ' + t(game.first === slot ? 'first' : 'second') +
          (game.winner === slot ? ' · ' + t('win') : ''), x, y + 21, 760, 21)
        const locks: Lock[] = draft.locks.filter((row) => row.team === slot && row.action === 'pick')
          .concat(draft.locks.filter((row) => row.team === slot && row.action === 'ban'))
        for (const [j, entry] of locks.entries()) {
          const left = x + j * 76 + (j >= 5 ? 16 : 0)
          const name = await tile(entry.id, left, y + 32, 46, j >= 5)
          text(name, left, y + 95, 73, 14, j >= 5 ? muted : paper)
        }
      }
    }
  }
  box(64, 1003, 1792, 1, line)
  text(t('posterCredit'), 64, 1045, 1250, 21, muted)
  text('Macallan Pick', 1480, 1033, 370, 26, gold, true)
  text(t('developerCredit'), 1480, 1059, 370, 17, muted)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(Error('pngError')), 'image/png'),
  )
}
