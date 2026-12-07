import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CoinArena } from '../coin/CoinArena'
import { CoinHistory, useCoinHistory } from '../coin/CoinHistory'
import { usePreferences } from '../preferences/preferences'
import { playSound } from '../preferences/audio'
import { defaultEntrant } from '../games/identities'
import { competitivePool } from '../games/valorant/catalog'
import type { Face } from '../games/valorant/match'
import { sides, type MapEntry, type ValorantSide } from '../games/valorant/series'
import { drawCoinFace } from '../coin/random'
import { useCoinMotion } from '../coin/useCoinMotion'
import { randomIndex } from './Desk'
import { MapPhoto, root, SideIcon, Title, useValText } from './ui'
import type { tools } from './Home'
import { useValorant } from './store'

const teams = { A: defaultEntrant('valorant', 'A'), B: defaultEntrant('valorant', 'B') }
export function Utilities({ tool }: { tool: (typeof tools)[number] }) {
  const { t } = useValText()
  const { t: common } = useTranslation()
  const pools = useValorant((s) => s.w.pools)
  const design = usePreferences((pref) => pref.coin)
  const [pool, setPool] = useState('')
  const [face, setFace] = useState<Face | null>(null)
  const [map, setMap] = useState<MapEntry>()
  const [side, setSide] = useState<ValorantSide>()
  const history = useCoinHistory('valorant')
  const { moving, flight, tossId, start, busy } = useCoinMotion('valorant')
  const [coinError, setCoinError] = useState(false)
  function flip() {
    if (busy()) return
    try {
      const next = drawCoinFace()
      setFace(next)
      history.record(next)
      setCoinError(false)
      start(face)
    } catch {
      setCoinError(true)
    }
  }
  const candidates = pools.find((p) => p.name === pool)?.maps ?? competitivePool.maps
  return <section className="val-utility">
    <Title title={t(tool)}><a href={root}>{t('homeTitle')}</a></Title>
    <div className="val-panel">
      {tool === 'coin' ? <>
        <CoinArena face={face} flight={flight} tossId={tossId} game="valorant" teams={teams} design={design} />
        <p role="status">{moving ? t('flipping') : face ? t('coinWinner', { team: teams[face === 'heads' ? 'A' : 'B'].name }) : t('coinReady')}</p>
        {coinError && <p role="alert">{common('cs.coinUnavailable')}</p>}
        <button className="val-primary" disabled={moving} onClick={flip}>{t('flip')}</button>
        <CoinHistory history={history} moving={moving} />
      </> : tool === 'randomMap' ? <>
        <label>{t('toolPool')}<select value={pool} onChange={(e) => { setPool(e.target.value); setMap(undefined) }}>
          <option value="">{t('competitive')}</option>
          {pools.map(({ name, maps }) => <option key={name} value={name} disabled={!maps.length}>{name}</option>)}
        </select></label>
        {map && <div className="val-map-art"><MapPhoto map={map} /></div>}
        <h2 role="status">{map?.name}</h2>
        <button onClick={() => { setMap(candidates[randomIndex(candidates.length)]); playSound('valorant', 'reveal', { gesture: true }) }}>{t('drawMap')}</button>
      </> : <>
        <h2 role="status">{side && <><SideIcon side={side} /> {t(side)}</>}</h2>
        <button onClick={() => { setSide(sides[randomIndex(sides.length)]); playSound('valorant', 'reveal', { gesture: true }) }}>{t('drawSide')}</button>
      </>}
    </div>
  </section>
}
