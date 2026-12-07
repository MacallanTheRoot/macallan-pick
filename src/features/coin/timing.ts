export const coinTiming = {
  launch: 270,
  impact: 1650,
  bounce: 1990,
  settle: 2720,
  reveal: 3060,
} as const

import type { CoinFace } from './random'
export type { CoinFace } from './random'
export type CoinFlight = Readonly<{ id: number; started: number; variation: number; from: CoinFace | null }>

const unit = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => n * n * (3 - 2 * n)
const mix = (from: number, to: number, f: number) => from + (to - from) * f
const parabola = (progress: number) => 4 * progress * (1 - progress)

export function coinPose(target: CoinFace | null, resting: CoinFace | null, elapsed: number, turn: number) {
  const { launch, impact, bounce, settle } = coinTiming
  const final = target === 'tails' ? Math.PI : 0
  const starting = resting === 'tails' ? Math.PI : 0
  const readyPitch = resting ? -Math.PI / 2 : .10
  const readyRoll = resting ? 0 : -.13
  const amplitude = .31 + (turn % 3) * .035
  if (target === null) return { spin: -.22, pitch: .10, roll: -.13, lift: .04, camera: 0 }
  if (elapsed >= settle) return { spin: final, pitch: -Math.PI / 2, roll: 0, lift: 0, camera: 1 }

  const wait = smooth(unit(elapsed / launch))
  const air = unit((elapsed - launch) / (impact - launch))
  const rebound = unit((elapsed - impact) / (bounce - impact))
  const settleProgress = unit((elapsed - impact) / (settle - impact))
  const precession = Math.PI * 3.4 * (1 - (1 - settleProgress) ** 1.4)
  const decay = (1 - settleProgress) ** 2.5
  const impactTilt = -Math.PI / 2 + amplitude
  const atLaunch = starting - .40
  const absoluteTarget = final + Math.PI * (4 + turn % 2 * 2 + (starting > final ? 2 : 0))
  // Angular speed is continuous in flight and tapers sharply on contact.
  const airborneSpin = mix(atLaunch, absoluteTarget, air + .32 * air * (1 - air))
  const drift = Math.sin(Math.PI * air)
  const camera = elapsed < launch && resting
    ? 1 - .28 * wait : mix(resting ? .72 : 0, 1, smooth(unit((elapsed - launch) / (settle - launch))))
  if (elapsed < launch) return {
    spin: mix(starting - (resting ? 0 : .22), atLaunch, wait),
    pitch: mix(readyPitch, .28, wait),
    roll: mix(readyRoll, -.13, wait),
    lift: (resting ? 0 : .04) * (1 - wait), camera,
  }
  if (elapsed < impact) return {
    spin: airborneSpin,
    pitch: mix(.28, impactTilt, smooth(air)) + drift * Math.sin(air * Math.PI * 3) * .31,
    roll: -.13 * (1 - air) + drift * (.26 + (turn % 3) * .035) * Math.sin(air * Math.PI * 2),
    lift: .94 * parabola(air), camera,
  }
  return {
    spin: absoluteTarget + Math.sin(precession) * decay * .065,
    pitch: -Math.PI / 2 + Math.cos(precession) * decay * amplitude,
    roll: Math.sin(precession) * decay * amplitude * .8,
    lift: (.11 + (turn % 3) * .02) * parabola(rebound),
    camera,
  }
}

export function coinSupport(normalY: number, radius = 1.015, halfDepth = .166) {
  const y = Math.min(Math.abs(normalY), 1)
  return radius * Math.sqrt(1 - y * y) + halfDepth * y
}
