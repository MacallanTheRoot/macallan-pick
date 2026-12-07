import { rules, type Game, type Side } from '../games/rules'
export function oppositeSide(game: Game, side: Side) {
  return rules[game].sides.find((candidate) => candidate !== side)
}
