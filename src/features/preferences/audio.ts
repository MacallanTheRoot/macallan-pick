import type { Game } from '../../routes'
import { usePreferences } from './preferences'

type Sound = 'flip' | 'land' | 'coinBounce' | 'coinSettle' | 'reveal' | 'select' | 'ban' | 'pick' | 'side' |
  'turn' | 'warning' | 'expired' | 'complete' | 'preview'
type Note = [frequency: number, offset: number, length: number, volume: number]

const motifs: Record<Sound, Note[]> = {
  flip: [[1, 0, .06, .45], [1.8, .03, .09, .3]],
  land: [[.55, 0, .1, .64], [2.13, 0, .045, .27]],
  coinBounce: [[.72, 0, .055, .32], [1.68, .014, .036, .14]],
  coinSettle: [[.44, 0, .052, .19]],
  reveal: [[1.25, 0, .15, .5], [1.66, .075, .21, .36]],
  select: [[1.43, 0, .042, .34]],
  ban: [[.84, 0, .07, .48], [.63, .045, .10, .34]],
  pick: [[1, 0, .065, .5], [1.5, .05, .115, .4]],
  side: [[1.1, 0, .06, .37], [1.38, .05, .09, .34]],
  turn: [[.92, .12, .07, .22]],
  warning: [[1.6, 0, .09, .42]],
  expired: [[1.18, 0, .14, .55], [.79, .14, .15, .44]],
  complete: [[1, .12, .15, .47], [1.26, .23, .17, .39], [1.5, .34, .23, .42]],
  preview: [[1, 0, .1, .52], [1.5, .08, .16, .4]],
}
const timbres: Record<Game, { pitch: number; wave: OscillatorType; overtone: number }> = {
  cs2: { pitch: 280, wave: 'triangle', overtone: 2.71 },
  league: { pitch: 392, wave: 'sine', overtone: 2.01 },
  valorant: { pitch: 485, wave: 'triangle', overtone: 1.48 },
}

let context: AudioContext | undefined
let master: GainNode | undefined
const recent = new Set<string>()

usePreferences.subscribe(({ sound, volume }) => {
  if (master) master.gain.value = sound ? volume * .16 : 0
})

function audioOutput(gesture: boolean) {
  if ((!context || context.state === 'closed') && gesture && typeof AudioContext !== 'undefined') {
    context = new AudioContext()
    master = context.createGain()
    master.gain.value = usePreferences.getState().volume * .16
    master.connect(context.destination)
  }
  return context
}

export function primeSound(muted = false) {
  const { sound, volume } = usePreferences.getState()
  if (muted || !sound || !volume) return
  try {
    const audio = audioOutput(true)
    if (audio?.state === 'suspended') void audio.resume().catch(() => {})
  } catch {
    // Audio support is optional.
  }
}

export function playSound(
  game: Game,
  sound: Sound,
  { gesture = false, muted = false, once }: { gesture?: boolean; muted?: boolean; once?: string } = {},
) {
  const prefs = usePreferences.getState()
  if (muted || !prefs.sound || !prefs.volume || (sound === 'warning' && !prefs.warning)) return
  if (once && recent.has(once)) return
  try {
    const audio = audioOutput(gesture), output = master
    if (!audio || !output || (audio.state !== 'running' && !gesture)) return
    if (once) {
      recent.add(once)
      if (recent.size > 64) recent.delete(recent.values().next().value!)
    }
    const synthesize = () => {
      if (!usePreferences.getState().sound) return
      const { pitch, wave, overtone } = timbres[game]
      const start = audio.currentTime
      for (const [ratio, offset, length, intensity] of motifs[sound]) {
        const time = start + offset
        for (const partial of [1, overtone]) {
          const oscillator = audio.createOscillator()
          const envelope = audio.createGain()
          oscillator.type = partial === 1 ? wave : 'sine'
          oscillator.frequency.value = pitch * ratio * partial
          envelope.gain.setValueAtTime(.001, time)
          envelope.gain.exponentialRampToValueAtTime(intensity * (partial === 1 ? 1 : .22), time + .008)
          envelope.gain.exponentialRampToValueAtTime(.001, time + length)
          oscillator.connect(envelope)
          envelope.connect(output)
          oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
          oscillator.start(time)
          oscillator.stop(time + length)
        }
      }
    }
    if (audio.state === 'running') synthesize()
    else void audio.resume().then(synthesize).catch(() => {})
  } catch {
    // Missing or unavailable audio leaves the interaction intact.
  }
}
