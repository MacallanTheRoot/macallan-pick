import { afterEach, expect, it, vi } from 'vitest'
import { drawCoinFace } from './random'

afterEach(() => vi.restoreAllMocks())

it('maps exactly 128 byte values to each face with exactly one Web Crypto call per draw', () => {
  let byte = 0
  const get = vi.spyOn(crypto, 'getRandomValues').mockImplementation((sample) => {
    expect(sample).toBeInstanceOf(Uint8Array)
    expect((sample as Uint8Array).length).toBe(1)
    ;(sample as Uint8Array)[0] = byte++
    return sample
  })
  const results = Array.from({ length: 256 }, drawCoinFace)
  expect(get).toHaveBeenCalledTimes(256)
  expect(results.filter((face) => face === 'heads')).toHaveLength(128)
  expect(results.filter((face) => face === 'tails')).toHaveLength(128)
})

it('fails safely if the random source throws', () => {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation(() => { throw new DOMException('unavailable') })
  expect(drawCoinFace).toThrow('coinUnavailable')
})
