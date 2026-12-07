import { describe, expect, it } from 'vitest'
import { assignOrder, createMatch, decide, defaults, emptyWorkspace, recordFlip, restore, syncMatchClock, undo, updateMatchClock } from './match'
import { durationSchema, remainingTime, unlimited } from '../games/turnClock'
import { replay } from '../veto/series'

const now = 1800000000000
const timed = { ...defaults, format: 'BO1' as const, timing: { ban: 15, pick: 30, side: 45 } }

describe('tournament turn clock', () => {
  it('waits for an actionable turn after the toss and defaults to unlimited', () => {
    const match = createMatch(timed, [])
    const revealed = recordFlip(match, 'tails')
    expect(syncMatchClock(match, now).clock).toBeUndefined()
    expect(syncMatchClock(revealed, now).clock).toBeUndefined()
    expect(syncMatchClock(assignOrder(revealed, 'A'), now).clock).toEqual({
      phase: 'running', deadline: now + 15_000, duration: 15_000, turn: 0,
    })
    const untimed = createMatch({ ...timed, timing: unlimited, method: 'manual' }, [])
    expect(syncMatchClock(assignOrder(untimed, 'A'), now).clock).toBeUndefined()
  })

  it('keeps the deadline through restoration and expires only once without making decisions', () => {
    const match = syncMatchClock(assignOrder(createMatch({ ...timed, method: 'manual' }, []), 'A'), now)
    const raw = JSON.stringify({ ...emptyWorkspace(), match })
    const restored = restore(raw).match!
    expect(remainingTime(restored.clock!, now + 16_000)).toBe(0)
    const expired = updateMatchClock(restored, 'expire', now + 16_000)
    expect(expired.clock?.phase).toBe('expired')
    expect(updateMatchClock(expired, 'expire', now + 20_000)).toBe(expired)
    expect(expired.decisions).toEqual([])
    expect(updateMatchClock(expired, 'reset', now + 20_000).clock).toMatchObject({ deadline: now + 35_000 })
  })

  it('persists a paused turn, resumes from remaining time and resets a paused turn', () => {
    const match = syncMatchClock(assignOrder(createMatch({ ...timed, method: 'manual' }, []), 'A'), now)
    const paused = updateMatchClock(match, 'pause', now + 5000)
    const restored = restore(JSON.stringify({ ...emptyWorkspace(), match: paused })).match!
    expect(remainingTime(restored.clock!, now + 600_000)).toBe(10_000)
    expect(updateMatchClock(restored, 'reset', now + 600_000).clock).toMatchObject({ phase: 'paused', remaining: 15_000 })
    expect(updateMatchClock(restored, 'resume', now + 600_000).clock).toMatchObject({ deadline: now + 610_000 })
  })

  it('starts a fresh timer after transitions and undo and drops it after the final side', () => {
    let match = syncMatchClock(assignOrder(createMatch({ ...timed, method: 'manual' }, []), 'A'), now)
    for (let i = 0; i < 6; i++) {
      const review = replay(timed, timed.pool, match.decisions)
      expect(review.next?.kind).toBe('ban')
      match = syncMatchClock(decide(match, { kind: 'ban', mapId: timed.pool[i], team: review.next!.team }), now + i)
    }
    const side = replay(timed, timed.pool, match.decisions).next!
    expect(match.clock).toMatchObject({ turn: 6, duration: 45_000 })
    expect(syncMatchClock(undo(match), now + 10).clock).toMatchObject({ turn: 5, duration: 15_000 })
    const done = syncMatchClock(decide(match, { kind: 'side', mapId: timed.pool[6], team: side.team, side: 'ct' }), now + 10)
    expect(done.clock).toBeUndefined()
  })

  it('rejects invalid configuration and mismatched saved timing', () => {
    for (const value of [-1, 1, 604, 15.1, '30', null]) expect(durationSchema.safeParse(value).success).toBe(false)
    const match = syncMatchClock(assignOrder(createMatch({ ...timed, method: 'manual' }, []), 'A'), now)
    expect(() => restore(JSON.stringify({ ...emptyWorkspace(), match: { ...match, clock: { ...match.clock, turn: 4 } } }))).toThrow()
  })
})
