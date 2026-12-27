import { deal, numbers } from './rules.ts'
import { lengthOf } from './solver.ts'

/*
 * What the levels behind the list in levels.ts are made of. make-endless.ts has chosen many of them for found.ts; behind
 * those they are found on the phone. People compare levels by number: once they are published, no change here, in
 * found.ts, rules.ts or solver.ts may make another level of one of them.
 */
export const FIRST = 97
/** Each wave begins with a breather and ends with its hardest level. It fills one page of the choice of levels. */
export const WAVE = 8

/** `own`: so many kinds have an empty jar of their own as well. */
export type Shape = readonly [kinds: number, empty: 1 | 2, room: number, own?: 1 | 2]
/** In found.ts each has a letter, by its place here: only add at the end. */
export const SHAPES: readonly Shape[] = [
  [7, 2, 4], [8, 2, 4], [9, 2, 4], [10, 2, 4], [11, 2, 4], [12, 2, 4],
  [6, 2, 5], [7, 2, 5], [8, 2, 5], [9, 2, 5], [10, 2, 5], [11, 2, 5], [12, 2, 5],
  [6, 2, 6], [7, 2, 6], [8, 2, 6], [9, 2, 6], [10, 2, 6], [11, 2, 6], [12, 2, 6],
  [7, 1, 4], [8, 1, 4], [9, 1, 4], [10, 1, 4], [11, 1, 4],
  [7, 1, 5], [8, 1, 5], [9, 1, 5], [7, 1, 6], [8, 1, 6],
  [6, 2, 7], [9, 2, 7], [10, 2, 7], [11, 2, 7], [12, 2, 7],
  [8, 2, 5, 1], [11, 1, 6, 1], [12, 1, 6, 1], [11, 1, 7, 1], [12, 1, 7, 1], [10, 1, 6, 2], [11, 1, 6, 2], [11, 1, 7, 2],
  [10, 1, 5, 1],
]

export const LETTERS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Every level has deals of its own, one after the other. */
export const seedOf = (level: number, turn: number) => numbers(level)() * 2 ** 32 + turn

/** The waves behind the chosen ones, as high as it gets, in the same rhythm: a shape for each level, and the fewest moves it needs at least. */
const HIGHEST: readonly (readonly [shape: number, moves: number])[] = [
  [33, 62], [38, 64], [33, 66], [42, 67], [39, 70], [34, 72], [39, 72], [34, 73],
  [41, 57], [33, 65], [42, 65], [39, 72], [42, 67], [34, 72], [39, 72], [34, 73],
  [33, 62], [32, 60], [38, 66], [34, 70], [39, 71], [34, 72], [39, 72], [34, 73],
  [32, 57], [43, 42], [33, 63], [43, 42], [39, 72], [43, 42], [34, 73], [39, 72],
]
export const highestOf = (level: number) => HIGHEST[(level - FIRST) % HIGHEST.length]!

/** Deals that take long to understand are left out: an old phone has to find a level in a moment. */
const PATIENCE = 1500

/** The first of its deals that can be solved and is as long as wanted. */
export function findTurn(level: number): number {
  const [shape, moves] = highestOf(level)
  const [kinds, empty, room, own] = SHAPES[shape]!
  for (let turn = 0; ; turn++) if ((lengthOf(deal([...Array(kinds).keys()], empty, seedOf(level, turn), room, own), PATIENCE) ?? 0) >= moves) return turn
}
