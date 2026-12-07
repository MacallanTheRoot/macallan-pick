import { afterEach, describe, expect, it, vi } from 'vitest'
import { playSound } from './audio'
import { updatePreferences, usePreferences } from './preferences'

describe('optional game audio', () => {
  afterEach(() => {
    usePreferences.setState({ sound: false, volume: .5, warning: true })
    vi.unstubAllGlobals()
  })

  it('uses defaults, requires a gesture and never repeats a timer event', () => {
    const tone = vi.fn()
    const gain = () => ({
      gain: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      connect: vi.fn(), disconnect: vi.fn(),
    })
    const master = gain()
    const open = vi.fn()
    class Audio {
      state = 'running'
      destination = {}
      currentTime = 0
      constructor() { open() }
      createGain = vi.fn().mockReturnValueOnce(master).mockImplementation(gain)
      createOscillator() {
        return { type: '', frequency: {}, connect: vi.fn(), disconnect: vi.fn(), start: tone, stop: vi.fn() }
      }
    }
    vi.stubGlobal('AudioContext', Audio)
    playSound('cs2', 'flip', { gesture: true })
    expect(open).not.toHaveBeenCalled()
    usePreferences.setState({ sound: true })
    playSound('cs2', 'warning')
    expect(open).not.toHaveBeenCalled()
    playSound('cs2', 'preview', { gesture: true })
    expect(open).toHaveBeenCalledTimes(1)
    expect(tone).toHaveBeenCalledTimes(4)
    playSound('cs2', 'warning', { once: 'clock-1' })
    playSound('cs2', 'warning', { once: 'clock-1' })
    expect(tone).toHaveBeenCalledTimes(6)
    usePreferences.setState({ sound: false })
    expect(master.gain.value).toBe(0)
    playSound('cs2', 'flip', { gesture: true })
    expect(tone).toHaveBeenCalledTimes(6)
  })

  it('persists volume and validates optional values using its own storage record', () => {
    const setItem = vi.fn()
    vi.stubGlobal('localStorage', { setItem })
    expect(updatePreferences({ volume: .23, sound: true })).toBe(true)
    expect(JSON.parse(setItem.mock.calls[0][1])).toMatchObject({ volume: .23, sound: true })
    updatePreferences({ volume: 12, timer: 601 })
    expect(usePreferences.getState()).toMatchObject({ volume: .5, timer: 0 })
  })
})
