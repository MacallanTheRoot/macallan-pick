export const games = ['cs2', 'valorant', 'lol'] as const
export type Game = (typeof games)[number]
export const formats = ['BO1', 'BO3', 'BO5'] as const
export type MatchFormat = (typeof formats)[number]
export const rules = {
  cs2: { sides: ['ct', 't'], mode: 'veto', pool: 'active-duty' },
  valorant: { sides: ['attack', 'defense'], mode: 'veto', pool: 'competitive' },
  lol: { sides: ['blue', 'red'], mode: 'draft', pool: 'standard' },
} as const
export type Side = (typeof rules)[Game]['sides'][number]
export type Team = { id: 'A' | 'B'; name: string }
export type SideSelection = {
  gameNumber: number
  mapId: string
  team: Team['id']
  side: Side
}
export interface MatchResult {
  winner: Team['id']
  score: [number, number]
  gameNumber: number
}
export interface DraftOptions {
  mode: 'standard' | 'fearless'
  firstSelection?: { team: Team['id']; chooses: 'side' | 'pickOrder' }
}
