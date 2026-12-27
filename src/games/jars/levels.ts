import { FIRST, SHAPES, WAVE, findTurn, highestOf, seedOf } from './endless.ts'
import { CHOSEN } from './found.ts'
import { type Jars, deal, numbers, shuffled } from './rules.ts'

/**
 * Chosen by make-levels.ts, and checked in rules.test.ts: every one can be solved. Each is the start
 * number of a deal and the fewest moves it needs. With one empty jar a level is much easier to spoil than with two, so
 * after such a group it gets easier again for a while. Phones remember how far they got: nothing here may change, and behind
 * the last one it goes on without end in endless.ts.
 */
export const GROUPS: readonly { kinds: number; empty: number; deals: readonly (readonly [seed: number, moves: number])[] }[] = [
  { kinds: 3, empty: 2, deals: [[59, 4], [92, 5], [122, 6], [188, 6], [246, 7], [304, 8]] },
  { kinds: 4, empty: 2, deals: [[366, 9], [428, 10], [481, 10], [542, 11], [626, 11], [674, 12]] },
  { kinds: 5, empty: 2, deals: [[735, 12], [801, 12], [844, 13], [907, 13], [996, 14], [1042, 14], [1096, 15], [1154, 15], [1216, 16], [1264, 16]] },
  { kinds: 4, empty: 1, deals: [[1491, 9], [1376, 10], [1567, 11], [1748, 12]] },
  { kinds: 6, empty: 2, deals: [[1826, 16], [1872, 16], [1965, 17], [1976, 17], [2085, 17], [2126, 18], [2183, 18], [2240, 19], [2274, 19], [2361, 19], [2418, 19], [2454, 20]] },
  { kinds: 5, empty: 1, deals: [[2647, 13], [2839, 14], [3146, 15], [3343, 15], [3577, 16], [3746, 16]] },
  { kinds: 7, empty: 2, deals: [[3871, 19], [3891, 19], [3960, 20], [4048, 20], [4074, 20], [4182, 21], [4213, 21], [4252, 21], [4347, 21], [4409, 22], [4456, 22], [4524, 23], [4606, 23], [4646, 23], [4690, 24], [4727, 24]] },
  { kinds: 6, empty: 1, deals: [[4871, 17], [5320, 17], [6071, 18], [6409, 18], [6888, 19], [7458, 20], [7572, 20], [8080, 21]] },
  { kinds: 7, empty: 1, deals: [[9224, 20], [10140, 20], [11003, 21], [12241, 21], [13150, 21], [13707, 22], [14798, 22], [15513, 23], [16792, 23], [18013, 23], [19099, 24], [19872, 24], [20448, 24], [21747, 24]] },
  { kinds: 8, empty: 1, deals: [[25080, 22], [26932, 22], [29550, 23], [31977, 23], [33624, 24], [36645, 24], [39245, 25], [40509, 25], [43269, 26], [45996, 26], [48525, 27], [49641, 27], [54855, 27], [53927, 28]] },
]
const DEALS = GROUPS.flatMap(({ kinds, empty, deals }) => deals.map(([seed, moves]) => ({ kinds, empty, seed, moves })))
/** So many are chosen by hand; those behind them are calculated. */
export const LISTED = DEALS.length

/** The sweets of the list; the first three are the easiest to tell apart. */
const KINDS = 8
/** From each of these levels on there is one more. */
const MORE_KINDS = [97, 153, 209, 233]

function sweetsOf(level: number): number[] {
  const news = MORE_KINDS.filter((from) => from <= level)
  const all = Array.from({ length: KINDS + news.length }, (_, kind) => kind)
  if (level <= 3) return all
  const mixed = shuffled(all, numbers(level))
  // Whatever is new is there in its whole first wave.
  return level - (news.at(-1) ?? -Infinity) < WAVE ? [all.at(-1)!, ...mixed.filter((kind) => kind !== all.at(-1))] : mixed
}

/** The jars of a level, counted from 1. Always the same ones. `turn` is for whoever has found it already. */
export function jarsOf(level: number, turn?: number): Jars {
  const listed = DEALS[level - 1]
  if (listed) return deal(sweetsOf(level).slice(0, listed.kinds), listed.empty, listed.seed)
  const chosen = CHOSEN[level - FIRST]
  const [kinds, empty, room, own] = SHAPES[chosen?.shape ?? highestOf(level)[0]]!
  return deal(sweetsOf(level).slice(0, kinds), empty, seedOf(level, turn ?? chosen?.turn ?? findTurn(level)), room, own)
}
/** The fewest moves it takes. */
export const shortestOf = (level: number) => DEALS[level - 1]!.moves
