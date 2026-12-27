import { deal, numbers } from './rules.ts'
import { solve } from './solver.ts'

/*
 * The levels behind the list in levels.ts, calculated from their number alone, so they are the same on every phone.
 * People compare them by number: no change here, in rules.ts or in solver.ts may make another level of one of them.
 */
export const FIRST = 97

/** How many kinds and empty jars, and the fewest moves in the first wave and at full height. It may be one move more. */
type Kind = readonly [kinds: number, empty: number, first: number, highest: number]
const SHORT: Kind = [4, 2, 10, 12]
const CALM: Kind = [5, 2, 12, 14]
const LONG: Kind = [6, 2, 16, 18]
const LONGEST: Kind = [7, 2, 19, 22]
// With one empty jar it is easy to spoil.
const TINY: Kind = [4, 1, 10, 12]
const TRICKY: Kind = [5, 1, 13, 15]
const TRICKIER: Kind = [6, 1, 16, 18]
const HARD: Kind = [7, 1, 20, 22]
const HARDEST: Kind = [8, 1, 23, 26]

/** Each wave begins with a breather and ends with its hardest level. It fills one page of the choice of levels. */
const WAVES: readonly (readonly Kind[])[] = [
  [CALM, LONG, TRICKY, LONGEST, TRICKIER, LONGEST, HARD, HARDEST],
  [SHORT, TRICKY, LONG, TRICKIER, LONGEST, HARD, LONGEST, HARDEST],
  [CALM, TINY, LONG, LONGEST, TRICKIER, HARD, LONGEST, HARDEST],
]
export const WAVE = 8
/** From this wave on they do not get harder any more. */
const FULL_HEIGHT = 24

/** What a level is to be like. */
export function planOf(level: number) {
  const wave = Math.floor((level - FIRST) / WAVE)
  const [kinds, empty, first, highest] = WAVES[wave % WAVES.length]![(level - FIRST) % WAVE]!
  return { kinds, empty, moves: first + Math.round(((highest - first) * Math.min(wave, FULL_HEIGHT)) / FULL_HEIGHT) }
}

/** Every level has deals of its own, one after the other. */
export const seedOf = (level: number, turn: number) => numbers(level)() * 2 ** 32 + turn

/** The first of them that can be solved and is as long as planned. */
export function findTurn(level: number): number {
  const { kinds, empty, moves } = planOf(level)
  for (let turn = 0; ; turn++) {
    const answer = solve(deal([...Array(kinds).keys()], empty, seedOf(level, turn)), Infinity, moves + 1)
    if (answer.kind === 'way' && answer.moves >= moves) return turn
  }
}
