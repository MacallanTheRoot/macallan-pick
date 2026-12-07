import { review, type Match } from '../games/valorant/match'

export function matchPath(match: Match) {
  if (!match.roleA) return '/coin'
  const next = review(match).next
  return !next ? '/result' : next.kind === 'side' ? '/side' : '/veto'
}
