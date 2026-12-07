import { usePreferences } from '../preferences/preferences'
import { defaults } from './match'
import { useState } from 'react'
import { queues, queueMaps, allMaps, type Queue } from '../games/cs2'
import { Input } from '../../components/ui/input'
import { useWorkspace } from './state'
import { CoinArena } from '../coin/CoinArena'
import { CoinHistory, useCoinHistory } from '../coin/CoinHistory'
import { drawCoinFace } from '../coin/random'
import { useCoinMotion } from '../coin/useCoinMotion'
import { Photo, useText } from './UI'

// Reject the incomplete interval so every index has exactly the same probability.
function draw(size: number) {
  const limit = 2 ** 32 - (2 ** 32 % size)
  const value = new Uint32Array(1)
  do {
    crypto.getRandomValues(value)
  } while (value[0] >= limit)
  return value[0] % size
}
export default function Utilities({
  tool,
}: {
  tool: 'coin' | 'randomMap' | 'randomSide'
}) {
  const { t } = useText()
  const { w } = useWorkspace()
  const history = useCoinHistory('cs2')
  const sourceTeams = w.match?.config.teams ?? w.draft.teams
  const design = usePreferences((prefs) => prefs.coin)
  const [names, setNames] = useState([
    w.match?.config.teams.A.name ||
      w.draft.teams.A.name ||
      defaults.teams.A.name,
    w.match?.config.teams.B.name ||
      w.draft.teams.B.name ||
      defaults.teams.B.name,
  ])
  const [coinError, setCoinError] = useState(false)
  const [queue, setQueue] = useState('competitive')
  const [result, setResult] = useState<{
    index: number
    names: string[]
  }>()
  const { flight, tossId, moving, start, busy } = useCoinMotion('cs2')
  const pool = queues.includes(queue as Queue)
    ? queueMaps(queue as Queue)
    : allMaps(w.custom).filter((m) =>
        w.pools.find((p) => 'saved/' + p.name === queue)?.ids.includes(m.id),
      )
  const coin = tool === 'coin',
    map = tool === 'randomMap'
  function roll() {
    if (busy()) return
    let index: number
    try {
      index = coin ? (drawCoinFace() === 'heads' ? 0 : 1) : draw(map ? pool.length : 2)
      setCoinError(false)
    } catch (error) {
      if (!coin) throw error
      setCoinError(true)
      return
    }
    setResult({
      index,
      names: names.map(
        (n, i) => n.trim() || defaults.teams[i ? 'B' : 'A'].name,
      ),
    })
    if (coin) {
      history.record(index ? 'tails' : 'heads')
      start(result ? result.index ? 'tails' : 'heads' : null)
    }
  }
  return (
    <div className="studio utility">
      <p className="kicker">{t('cs2')}</p>
      <h1>{t('tool_' + tool)}</h1>
      <div className={'utility-body' + (coin ? ' utility-coins' : '')}>
        {map ? (
          <label>
            {t('selectedPool')}
            <select
              value={queue}
              onChange={(e) => {
                setQueue(e.target.value)
                setResult(undefined)
              }}
            >
              {queues.map((q) => (
                <option key={q} value={q}>
                  {t(q === 'competitive' ? 'matchmaking' : q)}
                </option>
              ))}
              {w.pools.map((p) => (
                <option key={p.name} value={'saved/' + p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        ) : !coin && (
          <div className="quick-fields">
            {names.map((n, i) => (
              <label key={i}>
                {t(i ? 'teamB' : 'teamA')}
                <Input
                  maxLength={48}
                  value={n}
                  onChange={(e) => {
                    setNames(
                      names.map((v, j) => (j === i ? e.target.value : v)),
                    )
                    setResult(undefined)
                  }}
                />
              </label>
            ))}
          </div>
        )}
        {coin && (
          <CoinArena
            face={result ? (result.index ? 'tails' : 'heads') : null}
            flight={flight} tossId={tossId} design={design}
            teams={{ A: { ...sourceTeams.A, name: names[0] }, B: { ...sourceTeams.B, name: names[1] } }}
            editName={(slot, value) => {
              setNames(names.map((n, i) => i === (slot === 'A' ? 0 : 1) ? value : n))
              setResult(undefined)
            }}
          />
        )}
        {coinError && <p role="alert">{t('coinUnavailable')}</p>}
        {coin && moving && <p className="utility-status" role="status">{t('spinning')}</p>}
        {result && !moving && (
          <div role="status" className="utility-result">
            {map ? (
              <>
                <Photo map={pool[result.index]} />
                <h2>{pool[result.index].name}</h2>
              </>
            ) : coin ? (
              <h2>
                {t(result.index ? 'tails' : 'heads')} ·{' '}
                {result.names[result.index]}
              </h2>
            ) : (
              <>
                <p className="ct">CT · {result.names[result.index]}</p>
                <p className="terror">T · {result.names[1 - result.index]}</p>
              </>
            )}
          </div>
        )}
        <button className="action" disabled={moving} onClick={roll}>
          {t(result ? 'again' : coin ? 'flip' : map ? 'drawMap' : 'drawSides')}
        </button>
        {coin && <CoinHistory history={history} moving={moving} />}
      </div>
    </div>
  )
}
