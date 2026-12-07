import { useEffect, useRef, useState } from 'react'
import type { Game } from '../../routes'
import { playSound, primeSound } from '../preferences/audio'
import { motionReduced, usePreferences } from '../preferences/preferences'
import { coinTiming, type CoinFace, type CoinFlight } from './timing'

// Called only after a successful authoritative draw or tournament write.
export function useCoinMotion(game: Game, muted = false) {
  const [flight, setFlight] = useState<CoinFlight | null>(null)
  const [tossId, setTossId] = useState<number>()
  const active = useRef<CoinFlight | null>(null)
  const timers = useRef<number[]>([])
  const count = useRef(0)
  const lastStart = useRef(-Infinity)

  function clearTimers() {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
    active.current = null
  }

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const finishIfNeeded = () => {
      const current = active.current
      if (!current || (!motionReduced() && performance.now() - current.started < coinTiming.reveal)) return
      clearTimers()
      setFlight(null)
    }
    preference.addEventListener('change', finishIfNeeded)
    document.addEventListener('visibilitychange', finishIfNeeded)
    const unsubscribe = usePreferences.subscribe(finishIfNeeded)
    return () => {
      preference.removeEventListener('change', finishIfNeeded)
      document.removeEventListener('visibilitychange', finishIfNeeded)
      unsubscribe()
      clearTimers()
    }
  }, [])

  function busy() { return active.current !== null || performance.now() - lastStart.current < 250 }

  function start(from: CoinFace | null = null) {
    if (busy()) return
    const id = ++count.current
    const started = performance.now()
    lastStart.current = started
    setTossId(id)
    if (motionReduced()) {
      playSound(game, 'flip', { gesture: true, muted })
      playSound(game, 'reveal', { gesture: true, muted })
      return
    }
    const current: CoinFlight = { id, started, variation: id - 1, from }
    active.current = current
    primeSound(muted)
    setFlight(current)

    function at(when: number, fn: () => void) {
      return window.setTimeout(() => { if (active.current?.id === id) fn() }, when)
    }
    function cue(sound: 'flip' | 'land' | 'coinBounce' | 'coinSettle' | 'reveal') {
      if (!document.hidden) playSound(game, sound, { muted })
    }
    timers.current = [
      at(coinTiming.launch, () => cue('flip')),
      at(coinTiming.impact, () => cue('land')),
      at(coinTiming.bounce, () => cue('coinBounce')),
      at(coinTiming.settle, () => cue('coinSettle')),
      at(coinTiming.reveal, () => {
        clearTimers()
        setFlight(null)
        cue('reveal')
      }),
    ]
  }
  return { flight, tossId, moving: flight !== null, start, busy }
}
