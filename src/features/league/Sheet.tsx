import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { downloadBlob, downloadJSON } from '../cs2/exchange'
import { shareSeries } from './exchange'
import { marks } from '../cs2/emblems'
import rift from '../../assets/selection.svg'
import {
  evidence,
  opposite,
  replay,
  slots,
  type Event,
  type Series,
  type Slot,
} from '../games/league/series'

const DraftRecap = lazy(() => import('./DraftRecap'))

function printSheet() {
  const closed = document.querySelectorAll<HTMLDetailsElement>('.champ-game-review:not([open]), .champ-restrictions:not([open])')
  closed.forEach((details) => { details.open = true })
  if (closed.length) window.addEventListener('afterprint', () => {
    closed.forEach((details) => { details.open = false })
  }, { once: true })
  window.print()
}

function eventText(s: Series, e: Event, t: (k: string) => string) {
  if (e.kind === 'coin') return t('cs.coin') + ' · ' + t('cs.' + e.face)
  const team = s.config.teams[e.team].name
  if (e.kind === 'draft' || e.kind === 'role') return ''
  return (
    team +
    ' · ' +
    t(
      'league.' +
        (e.kind === 'choose'
          ? e.value
          : e.kind === 'win'
            ? 'recordedWin'
            : 'entitled'),
    )
  )
}
async function image(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
async function poster(s: Series, t: (k: string) => string) {
  await document.fonts.ready
  const { games, score, champion } = replay(s.config, s.events)
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  const c = canvas.getContext('2d')!
  function box(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function label(
    v: string,
    x: number,
    y: number,
    w: number,
    size: number,
    color = '#f0efe5',
  ) {
    c.font = '600 ' + size + 'px system-ui'
    c.fillStyle = color
    c.fillText(v, x, y, w)
  }
  const name = (slot: Slot | null) => (slot ? s.config.teams[slot].name : '—')
  box(0, 0, 1920, 1080, '#121c20')
  box(0, 0, 1920, 8, '#ccaf76')
  label(t('brand'), 68, 82, 650, 42, '#e7cc96')
  label(t('titles.lol') + '   /   ' + s.config.format, 1220, 78, 632, 32)
  const map = await image(rift)
  c.drawImage(map, 68, 140, 308, 308)
  for (const [i, slot] of slots.entries()) {
    const team = s.config.teams[slot],
      y = 140 + i * 158
    box(408, y, 1444, 146, '#203036')
    box(408, y, 8, 146, team.color)
    if (team.logo) {
      const img = await image(team.logo),
        ratio = Math.min(100 / img.width, 100 / img.height)
      c.drawImage(
        img,
        442 + (100 - img.width * ratio) / 2,
        y + 23 + (100 - img.height * ratio) / 2,
        img.width * ratio,
        img.height * ratio,
      )
    } else {
      c.save()
      c.translate(442, y + 22)
      c.scale(2, 2)
      c.fillStyle = team.color
      c.fill(
        new Path2D(marks[team.emblem ?? (slot === 'A' ? 'falcon' : 'spire')]),
        'evenodd',
      )
      c.restore()
    }
    label(team.name, 576, y + 89, 1090, 52)
    if (score.A + score.B > 0) label(String(score[slot]), 1740, y + 92, 70, 64, '#e7cc96')
  }
  label(
    t('league.' + (champion ? 'completed' : 'progress')) +
      '   /   ' +
      t('league.map'),
    68,
    515,
    1784,
    36,
  )
  label(
    t('league.' + s.config.preset) + '  ·  ' + t('league.' + s.config.opening),
    68,
    554,
    1784,
    23,
    '#d9c798',
  )
  const cols = [68, 242, 676, 1110, 1490],
    widths = [140, 406, 406, 348, 362]
  const row = (values: string[], y: number, size: number, color?: string) =>
    values.forEach((v, i) => label(v, cols[i], y, widths[i], size, color))
  row(
    ['game', 'blue', 'red', 'entitled', 'gameWinner'].map((k) =>
      t('league.' + k),
    ),
    609,
    25,
    '#c4cbca',
  )
  games.forEach((g, i) => {
    const y = 653 + 65 * i
    box(68, y - 30, 1784, 1, '#425459')
    row(
      [
        String(g.number),
        name(g.blue),
        name(g.blue ? opposite(g.blue) : null),
        name(g.entitled),
        g.winner
          ? name(g.winner)
          : t(g.blue && g.first ? 'league.planned' : 'league.awaiting'),
      ],
      y,
      26,
    )
    if (g.blue && g.first) {
      label(
        t('league.' + (g.blue === g.first ? 'first' : 'second')),
        cols[1],
        y + 23,
        widths[1],
        19,
        '#a5cfe5',
      )
      label(
        t('league.' + (g.blue === g.first ? 'second' : 'first')),
        cols[2],
        y + 23,
        widths[2],
        19,
        '#ecafa7',
      )
    } else if (g.first)
      label(t('league.first') + ' · ' + name(g.first), cols[1], y + 23, 820, 19)
  })
  label(t('league.posterCredit'), 68, 997, 1784, 23, '#d9c798')
  label(t('ux.riot'), 68, 1040, 1784, 20, '#c4cbca')
  return new Promise<Blob>((ok, fail) =>
    canvas.toBlob((blob) => (blob ? ok(blob) : fail(Error())), 'image/png'),
  )
}

export function LeagueSheet({ s, archived = false, readOnly = false }: { s: Series; archived?: boolean; readOnly?: boolean }) {
  const { t } = useTranslation(),
    [msg, status] = useState(''),
    [busy, setBusy] = useState(false),
    [share, setShare] = useState(''),
    [shareError, setShareError] = useState(false)
  const { games, score, champion } = replay(s.config, s.events),
    c = s.config
  const name = (id: Slot | null) => (id ? c.teams[id].name : '—')
  let gameNumber = 1
  const history = s.events.flatMap((e) => {
    if (e.kind === 'draft' || e.kind === 'role') return []
    const line =
      t('league.game') + ' ' + gameNumber + ' · ' + eventText(s, e, t)
    if (e.kind === 'win') gameNumber++
    return [line]
  })
  const assignments = games.map((g) => ({
    number: g.number, map: g.map, entitled: g.entitled, blue: g.blue, first: g.first, winner: g.winner,
    category: g.category,
    red: g.blue ? opposite(g.blue) : null,
    second: g.first ? opposite(g.first) : null,
    state: g.winner ? 'played' : g.blue && g.first ? 'planned' : 'awaiting',
  }))
  const report = [
    t('titles.lol') + ' · ' + c.format + ' · ' + t('league.' + c.preset),
    [c.tournamentName, c.stage, c.matchName, c.organizer].filter(Boolean).join(' · '),
    name('A') + (score.A + score.B ? ' ' + score.A + ' – ' + score.B + ' ' : ' / ') + name('B'),
    t('league.' + c.opening),
    ...assignments.map((g) =>
      [
        t('league.game') + ' ' + g.number,
        t('league.map'),
        ...(['blue', 'red', 'first', 'second'] as const).map(
          (k) => t('league.' + k) + ' · ' + name(g[k]),
        ),
        t('league.entitled') + ' · ' + name(g.entitled),
        g.winner
          ? t('league.gameWinner') + ' · ' + name(g.winner)
          : t('league.' + g.state),
      ].join(' / '),
    ),
    ...history,
  ].join('\n')
  return (
    <section className="league-panel league-sheet">
      <div className="league-heading">
        <h2>{t('league.seriesSheet')}</h2>
        <span>{c.format}</span>
      </div>
      <p>
        {t('league.' + c.preset)} · {t('league.' + c.opening)}
      </p>
      {c.preset !== 'custom' && (
        <a href={evidence[c.preset].url}>{t('league.rulebook')}</a>
      )}
      <ol className="league-games">
        {assignments.map((g) => (
          <li key={g.number}>
            <div>
              <strong>
                {t('league.game')} {g.number}
              </strong>{' '}
              · {t('league.' + g.state)} · {t('league.map')}
            </div>
            <p>
              {t('league.entitled')} · {name(g.entitled)}
              {g.category && ' · ' + t('champ.category.' + g.category)}
            </p>
            <div className="league-pair">
              {(['blue', 'red'] as const).map((k) => (
                <p key={k} className={'side-' + k}>
                  {t('league.' + k)} · <b>{name(g[k])}</b>
                  {g[k] &&
                    g.first &&
                    ' / ' +
                      t('league.' + (g[k] === g.first ? 'first' : 'second'))}
                </p>
              ))}
            </div>
            {!g.blue && g.first && (
              <p>
                {t('league.first')} · {name(g.first)} / {t('league.second')} ·{' '}
                {name(g.second)}
              </p>
            )}
            {g.winner && (
              <b>
                {t('league.gameWinner')} · {name(g.winner)}
              </b>
            )}
          </li>
        ))}
      </ol>
      {c.drafting && <Suspense fallback={<p role="status">{t('champ.loading')}</p>}>
        <DraftRecap s={s} archived={archived} readOnly={readOnly} />
      </Suspense>}
      <details>
        <summary>{t('league.history')}</summary>
        <ol>
          {history.map((v, i) => (
            <li key={i}>{v}</li>
          ))}
        </ol>
      </details>
      {!readOnly && <div className="tools no-print">
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(report)
              status('copied')
            } catch {
              status('copyFailed')
            }
          }}
        >
          {t('cs.copy')}
        </button>
        <button
          onClick={() =>
            downloadJSON(
              {
                schemaVersion: 1,
                game: 'lol',
                series: s,
                assignments,
                score,
                champion,
              },
              'macallan-league.json',
            )
          }
        >
          {t('cs.json')}
        </button>
        {!c.drafting && <button
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              downloadBlob(await poster(s, t), 'macallan-league.png')
              status('pngSaved')
            } catch {
              status('pngFailed')
            } finally {
              setBusy(false)
            }
          }}
        >
          {t('cs.png')}
        </button>}
        <button onClick={() => downloadBlob(new Blob([report], { type: 'text/plain;charset=utf-8' }), 'macallan-league.txt')}>{t('champ.text')}</button>
        <button disabled={!games.some((game) => game.blue && game.first)} onClick={() => {
          setShareError(false)
          try {
            const url = new URL(shareSeries(s), location.href).href
            setShare(url)
            void navigator.clipboard?.writeText(url).catch(() => {})
          } catch { setShareError(true) }
        }}>{t('champ.share')}</button>
        <button onClick={printSheet}>{t('cs.print')}</button>
      </div>}
      {share && <p className="no-print"><label>{t('champ.shareLabel')}<input readOnly value={share} onFocus={(event) => event.currentTarget.select()} /></label></p>}
      {shareError && <p role="alert">{t('champ.shareError')}</p>}
      {msg && <p className="no-print" role="status">{t('cs.' + msg)}</p>}
    </section>
  )
}
