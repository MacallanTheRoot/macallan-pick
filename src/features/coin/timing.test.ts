import { Euler, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { orientCoin } from './orientation'
import { coinPose, coinSupport, coinTiming, type CoinFace } from './timing'

function orientation(target: CoinFace, resting: CoinFace | null, tick: number, variation: number) {
  return orientCoin(new Quaternion(), new Euler(), new Quaternion(), coinPose(target, resting, tick, variation))
}

describe('coin presentation trajectory', () => {
  it.each(['heads', 'tails'] as const)('lands the selected %s face up', (face) => {
    for (const variant of [0, 1, 2, 3]) {
      const q = orientation(face, null, coinTiming.reveal, variant)
      const winningNormal = new Vector3(0, 0, face === 'heads' ? 1 : -1).applyQuaternion(q)
      expect(winningNormal.y).toBeCloseTo(1, 8)
      expect(q.angleTo(orientation(face, null, coinTiming.reveal - 1, variant))).toBeLessThan(1e-7)
      expect(q.length()).toBeCloseTo(1)
    }
  })
  it.each(['heads', 'tails'] as const)('starts a repeat at the %s pose from the previous result', (previous) => {
    for (const target of ['heads', 'tails'] as const) {
      const last = orientation(previous, null, coinTiming.reveal, 0)
      expect(last.angleTo(orientation(target, previous, 0, 1))).toBeLessThan(1e-7)
      expect(coinPose(target, previous, 0, 1).camera).toBe(1)
    }
  })
  it('keeps cosmetic variation and height independent of the competitive input', () => {
    for (let tick = 0; tick <= coinTiming.reveal; tick += 13) {
      const heads = coinPose('heads', null, tick, 2)
      const tails = coinPose('tails', null, tick, 2)
      expect(heads.lift).toBeGreaterThanOrEqual(0)
      expect(heads.lift).toBeCloseTo(tails.lift)
      expect(heads.roll).toBeCloseTo(tails.roll)
      expect(heads.camera).toBeCloseTo(tails.camera)
    }
  })
  it('uses a ballistic rise and small bounce with zero clearance at contact', () => {
    const mid = (coinTiming.launch + coinTiming.impact) / 2
    const rebound = (coinTiming.impact + coinTiming.bounce) / 2
    expect(coinPose('heads', null, mid - 110, 0).lift).toBeCloseTo(coinPose('heads', null, mid + 110, 0).lift)
    expect(coinPose('heads', null, mid, 0).lift).toBeGreaterThan(.9)
    expect(coinPose('heads', null, rebound, 0).lift).toBeLessThan(.2)
    for (const tick of [coinTiming.launch, coinTiming.impact, coinTiming.bounce, coinTiming.settle])
      expect(coinPose('heads', null, tick, 0).lift).toBeCloseTo(0)
    expect(coinSupport(0)).toBeCloseTo(1.015)
    expect(coinSupport(1)).toBeCloseTo(.166)
    expect(coinSupport(-1)).toBeCloseTo(.166)
  })
  it('keeps orientation continuous through launch, contact and settlement', () => {
    for (const previous of ['heads', 'tails', null] as const) {
      for (const target of ['heads', 'tails'] as const) {
        for (const tick of [coinTiming.launch, coinTiming.impact, coinTiming.settle]) {
          for (const variant of [0, 1, 2, 3]) {
            const before = orientation(target, previous, tick - .01, variant)
            const after = orientation(target, previous, tick + .01, variant)
            expect(before.angleTo(after)).toBeLessThan(.001)
          }
        }
      }
    }
    const tilt = (tick: number) => {
      const pose = coinPose('tails', 'heads', tick, 2)
      return Math.hypot(pose.pitch + Math.PI / 2, pose.roll)
    }
    expect(tilt(2200)).toBeLessThan(tilt(1800))
    expect(tilt(2600)).toBeLessThan(tilt(2200))
  })
})
