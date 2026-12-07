import { z } from 'zod'
import { create } from 'zustand'
import { games, formats, rules } from '../games/rules'
import { read, write } from '../../persistence/local'
const teamName = z.string().trim().min(1).max(48)
export const sessionSchema = z
  .object({
    version: z.literal(1),
    game: z.enum(games),
    format: z.enum(formats),
    teamA: teamName,
    teamB: teamName,
    side: z.enum(['ct', 't', 'attack', 'defense', 'blue', 'red']).nullable(),
    pickOrder: z.enum(['first', 'second']).nullable(),
    firstSelection: z
      .enum(['A-side', 'A-order', 'B-side', 'B-order'])
      .nullable(),
  })
  .refine((s) => s.teamA.toLowerCase() !== s.teamB.toLowerCase(), {
    path: ['teamB'],
  })
  .refine(
    (s) =>
      s.side === null || rules[s.game].sides.some((side) => side === s.side),
    { path: ['side'] },
  )
  .refine(
    (s) =>
      s.game === 'lol' || (s.pickOrder === null && s.firstSelection === null),
  )
export type MatchSession = z.infer<typeof sessionSchema>
function restore() {
  const raw = read('sheet.v1')
  if (raw === null) return { sheet: null, issue: false }
  try {
    return { sheet: sessionSchema.parse(JSON.parse(raw)), issue: false }
  } catch {
    return { sheet: null, issue: true }
  }
}
export const useSheet = create<{
  sheet: MatchSession | null
  issue: boolean
  savedLocally: boolean
  save: (s: MatchSession) => void
}>((set) => ({
  ...restore(),
  savedLocally: true,
  save(input) {
    const sheet = sessionSchema.parse(input)
    set({
      sheet,
      savedLocally: write('sheet.v1', JSON.stringify(sheet)),
      issue: false,
    })
  },
}))
