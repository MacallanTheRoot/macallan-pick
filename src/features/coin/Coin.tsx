import { Component, lazy, Suspense, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import type { CoinDesign } from '../games/coinDesign'
import type { TeamIdentity } from '../games/team'
import { marks } from '../cs2/emblems'
import { teamEmblem } from '../cs2/match'
import { useText } from '../cs2/UI'
import { usePreferences } from '../preferences/preferences'
import { coinTiming, type CoinFace, type CoinFlight } from './timing'
import { supportsCoinWebGL } from './webgl'
import './coin.css'

const Scene = lazy(() => import('./Scene'))

class SceneBoundary extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.fail() }
  render() { return this.state.failed ? null : this.props.children }
}

export function Coin({
  face,
  flight,
  tossId,
  game = 'cs2',
  design = 'game',
  teams,
}: {
  face: CoinFace | null
  flight: CoinFlight | null
  tossId?: number
  game?: 'cs2' | 'league' | 'valorant'
  design?: CoinDesign
  teams?: Record<'A' | 'B', TeamIdentity>
}) {
  const { t } = useText()
  const presentation = usePreferences((prefs) => prefs.coinPresentation)
  const [supports3D, setSupports3D] = useState(false)
  useEffect(() => {
    if (presentation === '3d') setSupports3D(supportsCoinWebGL())
  }, [presentation])
  const model = design === 'classic' ? 'classic' : game
  const [view, setView] = useState<{ model: string; state: 'ready' | 'failed'; at?: number }>()
  const state = view?.model === model ? view.state : undefined
  const moving = flight !== null
  const canRender = presentation === '3d' && supports3D && state !== 'failed'
  const renderScene = canRender && (!moving || state === 'ready')
  const visible = canRender && state === 'ready' && (!flight || (view?.at ?? Infinity) <= flight.started + 145)
  const mode = visible ? '3d' : canRender && !state ? 'loading' : 'lightweight'
  return (
    <div className="coin-stage" data-coin-game={game} data-coin-design={design}
      data-coin-renderer={mode} data-phase={moving ? 'flipping' : face ? 'revealed' : 'ready'}
      data-toss-id={tossId}
      data-displayed-face={moving ? undefined : face ?? 'heads'}
      aria-hidden="true">
      {renderScene && <div className="coin-model" data-visible={visible}>
        <SceneBoundary key={model} fail={() => setView({ model, state: 'failed' })}>
          <Suspense fallback={null}>
            <Scene key={model} model={model} face={moving && !visible ? null : face} flight={visible ? flight : null} teams={teams} design={design}
              onReady={() => setView({ model, state: 'ready', at: performance.now() })}
              onFailure={() => setView({ model, state: 'failed' })} />
          </Suspense>
        </SceneBoundary>
      </div>}
      <div
        key={flight?.id ?? "settled"}
        data-face={moving ? undefined : face}
        aria-hidden="true"
        data-model-visible={visible}
        style={moving ? { '--toss-duration': coinTiming.reveal + 'ms', '--landing': face === 'tails' ? '887deg' : '707deg', '--launch-angle': flight.from === 'tails' ? '167deg' : '-13deg' } as CSSProperties : undefined}
        className={
          'mint ' + (moving ? 'spinning' : face === 'tails' ? 'reverse' : '')
        }
      >
        {(['heads', 'tails'] as const).map((side) => {
          const slot = side === 'heads' ? 'A' : 'B'
          const team = design === 'classic' ? undefined : teams?.[slot]
          return (
            <div key={side} className={'mint-face ' + side} style={{ '--coin-entrant': team?.color } as CSSProperties}>
              <svg viewBox="0 0 120 120" focusable="false">
                <circle
                  cx="60"
                  cy="60"
                  r="53"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="1 4"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="47"
                  fill="none"
                  stroke="currentColor"
                />
                {design === 'game' && game === 'league' && (
                  <path d="M60 10 66 18 60 24 54 18Z M10 60 18 54 24 60 18 66Z M110 60 102 54 96 60 102 66Z M60 110 54 102 60 96 66 102Z" />
                )}
                {design === 'game' && game === 'cs2' && (
                  <path d="M32 20h16l-4 4H29z M72 20h16l3 4H76z M27 92h14l4 4H31z M79 92h14l-4 4H75z" />
                )}
                {team ? (
                  team.logo ? (
                    <image
                      href={team.logo}
                      x="36"
                      y="31"
                      width="48"
                      height="48"
                    />
                  ) : (
                    <path
                      transform="translate(33 29) scale(1.125)"
                      d={marks[teamEmblem(team, slot)]}
                      fillRule="evenodd"
                    />
                  )
                ) : side === 'heads' ? (
                  <path d="M26 69 46 35 57 35 49 53 69 35 88 35 69 71 56 71 68 49 44 71 38 71 48 49 36 69Z" />
                ) : (
                  <path
                    fillRule="evenodd"
                    d="m60 27 27 20-27 24-27-24Zm0 10L45 48l15 12 15-12Zm-24 20 24 20 24-20v8L60 85 36 65Z"
                  />
                )}
              </svg>
              <b>{t(side)}</b>
            </div>
          )
        })}
      </div>
    </div>
  )
}
