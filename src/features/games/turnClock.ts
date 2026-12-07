import { z } from 'zod'

export const timingPresets = [0, 15, 30, 45, 60, 90] as const
export const minimumTurnSeconds = 5
export const maximumTurnSeconds = 600
export const durationSchema = z.union([
  z.literal(0),
  z.number().int().min(minimumTurnSeconds).max(maximumTurnSeconds),
])
export const timingSchema = z.object({
  ban: durationSchema,
  pick: durationSchema,
  side: durationSchema,
})
export type Timing = z.infer<typeof timingSchema>
export const unlimited: Timing = { ban: 0, pick: 0, side: 0 }

const turnIdentity = {
  turn: z.number().int().nonnegative(),
  duration: z.number().int().min(minimumTurnSeconds * 1000).max(maximumTurnSeconds * 1000),
}
export const clockSchema = z.discriminatedUnion('phase', [
  z.object({ ...turnIdentity, phase: z.literal('running'), deadline: z.number().int().positive() }),
  z.object({ ...turnIdentity, phase: z.literal('paused'), remaining: z.number().int().positive() }),
  z.object({ ...turnIdentity, phase: z.literal('expired') }),
])
export type TurnClock = z.infer<typeof clockSchema>
export type ClockCommand = 'pause' | 'resume' | 'reset' | 'expire'

export function startClock(turn: number, duration: number, now: number): TurnClock {
  return { turn, duration, phase: 'running', deadline: now + duration }
}

export function remainingTime(clock: TurnClock, now: number): number {
  if (clock.phase === 'expired') return 0
  if (clock.phase === 'paused') return clock.remaining
  return Math.min(clock.duration, Math.max(0, clock.deadline - now))
}

export function commandClock(clock: TurnClock, command: ClockCommand, now: number): TurnClock {
  const { turn, duration } = clock
  if (command === 'reset') {
    return clock.phase === 'paused'
      ? { turn, duration, phase: 'paused', remaining: duration }
      : startClock(turn, duration, now)
  }
  if (command === 'resume' && clock.phase === 'paused')
    return { turn, duration, phase: 'running', deadline: now + clock.remaining }
  if (clock.phase !== 'running') return clock
  const remaining = remainingTime(clock, now)
  if (!remaining) return { turn, duration, phase: 'expired' }
  return command === 'pause'
    ? { turn, duration, phase: 'paused', remaining }
    : clock
}
